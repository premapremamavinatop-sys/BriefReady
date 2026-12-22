/**
 * Requirement Readiness Score Calculator
 * 
 * Calculates a score from 0 to 100 based on how well the project requirements
 * are clarified. Uses a transparent rule-based mechanism, not AI random generation.
 */

// Category weights based on project type
const CATEGORY_WEIGHTS = {
  'Website Development': {
    pages: 10,
    navigation: 5,
    homepage: 5,
    about: 5,
    contact: 5,
    features: 20,
    design: 15,
    technical: 15,
    timeline: 10,
    responsiveness: 5,
  },
  'Mobile Application': {
    screens: 10,
    platform: 10,
    features: 20,
    design: 15,
    technical: 15,
    timeline: 10,
    appStores: 5,
    api: 5,
  },
  'E-commerce': {
    products: 15,
    payment: 20,
    cart: 10,
    catalog: 10,
    design: 15,
    technical: 15,
    timeline: 10,
    shipping: 5,
  },
  'Software Development': {
    features: 20,
    technical: 20,
    timeline: 15,
    api: 10,
    database: 10,
    design: 10,
    deployment: 5,
  },
  'AI/ML Project': {
    useCase: 15,
    data: 20,
    models: 20,
    technical: 15,
    timeline: 10,
    deployment: 5,
    integration: 5,
  },
};

// Default weights for 'Other' category
const DEFAULT_WEIGHTS = {
  pages: 10,
  navigation: 5,
  homepage: 5,
  about: 5,
  contact: 5,
  features: 20,
  design: 15,
  technical: 15,
  timeline: 10,
  responsiveness: 5,
};

/**
 * Calculate the Requirement Readiness Score (0-100)
 * 
 * @param {Object} aiAnalysis - The AI analysis result
 * @param {string} projectType - The selected project category
 * @param {Object} userEdits - Any user edits to the brief (optional)
 * @returns {Object} - Score breakdown and explanation
 */
export const calculateReadinessScore = (aiAnalysis, projectType, userEdits = {}) => {
  const weights = CATEGORY_WEIGHTS[projectType] || DEFAULT_WEIGHTS;
  const confirmed = aiAnalysis.confirmed || [];
  const unclear = aiAnalysis.unclear || [];
  const missing = aiAnalysis.missing || [];
  
  // Track which weight categories are addressed by confirmed requirements
  const addressedCategories = {};
  let totalPossibleScore = 0;
  let earnedScore = 0;
  
  // Initialize categories
  Object.keys(weights).forEach(key => {
    addressedCategories[key] = false;
    totalPossibleScore += weights[key];
  });
  
  // Score based on confirmed requirements
  confirmed.forEach(item => {
    const requirementLower = item.requirement.toLowerCase();
    
    // Map confirmed requirements to weight categories
    if (projectType === 'Website Development') {
      if (/page|landing|subpage/.test(requirementLower)) addressedCategories.pages = true;
      if (/navig|menu|header|footer/.test(requirementLower)) addressedCategories.navigation = true;
      if (/home/.test(requirementLower)) addressedCategories.homepage = true;
      if (/about/.test(requirementLower)) addressedCategories.about = true;
      if (/contact/.test(requirementLower)) addressedCategories.contact = true;
      if (/feature/.test(requirementLower)) addressedCategories.features = true;
      if (/design|\bui\b|\bux\b|color|font|style/.test(requirementLower)) addressedCategories.design = true;
      if (/tech|database|\bapi\b|server|framework|react|html|css/.test(requirementLower)) addressedCategories.technical = true;
      if (/timeline|deadline|schedule/.test(requirementLower)) addressedCategories.timeline = true;
      if (/responsive|mobile|tablet/.test(requirementLower)) addressedCategories.responsiveness = true;
    }
    else if (projectType === 'Mobile Application') {
      if (/screen|page/.test(requirementLower)) addressedCategories.screens = true;
      if (/ios|android/.test(requirementLower)) addressedCategories.platform = true;
      if (/feature/.test(requirementLower)) addressedCategories.features = true;
      if (/design|\bui\b|\bux\b/.test(requirementLower)) addressedCategories.design = true;
      if (/tech|\bapi\b|database/.test(requirementLower)) addressedCategories.technical = true;
      if (/timeline|deadline/.test(requirementLower)) addressedCategories.timeline = true;
      if (/app.store|play|store/.test(requirementLower)) addressedCategories.appStores = true;
      if (/\bapi\b/.test(requirementLower)) addressedCategories.api = true;
    }
    else if (projectType === 'E-commerce') {
      if (/product|clothing|store|e-commerce|ecommerce/.test(requirementLower)) addressedCategories.products = true;
      if (/catalog|category|inventory/.test(requirementLower)) addressedCategories.catalog = true;
      if (/payment|checkout|payment gateway/.test(requirementLower)) addressedCategories.payment = true;
      if (/cart|shopping cart/.test(requirementLower)) addressedCategories.cart = true;
      if (/design|\bui\b|\bux\b|brand/.test(requirementLower)) addressedCategories.design = true;
      if (/tech|\bapi\b|integration/.test(requirementLower)) addressedCategories.technical = true;
      if (/timeline|deadline/.test(requirementLower)) addressedCategories.timeline = true;
      if (/shipping|shipping method/.test(requirementLower)) addressedCategories.shipping = true;
    }
    else if (projectType === 'Software Development') {
      if (/feature/.test(requirementLower)) addressedCategories.features = true;
      if (/tech|database|\bapi\b|server|framework/.test(requirementLower)) addressedCategories.technical = true;
      if (/timeline|deadline|milestone/.test(requirementLower)) addressedCategories.timeline = true;
      if (/\bapi\b/.test(requirementLower)) addressedCategories.api = true;
      if (/database|sql|mongodb/.test(requirementLower)) addressedCategories.database = true;
      if (/design|\bui\b|\bux\b/.test(requirementLower)) addressedCategories.design = true;
      if (/deployment|host|server/.test(requirementLower)) addressedCategories.deployment = true;
    }
    else if (projectType === 'AI/ML Project') {
      if (/use.case|purpose|application/.test(requirementLower)) addressedCategories.useCase = true;
      if (/data|dataset|training/.test(requirementLower)) addressedCategories.data = true;
      if (/model|algorithm|\bai\b/.test(requirementLower)) addressedCategories.models = true;
      if (/tech|framework|library/.test(requirementLower)) addressedCategories.technical = true;
      if (/timeline|deadline/.test(requirementLower)) addressedCategories.timeline = true;
      if (/deployment|production/.test(requirementLower)) addressedCategories.deployment = true;
      if (/integration|\bapi\b|system/.test(requirementLower)) addressedCategories.integration = true;
    }
    else {
      if (/page|landing|subpage/.test(requirementLower)) addressedCategories.pages = true;
      if (/navig|menu|header|footer/.test(requirementLower)) addressedCategories.navigation = true;
      if (/home/.test(requirementLower)) addressedCategories.homepage = true;
      if (/about/.test(requirementLower)) addressedCategories.about = true;
      if (/contact/.test(requirementLower)) addressedCategories.contact = true;
      if (/feature/.test(requirementLower)) addressedCategories.features = true;
      if (/design|\bui\b|\bux\b|color|font|style/.test(requirementLower)) addressedCategories.design = true;
      if (/tech|database|\bapi\b|server|framework/.test(requirementLower)) addressedCategories.technical = true;
      if (/timeline|deadline|schedule/.test(requirementLower)) addressedCategories.timeline = true;
      if (/responsive|mobile|tablet/.test(requirementLower)) addressedCategories.responsiveness = true;
    }
  });
  
  // Calculate earned score
  Object.keys(addressedCategories).forEach(category => {
    if (addressedCategories[category]) {
      earnedScore += weights[category];
    }
  });
  
  // Adjust based on user edits (if checklist items are completed)
  const { checklistCompleted = 0, totalChecklist = 0 } = userEdits;
  if (totalChecklist > 0 && checklistCompleted > 0) {
    const editBonus = Math.round((checklistCompleted / totalChecklist) * 15); // Up to 15 bonus points
    earnedScore = Math.min(earnedScore + editBonus, 100);
  }
  
  // Calculate final score
  const rawScore = Math.round((earnedScore / totalPossibleScore) * 100);
  const finalScore = Math.min(Math.max(rawScore, 0), 100);
  
  // Count requirements
  const confirmedCount = confirmed.length;
  const unclearCount = unclear.length;
  const missingCount = missing.length;
  
  // Generate explanation
  const addressedCount = Object.keys(addressedCategories).filter(k => addressedCategories[k]).length;
  const explanation = `Readiness score: ${finalScore}/100. ${addressedCount} of ${Object.keys(weights).length} requirement categories addressed. ${confirmedCount} confirmed, ${unclearCount} unclear, ${missingCount} missing.`;
  
  return {
    score: finalScore,
    totalPossible: 100,
    earnedScore,
    totalPossibleScore,
    addressedCategories,
    confirmedCount,
    unclearCount,
    missingCount,
    explanation,
    breakdown: {
      confirmed: confirmedCount,
      unclear: unclearCount,
      missing: missingCount,
      addressed: addressedCount,
      total: Object.keys(weights).length,
    },
  };
};

/**
 * Get the score category description
 */
export const getScoreCategory = (score) => {
  if (score >= 80) return { label: 'Excellent', color: 'green', description: 'Project is well-defined and ready to start.' };
  if (score >= 60) return { label: 'Good', color: 'teal', description: 'Most requirements are clarified. Some details still need confirmation.' };
  if (score >= 40) return { label: 'Fair', color: 'orange', description: 'Several key details are unclear or missing. Recommend generating clarification questions.' };
  if (score >= 20) return { label: 'Needs Work', color: 'orange-red', description: 'Many important details are missing. Significant clarification needed before development.' };
  return { label: 'Not Started', color: 'red', description: 'Very few requirements are clarified. Strongly recommend starting with client clarification.' };
};