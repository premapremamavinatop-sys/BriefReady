import { z } from 'zod';

const stringOrEmpty = z.preprocess(
  (v) => (v === null || v === undefined ? '' : typeof v === 'string' ? v.trim() : String(v).trim()),
  z.string()
);

const stringArray = z.preprocess(
  (v) => {
    if (Array.isArray(v)) {
      return v
        .map((item) => (typeof item === 'string' ? item.trim() : item == null ? '' : String(item).trim()))
        .filter(Boolean);
    }
    if (typeof v === 'string' && v.trim()) {
      return [v.trim()];
    }
    return [];
  },
  z.array(z.string())
);

export const ImportanceEnum = z.preprocess(
  (v) => {
    const s = String(v || '').trim().toLowerCase();
    if (s === 'low') return 'Low';
    if (s === 'medium' || s === 'med') return 'Medium';
    return 'High';
  },
  z.enum(['High', 'Medium', 'Low'])
);

export const PriorityEnum = z.preprocess(
  (v) => {
    const s = String(v || '').trim().toUpperCase();
    if (s === 'P1' || s === 'CRITICAL' || s === 'HIGH') return 'P1';
    if (s === 'P2' || s === 'IMPORTANT' || s === 'MEDIUM') return 'P2';
    return 'P3';
  },
  z.enum(['P1', 'P2', 'P3'])
);

export const ConfirmedItemSchema = z.object({
  id: z.string().optional(),
  requirement: stringOrEmpty.refine((s) => s.length > 0, 'Requirement text is required'),
  evidence: stringOrEmpty,
  category: stringOrEmpty.optional(),
  sourceLabel: stringOrEmpty.optional(),
  sourceTurn: z.number().int().nonnegative().optional(),
  clarification: stringOrEmpty.optional(),
  isValid: z.boolean().optional(),
});

export const UnclearItemSchema = z.object({
  id: z.string().optional(),
  term: stringOrEmpty.refine((s) => s.length > 0, 'Unclear term is required'),
  reason: stringOrEmpty,
  clarification: stringOrEmpty,
  evidence: stringOrEmpty.optional(),
  requirement: stringOrEmpty.optional(),
  category: stringOrEmpty.optional(),
  resolved: z.boolean().optional(),
  resolvedAnswer: stringOrEmpty.optional(),
});

export const MissingItemSchema = z.object({
  id: z.string().optional(),
  requirement: stringOrEmpty.refine((s) => s.length > 0, 'Missing requirement is required'),
  importance: ImportanceEnum,
  reason: stringOrEmpty,
  category: stringOrEmpty.optional(),
  resolved: z.boolean().optional(),
  resolvedAnswer: stringOrEmpty.optional(),
});

export const AssumptionItemSchema = z.object({
  id: z.string().optional(),
  assumption: stringOrEmpty.refine((s) => s.length > 0, 'Assumption text is required'),
  reason: stringOrEmpty,
  clarification: stringOrEmpty,
  evidence: stringOrEmpty.optional(),
  category: stringOrEmpty.optional(),
  status: z.enum(['needs_clarification', 'confirmed', 'rejected']).optional(),
});

export const ResponsibilitySchema = z.object({
  task: stringOrEmpty.refine((s) => s.length > 0, 'Task is required'),
  owner: z.preprocess(
    (v) => (v && String(v).trim() ? String(v).trim() : 'To be confirmed'),
    z.string()
  ),
});

export const QuestionSchema = z.object({
  id: z.string().optional(),
  question: stringOrEmpty.refine((s) => s.length > 0, 'Question text is required'),
  priority: PriorityEnum,
  reason: stringOrEmpty,
  category: stringOrEmpty.optional(),
  relatedTerm: stringOrEmpty.optional(),
});

export const ProjectOverviewSchema = z.object({
  projectName: stringOrEmpty,
  projectType: stringOrEmpty,
  objective: stringOrEmpty,
  summary: stringOrEmpty,
});

export const DraftBriefSchema = z.object({
  objective: stringOrEmpty,
  scope: stringArray,
  features: stringArray,
  deliverables: stringArray,
  timeline: z.preprocess(
    (v) => (v && String(v).trim() ? String(v).trim() : 'To be confirmed'),
    z.string()
  ),
  budgetPayment: z.preprocess(
    (v) => (v && String(v).trim() ? String(v).trim() : 'To be confirmed'),
    z.string()
  ),
  design: z.preprocess(
    (v) => (v && String(v).trim() ? String(v).trim() : 'To be confirmed'),
    z.string()
  ),
  clientResponsibilities: stringArray,
  technicalRequirements: stringArray,
  additionalNotes: stringOrEmpty.optional(),
});

export const AnalysisSchema = z.object({
  isDemo: z.boolean().optional(),
  projectOverview: ProjectOverviewSchema.default({
    projectName: '',
    projectType: '',
    objective: '',
    summary: '',
  }),
  confirmed: z.array(ConfirmedItemSchema).default([]),
  unclear: z.array(UnclearItemSchema).default([]),
  missing: z.array(MissingItemSchema).default([]),
  assumptions: z.array(AssumptionItemSchema).default([]),
  deliverables: stringArray.default([]),
  constraints: stringArray.default([]),
  responsibilities: z.array(ResponsibilitySchema).default([]),
  questions: z.array(QuestionSchema).default([]),
  draftBrief: DraftBriefSchema.default({
    objective: '',
    scope: [],
    features: [],
    deliverables: [],
    timeline: 'To be confirmed',
    budgetPayment: 'To be confirmed',
    design: 'To be confirmed',
    clientResponsibilities: [],
    technicalRequirements: [],
    additionalNotes: '',
  }),
  recommendations: stringArray.default([]),
});

export const ReplyAnalysisSchema = z.object({
  newlyConfirmed: z.array(ConfirmedItemSchema).default([]),
  resolvedUnclearTerms: stringArray.default([]),
  resolvedMissingRequirements: stringArray.default([]),
  remainingUnclear: z.array(UnclearItemSchema).default([]),
  remainingMissing: z.array(MissingItemSchema).default([]),
  newAssumptions: z.array(AssumptionItemSchema).default([]),
  updatedQuestions: z.array(QuestionSchema).default([]),
  draftBriefUpdates: z
    .object({
      objective: stringOrEmpty.optional(),
      timeline: stringOrEmpty.optional(),
      budgetPayment: stringOrEmpty.optional(),
      design: stringOrEmpty.optional(),
      scope: stringArray.optional(),
      features: stringArray.optional(),
      deliverables: stringArray.optional(),
      clientResponsibilities: stringArray.optional(),
      technicalRequirements: stringArray.optional(),
      additionalNotes: stringOrEmpty.optional(),
    })
    .default({}),
  summary: stringOrEmpty.default(''),
});

export const QuestionsOnlySchema = z.object({
  questions: z.array(QuestionSchema).default([]),
});

export const MessageOnlySchema = z.object({
  subject: stringOrEmpty.optional(),
  message: stringOrEmpty.refine((s) => s.length > 0, 'Message cannot be empty'),
});

// Request payload schemas
export const AnalyzeRequestSchema = z.object({
  requestText: z.string().trim().min(1, 'Request text is required').max(2000, 'Request text must be under 2000 characters'),
  projectType: z.string().trim().min(1, 'Project type is required').max(100),
});

export const ReplyRequestSchema = z.object({
  replyText: z.string().trim().min(1, 'Client reply text is required').max(4000, 'Client reply must be under 4000 characters'),
});

export const RegenerateQuestionsSchema = z.object({
  tone: z.string().optional(),
  excludeQuestions: z.array(z.string()).optional(),
});

export const GenerateMessageSchema = z.object({
  tone: z.enum(['Professional', 'Friendly', 'Formal']).default('Professional'),
  format: z.enum(['Email', 'Slack', 'WhatsApp']).default('Email'),
  questions: z.array(z.any()).optional(),
});

export const SaveRevisionSchema = z.object({
  draftBrief: DraftBriefSchema,
  label: z.string().trim().max(120).optional(),
  analysis: z.any().optional(),
  checklistState: z.array(z.string()).optional(),
  reason: z.string().trim().max(120).optional(),
});

export const UpdateProjectSchema = z.object({
  title: z.string().trim().max(160).optional(),
  analysis: z.any().optional(),
  draftBrief: DraftBriefSchema.optional(),
  checklistState: z.array(z.string()).optional(),
  messages: z.array(z.any()).optional(),
  finalizedBrief: z.any().optional(),
  status: z.enum(['in_progress', 'clarifying', 'finalized']).optional(),
  scoreReason: z.string().trim().max(120).optional(),
});

/**
 * Strip markdown fences, remove trailing commas / comments, and balance brackets
 * to recover JSON from slightly malformed LLM outputs.
 */
export const repairJsonString = (rawText) => {
  if (typeof rawText !== 'string') return '';
  let text = rawText.trim();

  // Remove markdown code fences
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  // Extract outermost JSON object block if extra prose exists
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  } else if (firstBrace !== -1) {
    text = text.slice(firstBrace);
  }

  // Remove single-line // comments outside strings (conservative)
  text = text.replace(/(^|\s)\/\/.*$/gm, '$1');

  // Remove trailing commas before } or ]
  text = text.replace(/,\s*([}\]])/g, '$1');

  // Replace smart quotes with standard quotes
  text = text.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");

  // Balance unclosed braces/brackets if truncated
  let openCurly = 0;
  let openSquare = 0;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === '{') openCurly++;
    else if (ch === '}') openCurly = Math.max(0, openCurly - 1);
    else if (ch === '[') openSquare++;
    else if (ch === ']') openSquare = Math.max(0, openSquare - 1);
  }

  if (inString) text += '"';
  while (openSquare > 0) {
    text += ']';
    openSquare--;
  }
  while (openCurly > 0) {
    text += '}';
    openCurly--;
  }

  // Final trailing-comma sweep after closing brackets
  text = text.replace(/,\s*([}\]])/g, '$1');

  return text;
};

/**
 * Extract, repair if needed, parse JSON, and validate against a Zod schema.
 */
export const parseAndValidateJson = (rawText, schema) => {
  const attempts = [];
  if (typeof rawText === 'string') {
    const directMatch = rawText.match(/(\{[\s\S]*\})/);
    if (directMatch) attempts.push(directMatch[1]);
    attempts.push(repairJsonString(rawText));
  } else if (rawText && typeof rawText === 'object') {
    attempts.push(JSON.stringify(rawText));
  }

  let lastParseError = null;
  let parsedObj = null;

  for (const candidate of attempts) {
    if (!candidate) continue;
    try {
      parsedObj = JSON.parse(candidate);
      break;
    } catch (err) {
      lastParseError = err;
    }
  }

  if (parsedObj === null) {
    return {
      ok: false,
      stage: 'json_parse',
      error: lastParseError?.message || 'Response did not contain valid JSON.',
      data: null,
      issues: [{ path: [], message: lastParseError?.message || 'Invalid JSON syntax' }],
    };
  }

  const validation = schema.safeParse(parsedObj);
  if (validation.success) {
    return {
      ok: true,
      stage: 'validated',
      data: validation.data,
      issues: [],
    };
  }

  return {
    ok: false,
    stage: 'zod_validation',
    error: validation.error.issues.map((i) => `${i.path.join('.') || 'root'}: ${i.message}`).join('; '),
    data: null,
    issues: validation.error.issues,
  };
};

/**
 * Strip empty/invalid entries before strict Zod validation as a light repair step
 * when an LLM returns an array item missing a required string.
 */
export const preCleanAnalysisObject = (rawText) => {
  const repaired = repairJsonString(rawText);
  try {
    const obj = JSON.parse(repaired);
    if (!obj || typeof obj !== 'object') return rawText;

    const filterByKey = (arr, key) =>
      Array.isArray(arr)
        ? arr.filter((item) => item && typeof item === 'object' && String(item[key] || '').trim().length > 0)
        : [];

    if (obj.confirmed) obj.confirmed = filterByKey(obj.confirmed, 'requirement');
    if (obj.unclear) obj.unclear = filterByKey(obj.unclear, 'term');
    if (obj.missing) obj.missing = filterByKey(obj.missing, 'requirement');
    if (obj.assumptions) obj.assumptions = filterByKey(obj.assumptions, 'assumption');
    if (obj.questions) obj.questions = filterByKey(obj.questions, 'question');
    if (obj.responsibilities) obj.responsibilities = filterByKey(obj.responsibilities, 'task');
    if (obj.newlyConfirmed) obj.newlyConfirmed = filterByKey(obj.newlyConfirmed, 'requirement');
    if (obj.remainingUnclear) obj.remainingUnclear = filterByKey(obj.remainingUnclear, 'term');
    if (obj.remainingMissing) obj.remainingMissing = filterByKey(obj.remainingMissing, 'requirement');
    if (obj.newAssumptions) obj.newAssumptions = filterByKey(obj.newAssumptions, 'assumption');
    if (obj.updatedQuestions) obj.updatedQuestions = filterByKey(obj.updatedQuestions, 'question');

    return JSON.stringify(obj);
  } catch {
    return rawText;
  }
};
