import {
  analyzeClientReply,
  regenerateQuestionsAI,
  generateClarificationMessageAI,
} from '../services/aiService.js';
import {
  deduplicateQuestions,
  mergeReplyAnalysis,
  sanitizeAIResponse,
} from '../services/validationService.js';
import { calculateReadinessScore } from '../services/scoringService.js';
import { storageService } from '../services/storageService.js';
import {
  ReplyRequestSchema,
  RegenerateQuestionsSchema,
  GenerateMessageSchema,
  SaveRevisionSchema,
  UpdateProjectSchema,
} from '../schemas/analysisSchema.js';

export const listProjects = async (req, res, next) => {
  try {
    const projects = await storageService.listProjects();
    res.json({ success: true, projects });
  } catch (err) {
    next(err);
  }
};

export const getProject = async (req, res, next) => {
  try {
    const project = await storageService.getProject(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json({ success: true, project });
  } catch (err) {
    next(err);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const parsed = UpdateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
    }

    const existing = await storageService.getProject(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const nextAnalysis = parsed.data.analysis || existing.analysis;
    const nextDraftBrief = parsed.data.draftBrief || nextAnalysis.draftBrief || existing.analysis?.draftBrief || {};
    const nextChecklist = parsed.data.checklistState ?? existing.checklistState ?? [];

    const mergedAnalysis = { ...nextAnalysis, draftBrief: nextDraftBrief };
    const readinessScore = calculateReadinessScore(mergedAnalysis, existing.projectType, {
      draftBrief: nextDraftBrief,
      checklistCompletedIds: nextChecklist,
    });

    const updated = await storageService.updateProject(req.params.id, {
      ...parsed.data,
      analysis: mergedAnalysis,
      checklistState: nextChecklist,
      readinessScore,
      scoreReason: parsed.data.scoreReason || 'Updated project state',
    });

    res.json({ success: true, project: updated, readinessScore });
  } catch (err) {
    next(err);
  }
};

export const saveRevision = async (req, res, next) => {
  try {
    const parsed = SaveRevisionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
    }

    const existing = await storageService.getProject(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const nextAnalysis = {
      ...(parsed.data.analysis || existing.analysis),
      draftBrief: parsed.data.draftBrief,
    };
    const nextChecklist = parsed.data.checklistState ?? existing.checklistState ?? [];

    const readinessScore = calculateReadinessScore(nextAnalysis, existing.projectType, {
      draftBrief: parsed.data.draftBrief,
      checklistCompletedIds: nextChecklist,
    });

    const saved = await storageService.saveRevision(req.params.id, {
      draftBrief: parsed.data.draftBrief,
      label: parsed.data.label,
      reason: parsed.data.reason || 'manual_save',
      analysis: nextAnalysis,
      checklistState: nextChecklist,
      readinessScore,
    });

    res.json({
      success: true,
      project: saved.project,
      revision: saved.revision,
      readinessScore,
    });
  } catch (err) {
    next(err);
  }
};

export const restoreRevision = async (req, res, next) => {
  try {
    const version = Number(req.params.version);
    const existing = await storageService.getProject(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const target = (existing.revisions || []).find((r) => r.version === version);
    if (!target) {
      return res.status(404).json({ error: `Revision v${version} not found` });
    }

    const nextAnalysis = target.isOriginal
      ? existing.originalAnalysis
      : { ...existing.analysis, draftBrief: target.draftBrief };
    const nextChecklist = target.isOriginal ? [] : existing.checklistState || [];

    const readinessScore = calculateReadinessScore(nextAnalysis, existing.projectType, {
      draftBrief: target.draftBrief,
      checklistCompletedIds: nextChecklist,
    });

    const project = await storageService.restoreRevision(req.params.id, version, readinessScore);
    if (target.isOriginal) {
      await storageService.updateProject(req.params.id, { checklistState: [] });
      project.checklistState = [];
    }

    res.json({ success: true, project, readinessScore });
  } catch (err) {
    next(err);
  }
};

export const submitClientReply = async (req, res, next) => {
  try {
    const parsed = ReplyRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues.map((i) => i.message).join('; '),
      });
    }

    const existing = await storageService.getProject(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const nextTurnNumber = (existing.currentTurn || 0) + 1;
    const replyText = parsed.data.replyText;

    const sources = [
      ...(existing.turns || []).map((t) => ({
        label: t.label || (t.turn === 0 ? 'Original request' : `Client reply #${t.turn}`),
        turn: t.turn,
        text: t.text,
      })),
      {
        label: `Client reply #${nextTurnNumber}`,
        turn: nextTurnNumber,
        text: replyText,
      },
    ];

    const replyAnalysis = await analyzeClientReply({
      originalRequest: existing.originalRequest,
      projectType: existing.projectType,
      turns: existing.turns || [],
      latestReply: replyText,
      currentAnalysis: existing.analysis,
    });

    const { mergedAnalysis, turnDiff } = mergeReplyAnalysis(
      existing.analysis,
      replyAnalysis,
      sources,
      nextTurnNumber
    );

    // Run full bidirectional check on remaining unclear/missing/confirmed items
    const sanitizedMerged = {
      ...mergedAnalysis,
      ...sanitizeAIResponse(
        {
          ...mergedAnalysis,
          confirmed: mergedAnalysis.confirmed,
        },
        sources
      ),
      // Keep exact previously confirmed items with their original sourceLabel/sourceTurn intact
      confirmed: mergedAnalysis.confirmed,
    };

    const readinessScore = calculateReadinessScore(sanitizedMerged, existing.projectType, {
      draftBrief: sanitizedMerged.draftBrief,
      checklistCompletedIds: existing.checklistState || [],
    });

    const updatedProject = await storageService.appendTurn(req.params.id, {
      replyText,
      mergedAnalysis: sanitizedMerged,
      readinessScore,
      turnDiff,
      nextTurnNumber,
    });

    res.json({
      success: true,
      project: updatedProject,
      analysis: updatedProject.analysis,
      readinessScore,
      turnDiff,
    });
  } catch (err) {
    res.status(err.statusCode || 502).json({
      error: err.message || 'Failed to analyze client reply.',
    });
  }
};

export const regenerateQuestions = async (req, res, next) => {
  try {
    const parsed = RegenerateQuestionsSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid request payload' });
    }

    const existing = await storageService.getProject(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const prevQuestions = (existing.analysis?.questions || []).map((q) => q.question);
    const exclude = [...new Set([...prevQuestions, ...(parsed.data.excludeQuestions || [])])];

    const rawQuestions = await regenerateQuestionsAI({
      originalRequest: existing.originalRequest,
      projectType: existing.projectType,
      analysis: existing.analysis,
      excludeQuestions: exclude,
    });

    const questions = deduplicateQuestions(rawQuestions);
    const nextAnalysis = { ...existing.analysis, questions };
    const updated = await storageService.updateProject(req.params.id, { analysis: nextAnalysis });

    res.json({ success: true, questions, project: updated });
  } catch (err) {
    next(err);
  }
};

export const generateMessage = async (req, res, next) => {
  try {
    const parsed = GenerateMessageSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues.map((i) => i.message).join('; '),
      });
    }

    const existing = await storageService.getProject(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const questions =
      Array.isArray(parsed.data.questions) && parsed.data.questions.length > 0
        ? parsed.data.questions
        : existing.analysis?.questions || [];

    const generated = await generateClarificationMessageAI({
      projectName: existing.title,
      projectType: existing.projectType,
      questions,
      tone: parsed.data.tone,
      format: parsed.data.format,
    });

    const messageEntry = {
      id: `msg-${Date.now()}`,
      tone: parsed.data.tone,
      format: parsed.data.format,
      subject: generated.subject || '',
      body: generated.message,
      createdAt: new Date().toISOString(),
    };

    const messages = [messageEntry, ...(existing.messages || [])].slice(0, 20);
    await storageService.updateProject(req.params.id, { messages });

    res.json({ success: true, message: messageEntry, messages });
  } catch (err) {
    next(err);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    const deleted = await storageService.deleteProject(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
