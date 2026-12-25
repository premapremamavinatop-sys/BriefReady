import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const DB_PATH = process.env.DB_FILE_PATH || path.join(DATA_DIR, 'briefready-db.json');

// Serialized promise queue to prevent concurrent write corruption
let writeChain = Promise.resolve();

const emptyDb = () => ({
  version: 1,
  projects: {},
});

const ensureDataFile = async () => {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  try {
    await fs.access(DB_PATH);
  } catch {
    await fs.writeFile(DB_PATH, JSON.stringify(emptyDb(), null, 2), 'utf8');
  }
};

const readDb = async () => {
  await ensureDataFile();
  try {
    const raw = await fs.readFile(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.projects) {
      return emptyDb();
    }
    return parsed;
  } catch {
    return emptyDb();
  }
};

const writeDb = (mutator) => {
  const run = writeChain.then(async () => {
    const db = await readDb();
    const result = await mutator(db);
    const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tmpPath, DB_PATH);
    return result;
  });
  writeChain = run.catch(() => {});
  return run;
};

const deepClone = (obj) => JSON.parse(JSON.stringify(obj));

/**
 * Compute concise human-readable diff between two Draft Brief objects.
 */
export const computeBriefDiff = (prevBrief = {}, nextBrief = {}) => {
  const changes = [];

  const scalarFields = [
    ['objective', 'Objective'],
    ['timeline', 'Timeline'],
    ['budgetPayment', 'Budget / Payment'],
    ['design', 'Design'],
    ['additionalNotes', 'Additional Notes'],
  ];

  for (const [key, label] of scalarFields) {
    const before = String(prevBrief[key] || '').trim();
    const after = String(nextBrief[key] || '').trim();
    if (before !== after) {
      changes.push({
        field: label,
        type: 'updated',
        before: before || '(empty)',
        after: after || '(empty)',
      });
    }
  }

  const arrayFields = [
    ['features', 'Features'],
    ['deliverables', 'Deliverables'],
    ['scope', 'Scope'],
    ['technicalRequirements', 'Technical Requirements'],
    ['clientResponsibilities', 'Client Responsibilities'],
  ];

  for (const [key, label] of arrayFields) {
    const beforeArr = Array.isArray(prevBrief[key]) ? prevBrief[key] : [];
    const afterArr = Array.isArray(nextBrief[key]) ? nextBrief[key] : [];
    const beforeSet = new Set(beforeArr);
    const afterSet = new Set(afterArr);

    const added = afterArr.filter((item) => !beforeSet.has(item));
    const removed = beforeArr.filter((item) => !afterSet.has(item));

    if (added.length > 0 || removed.length > 0) {
      changes.push({
        field: label,
        type: 'list',
        added,
        removed,
      });
    }
  }

  return changes;
};

export const storageService = {
  getDbPath: () => DB_PATH,

  listProjects: async () => {
    const db = await readDb();
    return Object.values(db.projects)
      .map((p) => ({
        id: p.id,
        title: p.title,
        projectType: p.projectType,
        originalRequest: p.originalRequest,
        status: p.status,
        currentTurn: p.currentTurn,
        latestScore: p.readinessScore?.score ?? 0,
        revisionsCount: (p.revisions || []).length,
        confirmedCount: (p.analysis?.confirmed || []).length,
        unclearCount: (p.analysis?.unclear || []).filter((u) => !u.resolved).length,
        missingCount: (p.analysis?.missing || []).filter((m) => !m.resolved).length,
        isDemo: Boolean(p.isDemo),
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      }))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },

  getProject: async (id) => {
    const db = await readDb();
    const project = db.projects[id];
    return project ? deepClone(project) : null;
  },

  createProject: async ({ requestText, projectType, analysis, readinessScore, isDemo = false }) => {
    const now = new Date().toISOString();
    const id = crypto.randomUUID ? crypto.randomUUID() : `proj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const title =
      analysis?.projectOverview?.projectName ||
      `${projectType} Brief`;

    const project = {
      id,
      title,
      projectType,
      originalRequest: requestText,
      isDemo: Boolean(isDemo),
      status: 'clarifying',
      currentTurn: 0,
      createdAt: now,
      updatedAt: now,
      // Immutable snapshot of the very first AI-generated result
      originalAnalysis: deepClone(analysis),
      originalDraftBrief: deepClone(analysis.draftBrief || {}),
      // Active working state
      analysis: deepClone(analysis),
      readinessScore: deepClone(readinessScore),
      finalizedBrief: null,
      checklistState: [],
      messages: [],
      turns: [
        {
          turn: 0,
          role: 'client',
          label: 'Original request',
          text: requestText,
          createdAt: now,
          diffSummary: null,
        },
      ],
      scoreHistory: [
        {
          score: readinessScore?.score ?? 0,
          reason: 'Initial analysis',
          turn: 0,
          timestamp: now,
        },
      ],
      revisions: [
        {
          version: 1,
          label: 'Original AI-Generated Brief',
          reason: 'initial_analysis',
          createdAt: now,
          score: readinessScore?.score ?? 0,
          draftBrief: deepClone(analysis.draftBrief || {}),
          changes: [],
          isOriginal: true,
        },
      ],
    };

    return writeDb((db) => {
      db.projects[id] = project;
      return deepClone(project);
    });
  },

  updateProject: async (id, patch = {}) => {
    return writeDb((db) => {
      const project = db.projects[id];
      if (!project) return null;

      const now = new Date().toISOString();
      if (patch.title !== undefined) project.title = patch.title;
      if (patch.status !== undefined) project.status = patch.status;
      if (patch.analysis !== undefined) project.analysis = deepClone(patch.analysis);
      if (patch.draftBrief !== undefined) {
        project.analysis = project.analysis || {};
        project.analysis.draftBrief = deepClone(patch.draftBrief);
      }
      if (patch.checklistState !== undefined) project.checklistState = [...patch.checklistState];
      if (patch.messages !== undefined) project.messages = deepClone(patch.messages);
      if (patch.finalizedBrief !== undefined) {
        project.finalizedBrief = deepClone(patch.finalizedBrief);
        if (patch.finalizedBrief) project.status = 'finalized';
      }
      if (patch.readinessScore !== undefined) {
        const prevScore = project.readinessScore?.score;
        project.readinessScore = deepClone(patch.readinessScore);
        if (patch.recordScore || prevScore !== patch.readinessScore?.score) {
          project.scoreHistory = project.scoreHistory || [];
          project.scoreHistory.push({
            score: patch.readinessScore?.score ?? 0,
            reason: patch.scoreReason || 'Updated project state',
            turn: project.currentTurn,
            timestamp: now,
          });
        }
      }

      project.updatedAt = now;
      return deepClone(project);
    });
  },

  saveRevision: async (id, { draftBrief, label, reason = 'manual_save', analysis, checklistState, readinessScore }) => {
    return writeDb((db) => {
      const project = db.projects[id];
      if (!project) return null;

      const now = new Date().toISOString();
      const revisions = project.revisions || [];
      const prevRev = revisions[revisions.length - 1];
      const nextVersion = prevRev ? prevRev.version + 1 : 1;
      const changes = prevRev ? computeBriefDiff(prevRev.draftBrief, draftBrief) : [];

      const newRev = {
        version: nextVersion,
        label: label || `Revision v${nextVersion}`,
        reason,
        createdAt: now,
        score: readinessScore?.score ?? project.readinessScore?.score ?? 0,
        draftBrief: deepClone(draftBrief),
        changes,
        isOriginal: false,
      };

      project.revisions = [...revisions, newRev];
      if (analysis) project.analysis = deepClone(analysis);
      project.analysis.draftBrief = deepClone(draftBrief);
      if (checklistState) project.checklistState = [...checklistState];
      if (readinessScore) {
        const prevScore = project.readinessScore?.score;
        project.readinessScore = deepClone(readinessScore);
        if (prevScore !== readinessScore.score || reason === 'clarification_reply') {
          project.scoreHistory = [
            ...(project.scoreHistory || []),
            {
              score: readinessScore.score,
              reason: label || reason,
              turn: project.currentTurn,
              timestamp: now,
            },
          ];
        }
      }
      project.updatedAt = now;

      return { project: deepClone(project), revision: deepClone(newRev) };
    });
  },

  appendTurn: async (id, { replyText, mergedAnalysis, readinessScore, turnDiff, nextTurnNumber }) => {
    return writeDb((db) => {
      const project = db.projects[id];
      if (!project) return null;

      const now = new Date().toISOString();
      const prevBrief = project.analysis?.draftBrief || {};
      const nextBrief = mergedAnalysis.draftBrief || {};
      const changes = computeBriefDiff(prevBrief, nextBrief);

      project.currentTurn = nextTurnNumber;
      project.turns = [
        ...(project.turns || []),
        {
          turn: nextTurnNumber,
          role: 'client',
          label: `Client reply #${nextTurnNumber}`,
          text: replyText,
          createdAt: now,
          diffSummary: turnDiff,
        },
      ];

      project.analysis = deepClone(mergedAnalysis);
      project.readinessScore = deepClone(readinessScore);
      project.status = readinessScore.score >= 85 ? 'finalized' : 'clarifying';

      project.scoreHistory = [
        ...(project.scoreHistory || []),
        {
          score: readinessScore.score,
          reason: `Client reply #${nextTurnNumber}`,
          turn: nextTurnNumber,
          timestamp: now,
        },
      ];

      const revisions = project.revisions || [];
      const nextVersion = revisions.length > 0 ? revisions[revisions.length - 1].version + 1 : 1;
      project.revisions = [
        ...revisions,
        {
          version: nextVersion,
          label: `After Client Reply #${nextTurnNumber}`,
          reason: 'clarification_reply',
          createdAt: now,
          score: readinessScore.score,
          draftBrief: deepClone(nextBrief),
          changes,
          isOriginal: false,
        },
      ];

      project.updatedAt = now;
      return deepClone(project);
    });
  },

  restoreRevision: async (id, version, readinessScore) => {
    return writeDb((db) => {
      const project = db.projects[id];
      if (!project) return null;

      const target = (project.revisions || []).find((r) => r.version === Number(version));
      if (!target) return null;

      const now = new Date().toISOString();
      if (target.isOriginal && project.originalAnalysis) {
        project.analysis = deepClone(project.originalAnalysis);
      } else {
        project.analysis = project.analysis || {};
        project.analysis.draftBrief = deepClone(target.draftBrief);
      }

      if (readinessScore) {
        project.readinessScore = deepClone(readinessScore);
        project.scoreHistory = [
          ...(project.scoreHistory || []),
          {
            score: readinessScore.score,
            reason: `Restored v${target.version}`,
            turn: project.currentTurn,
            timestamp: now,
          },
        ];
      }

      project.updatedAt = now;
      return deepClone(project);
    });
  },

  deleteProject: async (id) => {
    return writeDb((db) => {
      if (!db.projects[id]) return false;
      delete db.projects[id];
      return true;
    });
  },
};
