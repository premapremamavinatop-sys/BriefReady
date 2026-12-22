import axios from 'axios';

// AI Provider configuration
// Supported providers: 'gemini', 'nvidia'
let AI_PROVIDER = process.env.AI_PROVIDER || 'nvidia'; // Default to NVIDIA if key available

// NVIDIA API configuration
const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const NVIDIA_API_URL = process.env.NVIDIA_API_URL || 'https://integrate.api.nvidia.com/v1';
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b';

// Gemini API configuration
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

// Set the active API key based on provider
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
 * Analyze a client request using the configured AI provider
 * @param {string} requestText - Original client request
 * @param {string} projectType - Selected project category
 * @returns {Promise<Object>} - Structured AI analysis
 */
export const analyzeRequest = async (requestText, projectType) => {
  if (!apiKey) {
    return buildDemoAnalysis(requestText, projectType);
  }

  try {
    const prompt = buildAnalysisPrompt(requestText, projectType);
    
    let response;
    
    if (AI_PROVIDER === 'nvidia') {
      response = await axios.post(
        `${apiBaseUrl}/chat/completions`,
        {
          model: NVIDIA_MODEL,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
          max_tokens: 2048,
          top_p: 0.8,
          chat_template_kwargs: { enable_thinking: false },
        },
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 45000,
        }
      );
    } else {
      // Gemini path
      response = await axios.post(
        `${apiBaseUrl}?key=${apiKey}`,
        {
          contents: [{
            parts: [{ text: prompt }]
          }],
          generationConfig: {
            temperature: 0.3,
            topP: 0.8,
            topK: 40,
            maxOutputTokens: 4096,
          }
        },
        {
          timeout: 45000,
        }
      );
    }
    
    const result = extractAIResponse(response);
    return parseAIResponse(result);
  } catch (error) {
    console.error(`AI API error (${AI_PROVIDER}):`, error.message);
    if (error.response) {
      console.error(`API response error:`, error.response.data || error.response.text);
    }
    throw new Error(`Failed to analyze request. Please check your ${AI_PROVIDER} API configuration.`);
  }
};

/**
 * Deterministic demo analysis used when no API key is configured
 */
const buildDemoAnalysis = (requestText, projectType) => {
  const lower = requestText.toLowerCase();
  const vagueTerms = ['modern', 'simple', 'user-friendly', 'attractive', 'fast', 'quickly', 'asap'];
  const detectedVague = vagueTerms
    .filter((term) => lower.includes(term))
    .map((term) => ({
      term,
      reason: `"${term}" is subjective and needs measurable acceptance criteria.`,
      clarification: `Ask the client to define what "${term}" means in concrete terms.`,
    }));

  const confirmed = [];
  if (lower.includes('payment')) {
    confirmed.push({ requirement: 'Payment integration required', evidence: 'payment' });
  }
  if (lower.includes('clothing')) {
    confirmed.push({ requirement: 'Clothing business domain / products', evidence: 'clothing' });
  }
  if (lower.includes('e-commerce')) {
    confirmed.push({ requirement: 'E-commerce website scope', evidence: 'e-commerce' });
  }
  if (confirmed.length === 0) {
    const snippet = requestText.slice(0, Math.min(requestText.length, 80));
    confirmed.push({ requirement: `${projectType} project requested`, evidence: snippet });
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
      },
      {
        requirement: 'Budget range and constraints',
        importance: 'High',
        reason: 'Budget shapes technology choices, scope, and delivery approach.',
      },
      {
        requirement: 'Design references and brand guidelines',
        importance: 'Medium',
        reason: 'Helps align visual direction before design work starts.',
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
      },
      {
        question: 'Which specific integrations or platforms are required?',
        priority: 'P1',
        reason: 'Third-party integrations impact architecture and cost.',
      },
      {
        question: 'Do you have brand guidelines or reference examples you like?',
        priority: 'P2',
        reason: 'Reduces design ambiguity and revision cycles.',
      },
    ],
    draftBrief: {
      objective: requestText,
      scope: confirmed.map((c) => c.requirement),
      features: confirmed.map((c) => c.requirement),
      deliverables: ['Structured project plan', `${projectType} build`],
      timeline: 'To be confirmed',
      design: 'To be confirmed',
      clientResponsibilities: ['Provide content and brand assets'],
      technicalRequirements: [],
    },
    recommendations: ['Configure a valid API key in src/server/.env for live AI analysis.'],
  };
};

/**
 * Extract response text from either NVIDIA or Gemini API response format
 */
const extractAIResponse = (response) => {
  if (response.data?.choices?.[0]?.message?.content) {
    // NVIDIA / OpenAI-compatible format
    return response.data.choices[0].message.content;
  } else if (response.data?.candidates?.[0]?.content?.parts?.[0]?.text) {
    // Gemini format
    return response.data.candidates[0].content.parts[0].text;
  } else if (response.data?.candidates?.[0]?.content?.text) {
    // Fallback Gemini shape
    return response.data.candidates[0].content.text;
  } else {
    // Try to get any text content
    const text = Object.values(response.data).find(v => typeof v === 'string') || JSON.stringify(response.data);
    return String(text);
  }
};

/**
 * Build the analysis prompt for the AI
 */
const buildAnalysisPrompt = (requestText, projectType) => `
You are an experienced project manager and business analyst. Your task is to analyze an informal client request and convert it into a structured project brief.

INSTRUCTIONS:
1. Analyze the request text thoroughly
2. Identify confirmed requirements (with exact quotations as evidence)
3. Identify unclear/vague requirements and explain why
4. Identify missing information based on the project category
5. Generate relevant clarification questions prioritized by impact
6. Create a structured draft brief
7. Never invent information and present it as confirmed
8. Every confirmed requirement must have exact supporting quotation from the original request
9. Detect vague terms: modern, simple, user-friendly, attractive, fast, quickly, ASAP
10. Distinguish between explicitly stated vs inferred information
11. Mark uncertain information as "To be confirmed"
12. Prioritize questions by impact on scope, cost, schedule

PROJECT TYPE: ${projectType}

ORIGINAL REQUEST:
"${requestText}"

Return JSON with this exact structure:
{
  "projectOverview": {
    "projectName": "",
    "projectType": "",
    "objective": "",
    "summary": ""
  },
  "confirmed": [
    {
      "requirement": "",
      "evidence": ""
    }
  ],
  "unclear": [
    {
      "term": "",
      "reason": "",
      "clarification": ""
    }
  ],
  "missing": [
    {
      "requirement": "",
      "importance": "High",
      "reason": ""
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
      "reason": ""
    }
  ],
  "draftBrief": {
    "objective": "",
    "scope": [],
    "features": [],
    "deliverables": [],
    "timeline": "To be confirmed",
    "design": "To be confirmed",
    "clientResponsibilities": [],
    "technicalRequirements": []
  },
  "recommendations": []
}
`;

/**
 * Parse the AI response into structured format
 */
const parseAIResponse = (responseText) => {
  try {
    // Extract JSON from the response (AI may add surrounding text)
    const jsonMatch = responseText.match(/(\{[\s\S]*\})/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[1]);
      return {
        projectOverview: {
          projectName: parsed.projectOverview?.projectName || '',
          projectType: parsed.projectOverview?.projectType || '',
          objective: parsed.projectOverview?.objective || '',
          summary: parsed.projectOverview?.summary || '',
        },
        confirmed: (parsed.confirmed || []).map(item => ({
          requirement: item.requirement || '',
          evidence: item.evidence || '',
        })),
        unclear: (parsed.unclear || []).map(item => ({
          term: item.term || '',
          reason: item.reason || '',
          clarification: item.clarification || '',
        })),
        missing: (parsed.missing || []).map(item => ({
          requirement: item.requirement || '',
          importance: item.importance || 'High',
          reason: item.reason || '',
        })),
        deliverables: parsed.deliverables || [],
        constraints: parsed.constraints || [],
        responsibilities: (parsed.responsibilities || []).map(item => ({
          task: item.task || '',
          owner: item.owner || 'To be confirmed',
        })),
        questions: (parsed.questions || []).map(item => ({
          question: item.question || '',
          priority: item.priority || 'P3',
          reason: item.reason || '',
        })),
        draftBrief: {
          objective: parsed.draftBrief?.objective || '',
          scope: parsed.draftBrief?.scope || [],
          features: parsed.draftBrief?.features || [],
          deliverables: parsed.draftBrief?.deliverables || [],
          timeline: parsed.draftBrief?.timeline || 'To be confirmed',
          design: parsed.draftBrief?.design || 'To be confirmed',
          clientResponsibilities: parsed.draftBrief?.clientResponsibilities || [],
          technicalRequirements: parsed.draftBrief?.technicalRequirements || [],
        },
        recommendations: parsed.recommendations || [],
      };
    }
    throw new Error('No JSON found in AI response');
  } catch (error) {
    console.error('Parse error:', error.message);
    throw error;
  }
};

/**
 * Switch AI provider at runtime
 * @param {'gemini' | 'nvidia'} provider - The AI provider to use
 * @param {string} apiKey - The API key for the provider
 */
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

/**
 * Get current AI provider configuration
 */
export const getAIConfig = () => ({
  provider: AI_PROVIDER,
  hasKey: !!apiKey,
  isDemo: !apiKey,
});