import axios from 'axios';
import {
  AnalysisSchema,
  ReplyAnalysisSchema,
  QuestionsOnlySchema,
  MessageOnlySchema,
  parseAndValidateJson,
  preCleanAnalysisObject,
} from '../schemas/analysisSchema.js';
import { inferCategory } from './validationService.js';

// AI Provider configuration
let AI_PROVIDER = process.env.AI_PROVIDER || 'nvidia';

// NVIDIA API configuration
const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const NVIDIA_API_URL = process.env.NVIDIA_API_URL || 'https://integrate.api.nvidia.com/v1';
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b';

// Gemini API configuration
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

let apiKey;
let apiBaseUrl;

if (AI_PROVIDER === 'nvidia') {
  apiKey = NVIDIA_API_KEY;
  apiBaseUrl = NVIDIA_API_URL;
  if (NVIDIA_API_KEY) {
    console.log('NVIDIA AI API configured - using live NVIDIA models');
  }
} else {
  apiKey = GEMINI_API_KEY;
  apiBaseUrl = GEMINI_API_URL;
  if (GEMINI_API_KEY) {
    console.log('Gemini AI API configured - using Google Gemini models');
  }
}

if (!apiKey) {
  console.warn(`No ${AI_PROVIDER} API key configured - demo mode enabled`);
}

/**
 * Call the configured LLM provider with a prompt and return raw text.
 */
const callLLM = async (prompt, { temperature = 0.25, maxTokens = 2400 } = {}) => {
  let response;

  if (AI_PROVIDER === 'nvidia') {
    response = await axios.post(
      `${apiBaseUrl}/chat/completions`,
      {
        model: NVIDIA_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature,
        max_tokens: maxTokens,
        top_p: 0.8,
        chat_template_kwargs: { enable_thinking: false },
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 45000,
      }
    );
  } else {
    response = await axios.post(
      `${apiBaseUrl}?key=${apiKey}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature,
          topP: 0.8,
          topK: 40,
          maxOutputTokens: Math.max(maxTokens, 3072),
        },
      },
      { timeout: 45000 }
    );
  }

  return extractAIResponse(response);
};

/**
 * Call LLM and enforce strict Zod schema validation with automatic local JSON repair
 * and up to 2 AI-guided repair/retry attempts.
 */
const callLLMWithZod = async (prompt, schema, label = 'AI response') => {
  let lastError = '';
  let lastRaw = '';

  for (let attempt = 1; attempt <= 3; attempt++) {
    const currentPrompt =
      attempt === 1
        ? prompt
        : `Your previous response for ${label} failed JSON/schema validation.\n` +
          `VALIDATION ERROR: ${lastError}\n\n` +
          `PREVIOUS OUTPUT:\n${String(lastRaw).slice(0, 3500)}\n\n` +
          `Fix the output and return ONLY valid JSON matching the exact required schema with no markdown, comments, or extra prose.\n\n` +
          `ORIGINAL INSTRUCTIONS:\n${prompt}`;

    const rawText = await callLLM(currentPrompt, {
      temperature: attempt === 1 ? 0.25 : 0.1,
      maxTokens: 2600,
    });
    lastRaw = rawText;

    // Attempt 1: strict parse + Zod validate
    const direct = parseAndValidateJson(rawText, schema);
    if (direct.ok) {
      return direct.data;
    }

    // Attempt 2 (local repair): strip invalid empty array items & repair punctuation
    const cleanedText = preCleanAnalysisObject(rawText);
    const repaired = parseAndValidateJson(cleanedText, schema);
    if (repaired.ok) {
      return repaired.data;
    }

    lastError = repaired.error || direct.error;
    console.warn(`[Zod] ${label} attempt ${attempt} failed validation: ${lastError}`);
  }

  const err = new Error(
    `AI returned invalid structured data for ${label} after multiple repair attempts: ${lastError}`
  );
  err.statusCode = 502;
  throw err;
};

/**
 * Analyze an initial informal client request.
 */
export const analyzeRequest = async (requestText, projectType) => {
  if (!apiKey) {
    return buildDemoAnalysis(requestText, projectType);
  }

  try {
    const prompt = buildAnalysisPrompt(requestText, projectType);
    return await callLLMWithZod(prompt, AnalysisSchema, 'initial analysis');
  } catch (error) {
    console.error(`AI API error (${AI_PROVIDER}):`, error.message);
    if (error.response) {
      console.error('API response error:', error.response.data || error.response.text);
    }
    throw new Error(
      error.message?.includes('invalid structured data')
        ? error.message
        : `Failed to analyze request. Please check your ${AI_PROVIDER} API configuration.`
    );
  }
};

/**
 * Multi-turn clarification loop: analyze a client reply alongside the original request
 * and all prior confirmed/unclear/missing requirements.
 */
export const analyzeClientReply = async ({
  originalRequest,
  projectType,
  turns,
  latestReply,
  currentAnalysis,
}) => {
  if (!apiKey) {
    return buildDemoReplyAnalysis(latestReply, currentAnalysis);
  }

  const prompt = buildReplyAnalysisPrompt({
    originalRequest,
    projectType,
    turns,
    latestReply,
    currentAnalysis,
  });

  try {
    return await callLLMWithZod(prompt, ReplyAnalysisSchema, 'client reply analysis');
  } catch (error) {
    console.error(`AI Reply API error (${AI_PROVIDER}):`, error.message);
    throw new Error(
      error.message?.includes('invalid structured data')
        ? error.message
        : `Failed to analyze client reply. Please check your ${AI_PROVIDER} API configuration.`
    );
  }
};

/**
 * Regenerate non-duplicate clarification questions based on original request and current status.
 */
export const regenerateQuestionsAI = async ({
  originalRequest,
  projectType,
  analysis,
  excludeQuestions = [],
}) => {
  if (!apiKey) {
    return buildDeterministicQuestions(analysis, excludeQuestions);
  }

  const openUnclear = (analysis.unclear || []).filter((u) => !u.resolved);
  const openMissing = (analysis.missing || []).filter((m) => !m.resolved);
  const openAssumptions = (analysis.assumptions || []).filter((a) => a.status === 'needs_clarification');

  const prompt = `
You are an experienced business analyst. Generate concise, high-impact clarification questions ONLY for requirements that are still unclear, missing, or unconfirmed assumptions.

RULES:
- Return ONLY valid JSON matching { "questions": [{ "question": "", "priority": "P1"|"P2"|"P3", "reason": "", "category": "" }] }.
- Do NOT ask about requirements that are already confirmed.
- Do NOT invent project features or terms absent from the client request.
- Do NOT repeat or paraphrase any question in EXCLUDED QUESTIONS.
- Keep questions specific, practical, and grouped by impact (P1 = blocks scope/cost/schedule, P2 = important detail, P3 = nice-to-have).

PROJECT TYPE: ${projectType}
ORIGINAL REQUEST: "${originalRequest}"

ALREADY CONFIRMED (do NOT ask about these):
${JSON.stringify((analysis.confirmed || []).map((c) => c.requirement))}

OPEN UNCLEAR ITEMS:
${JSON.stringify(openUnclear.map((u) => ({ term: u.term, reason: u.reason })))}

OPEN MISSING ITEMS:
${JSON.stringify(openMissing.map((m) => ({ requirement: m.requirement, importance: m.importance })))}

ASSUMPTIONS REQUIRING CLARIFICATION:
${JSON.stringify(openAssumptions.map((a) => a.assumption))}

EXCLUDED QUESTIONS (avoid duplicates):
${JSON.stringify(excludeQuestions)}

Return JSON only:
{
  "questions": [
    { "question": "", "priority": "P1", "reason": "", "category": "" }
  ]
}
`;

  try {
    const data = await callLLMWithZod(prompt, QuestionsOnlySchema, 'question regeneration');
    return data.questions;
  } catch (error) {
    console.warn('Falling back to deterministic questions:', error.message);
    return buildDeterministicQuestions(analysis, excludeQuestions);
  }
};

/**
 * Generate a client clarification message in the selected tone and format.
 */
export const generateClarificationMessageAI = async ({
  projectName,
  projectType,
  questions,
  tone = 'Professional',
  format = 'Email',
}) => {
  const fallback = buildDeterministicMessage({ projectName, projectType, questions, tone, format });
  if (!apiKey) return fallback;

  const prompt = `
Write a ready-to-send client clarification message asking the following open questions.

TONE: ${tone} (Professional | Friendly | Formal)
FORMAT: ${format} (Email | Slack | WhatsApp)
PROJECT: ${projectName || projectType}

QUESTIONS TO INCLUDE (preserve every question accurately, do NOT invent new facts):
${(questions || []).map((q, i) => `${i + 1}. ${q.question || q}`).join('\n')}

FORMAT RULES:
- Email: include a concise subject line and clear greeting/sign-off.
- Slack: concise, well-formatted with numbered list, no formal email headers.
- WhatsApp: short, warm, conversational, easy to read on mobile.

Return ONLY valid JSON:
{
  "subject": "",
  "message": ""
}
`;

  try {
    const data = await callLLMWithZod(prompt, MessageOnlySchema, 'client message');
    return {
      subject: format === 'Email' ? data.subject || `Quick questions about your ${projectType} project` : '',
      message: data.message,
    };
  } catch (error) {
    console.warn('Falling back to deterministic message:', error.message);
    return fallback;
  }
};

export const buildDeterministicQuestions = (analysis = {}, excludeQuestions = []) => {
  const excludedSet = new Set(
    excludeQuestions.map((q) => String(q || '').toLowerCase().replace(/[^a-z0-9]/g, ''))
  );
  const candidates = [];

  (analysis.unclear || [])
    .filter((u) => !u.resolved)
    .forEach((u) => {
      candidates.push({
        question: u.clarification || `Could you define what you mean by "${u.term}" in concrete terms?`,
        priority: 'P1',
        reason: u.reason || `Clarifies the ambiguous term "${u.term}".`,
        category: u.category || inferCategory(u.term),
        relatedTerm: u.term,
      });
    });

  (analysis.missing || [])
    .filter((m) => !m.resolved)
    .forEach((m) => {
      candidates.push({
        question: `Could you confirm your expectations for: ${m.requirement}?`,
        priority: m.importance === 'High' ? 'P1' : m.importance === 'Medium' ? 'P2' : 'P3',
        reason: m.reason || 'Needed to finalize project scope and estimate.',
        category: m.category || inferCategory(m.requirement),
      });
    });

  (analysis.assumptions || [])
    .filter((a) => a.status === 'needs_clarification')
    .forEach((a) => {
      candidates.push({
        question: `Can you confirm whether this is required: ${a.assumption}?`,
        priority: 'P2',
        reason: a.reason || 'Verifies an unconfirmed assumption.',
        category: a.category || inferCategory(a.assumption),
      });
    });

  return candidates.filter((c) => {
    const key = c.question.toLowerCase().replace(/[^a-z0-9]/g, '');
    return key && !excludedSet.has(key);
  });
};

export const buildDeterministicMessage = ({
  projectName = '',
  projectType = 'project',
  questions = [],
  tone = 'Professional',
  format = 'Email',
}) => {
  const label = projectName || projectType;
  const qLines =
    questions.length > 0
      ? questions.map((q, i) => `${i + 1}. ${q.question || q}`).join('\n')
      : '1. Could you share your target launch date, budget range, and any specific references?';

  const greeting =
    tone === 'Formal' ? 'Dear Client,' : tone === 'Friendly' ? 'Hi there!' : 'Hello,';
  const closing =
    tone === 'Formal'
      ? 'Sincerely,\nProject Team'
      : tone === 'Friendly'
        ? 'Thanks so much!\nLooking forward to your reply.'
        : 'Thank you,\nProject Team';

  if (format === 'Slack') {
    const intro =
      tone === 'Friendly'
        ? `${greeting} Quick questions on *${label}* before we kick off:`
        : `${greeting} Before starting *${label}*, could you help clarify a few details?`;
    return { subject: '', message: `${intro}\n\n${qLines}\n\nOnce confirmed, we'll lock in the scope and timeline.` };
  }

  if (format === 'WhatsApp') {
    return {
      subject: '',
      message: `${greeting} Thanks for sharing your ${label} details.\nBefore we begin, could you quickly confirm these points?\n\n${qLines}\n\nReply whenever you get a chance so we can finalize your project brief!`,
    };
  }

  return {
    subject: `Clarification Questions — ${label}`,
    message: `${greeting}

Thank you for sharing your requirements for ${label}.

Before starting development, I would like to clarify a few details to make sure our project scope, timeline, and deliverables match your expectations:

${qLines}

Once these details are confirmed, we will share the finalized project brief and schedule.

${closing}`,
  };
};

/**
 * Deterministic demo analysis used ONLY when no API key is configured.
 */
const buildDemoAnalysis = (requestText, projectType) => {
  const lower = requestText.toLowerCase();
  const vagueTerms = ['modern', 'simple', 'user-friendly', 'attractive', 'fast', 'quickly', 'asap'];
  const detectedVague = vagueTerms
    .filter((term) => lower.includes(term))
    .map((term) => {
      const idx = lower.indexOf(term);
      const exact = requestText.slice(idx, idx + term.length);
      return {
        term: exact,
        reason: `"${exact}" is subjective and needs measurable acceptance criteria.`,
        clarification: `Define what "${exact}" means in concrete, measurable terms.`,
        category: inferCategory(exact),
      };
    });

  const confirmed = [];
  if (lower.includes('payment')) {
    confirmed.push({ requirement: 'Payment options required', evidence: 'payment', category: 'Payment' });
  }
  if (lower.includes('clothing')) {
    confirmed.push({ requirement: 'Clothing business domain / products', evidence: 'clothing', category: 'Features' });
  }
  if (lower.includes('e-commerce')) {
    confirmed.push({ requirement: 'E-commerce website scope', evidence: 'e-commerce', category: 'Features' });
  }
  if (confirmed.length === 0) {
    const snippet = requestText.slice(0, Math.min(requestText.length, 60));
    confirmed.push({ requirement: `${projectType} project requested`, evidence: snippet, category: 'Features' });
  }

  return {
    isDemo: true,
    projectOverview: {
      projectName: `${projectType} Brief (Demo)`,
      projectType,
      objective: requestText,
      summary: `Demo analysis generated without an active API key for project type "${projectType}".`,
    },
    confirmed,
    unclear: detectedVague,
    missing: [
      {
        requirement: 'Target launch date and milestones',
        importance: 'High',
        reason: 'No concrete deadline or milestone schedule is specified.',
        category: 'Timeline',
      },
      {
        requirement: 'Budget range and payment terms',
        importance: 'High',
        reason: 'Budget shapes technology choices, scope, and delivery approach.',
        category: 'Payment',
      },
      {
        requirement: 'Design references and brand guidelines',
        importance: 'Medium',
        reason: 'Helps align visual direction before design work starts.',
        category: 'Design',
      },
    ],
    assumptions: [
      {
        assumption: 'Mobile-responsive layout will be expected',
        reason: 'Not explicitly stated in the request — verify with client.',
        clarification: 'Confirm whether mobile responsiveness and tablet layouts are required.',
        category: 'Design',
        status: 'needs_clarification',
      },
    ],
    deliverables: ['Requirements specification', `${projectType} implementation`],
    constraints: [],
    responsibilities: [
      { task: 'Provide brand assets and content', owner: 'Client' },
      { task: 'Confirm third-party integrations', owner: 'To be confirmed' },
    ],
    questions: [
      {
        question: 'What is your target launch date or deadline?',
        priority: 'P1',
        reason: 'Schedule drives staffing and MVP scope decisions.',
        category: 'Timeline',
      },
      {
        question: 'What is your budget range and preferred payment gateway?',
        priority: 'P1',
        reason: 'Third-party integrations and budget determine architecture.',
        category: 'Payment',
      },
      {
        question: 'Do you have brand guidelines or reference examples you like?',
        priority: 'P2',
        reason: 'Reduces design ambiguity and revision cycles.',
        category: 'Design',
      },
    ],
    draftBrief: {
      objective: requestText,
      scope: confirmed.map((c) => c.requirement),
      features: confirmed.map((c) => c.requirement),
      deliverables: ['Structured project plan', `${projectType} build`],
      timeline: 'To be confirmed',
      budgetPayment: 'To be confirmed',
      design: 'To be confirmed',
      clientResponsibilities: ['Provide content and brand assets'],
      technicalRequirements: [],
      additionalNotes: '',
    },
    recommendations: ['Configure a valid API key in src/server/.env for live AI analysis.'],
  };
};

const buildDemoReplyAnalysis = (latestReply, currentAnalysis) => {
  const sentences = latestReply
    .split(/[.!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 5);

  const newlyConfirmed = sentences.slice(0, 5).map((s) => ({
    requirement: s,
    evidence: s,
    category: inferCategory(s),
  }));

  const lower = latestReply.toLowerCase();
  const resolvedUnclearTerms = (currentAnalysis.unclear || [])
    .filter((u) => !u.resolved)
    .filter(
      (u) =>
        (u.category === 'Timeline' && /week|month|date|day|deadline|launch/.test(lower)) ||
        (u.category === 'Design' && /minimal|dark|light|color|brand|style|reference|clean/.test(lower))
    )
    .map((u) => u.term);

  const resolvedMissingRequirements = (currentAnalysis.missing || [])
    .filter((m) => !m.resolved)
    .filter(
      (m) =>
        (m.category === 'Timeline' && /week|month|date|deadline|launch/.test(lower)) ||
        (m.category === 'Payment' && /budget|\$|rs|inr|usd|stripe|razorpay|paypal/.test(lower)) ||
        (m.category === 'Design' && /minimal|dark|light|color|brand|style|reference/.test(lower))
    )
    .map((m) => m.requirement);

  return {
    newlyConfirmed,
    resolvedUnclearTerms,
    resolvedMissingRequirements,
    remainingUnclear: [],
    remainingMissing: [],
    newAssumptions: [],
    updatedQuestions: buildDeterministicQuestions({
      ...currentAnalysis,
      unclear: (currentAnalysis.unclear || []).filter((u) => !resolvedUnclearTerms.includes(u.term)),
      missing: (currentAnalysis.missing || []).filter((m) => !resolvedMissingRequirements.includes(m.requirement)),
    }),
    draftBriefUpdates: {},
    summary: `Demo reply processed: captured ${newlyConfirmed.length} statement(s) as confirmed evidence.`,
  };
};

const extractAIResponse = (response) => {
  if (response.data?.choices?.[0]?.message?.content) {
    return response.data.choices[0].message.content;
  }
  if (response.data?.candidates?.[0]?.content?.parts?.[0]?.text) {
    return response.data.candidates[0].content.parts[0].text;
  }
  if (response.data?.candidates?.[0]?.content?.text) {
    return response.data.candidates[0].content.text;
  }
  const text = Object.values(response.data).find((v) => typeof v === 'string') || JSON.stringify(response.data);
  return String(text);
};

const buildAnalysisPrompt = (requestText, projectType) => `
You are an experienced project manager and business analyst. Analyze the informal client request below and convert it into a strictly grounded, structured project brief.

STRICT GROUNDING RULES:
1. Return ONLY valid JSON — no markdown code fences, no explanations outside JSON.
2. Every confirmed requirement MUST have an EXACT verbatim quotation from ORIGINAL REQUEST in "evidence".
3. Never invent features, technologies, timelines, budgets, or details and present them as confirmed.
4. For "unclear", ONLY include vague terms/phrases that LITERALLY appear verbatim inside ORIGINAL REQUEST (e.g., if "ASAP" does not appear in ORIGINAL REQUEST, do NOT include "ASAP" anywhere in "unclear").
5. Put inferred expectations that were not explicitly stated into "assumptions" (status: "needs_clarification"), NOT in "confirmed".
6. Keep "missing" focused on critical unspecified details relevant to ${projectType} (budget/payment, timeline, design references, deliverables, responsibilities, etc.).
7. Assign each item a concise "category" from: Payment, Timeline, Design, Features, Deliverables, Responsibilities, Technical, Shipping, Data & AI, Platform.
8. Mark unknown draftBrief scalar values as "To be confirmed".
9. Prioritize clarification questions by impact: P1 (blocks scope/cost/schedule), P2 (important detail), P3 (optional).

PROJECT TYPE: ${projectType}

ORIGINAL REQUEST:
"${requestText}"

Return JSON with this exact structure:
{
  "projectOverview": {
    "projectName": "",
    "projectType": "${projectType}",
    "objective": "",
    "summary": ""
  },
  "confirmed": [
    {
      "requirement": "",
      "evidence": "",
      "category": "Features"
    }
  ],
  "unclear": [
    {
      "term": "",
      "reason": "",
      "clarification": "",
      "category": "Design"
    }
  ],
  "missing": [
    {
      "requirement": "",
      "importance": "High",
      "reason": "",
      "category": "Timeline"
    }
  ],
  "assumptions": [
    {
      "assumption": "",
      "reason": "",
      "clarification": "",
      "category": "Technical",
      "status": "needs_clarification"
    }
  ],
  "deliverables": [],
  "constraints": [],
  "responsibilities": [
    {
      "task": "",
      "owner": "To be confirmed"
    }
  ],
  "questions": [
    {
      "question": "",
      "priority": "P1",
      "reason": "",
      "category": "Timeline"
    }
  ],
  "draftBrief": {
    "objective": "",
    "scope": [],
    "features": [],
    "deliverables": [],
    "timeline": "To be confirmed",
    "budgetPayment": "To be confirmed",
    "design": "To be confirmed",
    "clientResponsibilities": [],
    "technicalRequirements": [],
    "additionalNotes": ""
  },
  "recommendations": []
}
`;

const buildReplyAnalysisPrompt = ({
  originalRequest,
  projectType,
  turns,
  latestReply,
  currentAnalysis,
}) => `
You are an experienced business analyst running a MULTI-TURN requirement clarification loop.
Analyze the LATEST CLIENT REPLY together with the original request and previous context.

STRICT RULES:
1. Return ONLY valid JSON — no markdown fences or extra prose.
2. NEVER discard previously confirmed requirements. Only extract NEWLY confirmed requirements from the LATEST CLIENT REPLY (with EXACT verbatim quotes from LATEST CLIENT REPLY in "evidence").
3. List exact terms from PREVIOUS OPEN UNCLEAR ITEMS that are now clearly answered in "resolvedUnclearTerms".
4. List exact requirement names from PREVIOUS OPEN MISSING ITEMS that are now answered in "resolvedMissingRequirements".
5. Only include genuinely vague terms that literally appear in the client texts in "remainingUnclear".
6. Generate "updatedQuestions" ONLY for items that REMAIN unclear, missing, or unconfirmed assumptions. Do NOT ask about anything already confirmed or answered.
7. Provide concrete updates to "draftBriefUpdates" only when explicitly supported by client answers. Leave unknown scalar fields omitted or "".

PROJECT TYPE: ${projectType}
ORIGINAL REQUEST: "${originalRequest}"

PREVIOUS CONVERSATION HISTORY:
${(turns || []).map((t) => `- ${t.label}: "${t.text}"`).join('\n')}

PREVIOUSLY CONFIRMED REQUIREMENTS (keep all of these):
${JSON.stringify((currentAnalysis.confirmed || []).map((c) => c.requirement))}

PREVIOUS OPEN UNCLEAR ITEMS:
${JSON.stringify((currentAnalysis.unclear || []).filter((u) => !u.resolved).map((u) => u.term))}

PREVIOUS OPEN MISSING ITEMS:
${JSON.stringify((currentAnalysis.missing || []).filter((m) => !m.resolved).map((m) => m.requirement))}

LATEST CLIENT REPLY:
"${latestReply}"

Return JSON with this exact structure:
{
  "newlyConfirmed": [
    { "requirement": "", "evidence": "", "category": "Features" }
  ],
  "resolvedUnclearTerms": [],
  "resolvedMissingRequirements": [],
  "remainingUnclear": [
    { "term": "", "reason": "", "clarification": "", "category": "Design" }
  ],
  "remainingMissing": [
    { "requirement": "", "importance": "High", "reason": "", "category": "Timeline" }
  ],
  "newAssumptions": [
    { "assumption": "", "reason": "", "clarification": "", "category": "Technical", "status": "needs_clarification" }
  ],
  "updatedQuestions": [
    { "question": "", "priority": "P1", "reason": "", "category": "Timeline" }
  ],
  "draftBriefUpdates": {
    "objective": "",
    "timeline": "",
    "budgetPayment": "",
    "design": "",
    "scope": [],
    "features": [],
    "deliverables": [],
    "clientResponsibilities": [],
    "technicalRequirements": [],
    "additionalNotes": ""
  },
  "summary": ""
}
`;

export const setAIProvider = (provider, newApiKey) => {
  AI_PROVIDER = provider;
  if (provider === 'nvidia') {
    apiKey = newApiKey || NVIDIA_API_KEY;
    apiBaseUrl = NVIDIA_API_URL;
  } else {
    apiKey = newApiKey || GEMINI_API_KEY;
    apiBaseUrl = GEMINI_API_URL;
  }
  console.log(`AI provider switched to: ${provider}`);
};

export const getAIConfig = () => ({
  provider: AI_PROVIDER,
  hasKey: !!apiKey,
  isDemo: !apiKey,
});
