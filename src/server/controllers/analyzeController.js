import { analyzeRequest } from '../services/aiService.js';
import { sanitizeAIResponse } from '../services/validationService.js';
import { calculateReadinessScore } from '../services/scoringService.js';
import { storageService } from '../services/storageService.js';
import { AnalyzeRequestSchema } from '../schemas/analysisSchema.js';

export const analyzeRequirements = async (req, res) => {
  try {
    const parsed = AnalyzeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues.map((i) => i.message).join('; '),
      });
    }

    const { requestText, projectType } = parsed.data;

    // Step 1: Send to AI for analysis (with strict Zod validation + auto repair/retry)
    let aiAnalysis;
    try {
      aiAnalysis = await analyzeRequest(requestText, projectType);
    } catch (aiError) {
      return res.status(502).json({
        error: aiError.message || 'AI analysis failed. Please check your API configuration.',
        message: aiError.message || 'AI analysis failed. Please check your API configuration.',
      });
    }

    // Step 2: Bidirectional evidence grounding (confirmed, unclear, missing, assumptions)
    const validatedAnalysis = sanitizeAIResponse(aiAnalysis, requestText);

    // Step 3: Calculate dynamic category-wise readiness score
    const scoreResult = calculateReadinessScore(validatedAnalysis, projectType, {
      draftBrief: validatedAnalysis.draftBrief,
      checklistCompletedIds: [],
    });

    // Step 4: Persist project + immutable v1 original brief + score history
    let project = null;
    try {
      project = await storageService.createProject({
        requestText,
        projectType,
        analysis: validatedAnalysis,
        readinessScore: scoreResult,
        isDemo: Boolean(aiAnalysis.isDemo),
      });
    } catch (storageErr) {
      console.error('Storage persistence warning:', storageErr.message);
    }

    // Step 5: Return complete response (backward-compatible with original shape)
    res.json({
      success: true,
      isDemo: Boolean(aiAnalysis.isDemo),
      requestText,
      projectType,
      projectId: project?.id || null,
      project,
      analysis: validatedAnalysis,
      originalAnalysis: project?.originalAnalysis || validatedAnalysis,
      readinessScore: scoreResult,
    });
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({
      error: 'An unexpected error occurred during analysis.',
      message: error.message,
    });
  }
};
