import { analyzeRequest } from '../services/aiService.js';
import { sanitizeAIResponse, validateQuotation } from '../services/validationService.js';
import { calculateReadinessScore } from '../services/scoringService.js';

export const analyzeRequirements = async (req, res) => {
  try {
    const { requestText, projectType } = req.body;

    // Input validation
    if (!requestText || !requestText.trim()) {
      return res.status(400).json({ error: 'Request text is required' });
    }

    if (!projectType) {
      return res.status(400).json({ error: 'Project type is required' });
    }

    if (requestText.length > 2000) {
      return res.status(400).json({ error: 'Request text is too long. Please keep it under 2000 characters.' });
    }

    // Step 1: Send to AI for analysis
    let aiAnalysis;
    try {
      aiAnalysis = await analyzeRequest(requestText.trim(), projectType);
    } catch (aiError) {
      return res.status(502).json({
        error: aiError.message || 'AI analysis failed. Please check your API configuration.',
        message: aiError.message || 'AI analysis failed. Please check your API configuration.',
      });
    }

    // Step 2: Validate evidence for confirmed requirements
    const validatedAnalysis = sanitizeAIResponse(aiAnalysis, requestText.trim());

    // Step 3: Calculate readiness score
    const scoreResult = calculateReadinessScore(validatedAnalysis, projectType);

    // Step 4: Return complete response
    res.json({
      success: true,
      isDemo: !!aiAnalysis.isDemo,
      requestText: requestText.trim(),
      projectType,
      analysis: validatedAnalysis,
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