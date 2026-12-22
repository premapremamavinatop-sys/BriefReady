/**
 * Analysis Prompt Template
 * 
 * This is the prompt sent to the Gemini AI for requirement analysis.
 * It includes instructions for the AI to follow when analyzing client requests.
 */

export const analysisPromptTemplate = (requestText, projectType) => `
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