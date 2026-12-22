/**
 * Evidence Validation Layer
 * 
 * For every confirmed requirement, verifies that the evidence quotation
 * actually exists in the original request. If the quotation does not exist,
 * the confirmed item is downgraded to unclear.
 */

export const validateConfirmedRequirements = (requestText, confirmedItems) => {
  const requestLower = requestText.toLowerCase();
  const validated = [];

  confirmedItems.forEach(item => {
    const evidenceText = (item.evidence || '').trim();
    const evidenceLower = evidenceText.toLowerCase();
    
    // Check if the evidence quotation exists in the original request
    // We check for a partial match - the evidence should be a substring of the request
    const exactMatch = evidenceLower.length > 0 && requestLower.includes(evidenceLower);
    
    if (exactMatch) {
      // Evidence exists in the request - keep as confirmed
      validated.push({
        ...item,
        isValid: true,
      });
    } else {
      // Evidence not found - downgrade to unclear
      // Find the closest vague term or create a new unclear item
      validated.push({
        requirement: item.requirement,
        evidence: item.evidence,
        isValid: false,
        term: item.requirement,
        reason: 'Evidence not found in original request. This requirement was inferred rather than explicitly stated.',
        clarification: 'Please confirm this requirement directly with the client.',
      });
    }
  });

  return validated;
};

/**
 * Validate that a quotation exists in the request text
 * Returns true if the quotation is found (case-insensitive partial match)
 */
export const validateQuotation = (requestText, quotation) => {
  if (!quotation || !quotation.trim()) return false;
  const requestLower = requestText.toLowerCase();
  const quotationLower = quotation.trim().toLowerCase();
  return requestLower.includes(quotationLower);
};

/**
 * Sanitize and validate the AI response to ensure no unsupported assumptions
 * as confirmed facts
 */
export const sanitizeAIResponse = (aiResponse, requestText) => {
  // Validate each confirmed requirement has evidence in the request
  if (aiResponse.confirmed) {
    aiResponse.confirmed = validateConfirmedRequirements(requestText, aiResponse.confirmed);
  }
  
  // Ensure unclear and missing arrays exist
  if (!aiResponse.unclear) aiResponse.unclear = [];
  if (!aiResponse.missing) aiResponse.missing = [];
  
  // If any confirmed items were downgraded, add them to unclear
  const downgraded = aiResponse.confirmed.filter(item => !item.isValid);
  const validConfirmed = aiResponse.confirmed.filter(item => item.isValid);
  
  // Add downgraded items to unclear if they're not already there
  downgraded.forEach(downgradedItem => {
    if (!aiResponse.unclear.some(u => u.requirement === downgradedItem.requirement)) {
      aiResponse.unclear.push({
        requirement: downgradedItem.requirement,
        evidence: downgradedItem.evidence,
        term: downgradedItem.requirement,
        reason: 'Downgraded from confirmed - evidence not found in original request',
        clarification: 'Please confirm this requirement directly with the client.',
      });
    }
  });
  
  return {
    ...aiResponse,
    confirmed: validConfirmed,
  };
};