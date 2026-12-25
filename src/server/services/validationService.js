/**
 * Bidirectional Evidence Validation & Grounding Layer
 *
 * Ensures:
 * 1. Every confirmed requirement has verbatim supporting evidence in the client's
 *    original request or one of their subsequent clarification replies.
 *    Ungrounded items are downgraded to assumptions requiring clarification.
 * 2. Every unclear requirement's `term` actually appears in the client's text
 *    (never allowing hallucinated vague terms like example words absent from input).
 * 3. Missing requirements are deduplicated and kept distinct from confirmed items.
 * 4. Assumptions are explicitly separated from confirmed facts.
 * 5. Reply merges preserve all previously confirmed requirements.
 */

const normalizeText = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[\u201C\u201D"']/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const stripSurroundingQuotes = (value) =>
  String(value || '')
    .trim()
    .replace(/^["'`\u201C\u201D\u2018\u2019]+|["'`\u201C\u201D\u2018\u2019]+$/g, '')
    .trim();

const makeId = (prefix, idx, seed) => {
  const slug = String(seed || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);
  return `${prefix}-${idx}-${slug || 'item'}`;
};

/**
 * Check if a quotation exists in the source text (case-insensitive, whitespace-normalized).
 */
export const validateQuotation = (sourceText, quotation) => {
  const cleaned = stripSurroundingQuotes(quotation);
  if (!cleaned || cleaned.length < 2) return false;
  const sourceNorm = normalizeText(sourceText);
  const quoteNorm = normalizeText(cleaned);
  return quoteNorm.length > 0 && sourceNorm.includes(quoteNorm);
};

/**
 * Find which source entry (Original request or Reply turn) contains the quotation.
 */
export const findEvidenceSource = (sources, quotation) => {
  const cleaned = stripSurroundingQuotes(quotation);
  if (!cleaned) return null;

  for (const src of sources) {
    if (validateQuotation(src.text, cleaned)) {
      const idx = src.text.toLowerCase().indexOf(cleaned.toLowerCase());
      const exactQuote = idx !== -1 ? src.text.slice(idx, idx + cleaned.length) : cleaned;
      return {
        sourceLabel: src.label,
        sourceTurn: src.turn,
        exactQuote,
      };
    }
  }
  return null;
};

/**
 * Infer a clean requirement category tag from text.
 */
export const inferCategory = (text) => {
  const lower = String(text || '').toLowerCase();
  if (/payment|checkout|gateway|stripe|razorpay|paypal|budget|cost|price|pricing|invoice|billing/.test(lower)) {
    return 'Payment';
  }
  if (/timeline|deadline|launch|milestone|schedule|quick|quickly|asap|week|month|date|delivery/.test(lower)) {
    return 'Timeline';
  }
  if (/design|ui|ux|layout|theme|color|colour|font|brand|logo|modern|attractive|style|responsive|wireframe/.test(lower)) {
    return 'Design';
  }
  if (/deliverable|handoff|handover|documentation|deployment|hosting|source code|training/.test(lower)) {
    return 'Deliverables';
  }
  if (/responsibilit|owner|client will|client to|content|copy|asset|approval|feedback|provide/.test(lower)) {
    return 'Responsibilities';
  }
  if (/api|database|sql|mongo|backend|server|framework|react|node|security|auth|login|integration|cloud|tech|stack/.test(lower)) {
    return 'Technical';
  }
  if (/shipping|logistics|fulfill|warehouse|tracking/.test(lower)) {
    return 'Shipping';
  }
  if (/data|dataset|model|algorithm|accuracy|training|inference|\bml\b|\bai\b/.test(lower)) {
    return 'Data & AI';
  }
  if (/ios|android|app store|play store|mobile|platform/.test(lower)) {
    return 'Platform';
  }
  return 'Features';
};

/**
 * Validate confirmed requirements against a single request text (backward compatible)
 * or an array of { label, turn, text } sources.
 */
export const validateConfirmedRequirements = (requestTextOrSources, confirmedItems = []) => {
  const sources = Array.isArray(requestTextOrSources)
    ? requestTextOrSources
    : [{ label: 'Original request', turn: 0, text: String(requestTextOrSources || '') }];

  return confirmedItems.map((item, idx) => {
    const evidenceText = stripSurroundingQuotes(item.evidence || '');
    const match = findEvidenceSource(sources, evidenceText);

    if (match) {
      return {
        ...item,
        id: item.id || makeId('conf', idx, item.requirement),
        evidence: match.exactQuote,
        sourceLabel: item.sourceLabel || match.sourceLabel,
        sourceTurn: item.sourceTurn ?? match.sourceTurn,
        category: item.category || inferCategory(`${item.requirement} ${match.exactQuote}`),
        isValid: true,
      };
    }

    return {
      ...item,
      id: item.id || makeId('conf-unv', idx, item.requirement),
      evidence: evidenceText,
      category: item.category || inferCategory(item.requirement),
      isValid: false,
      reason: 'Quoted evidence was not found verbatim in the client input. Moved to Assumptions for confirmation.',
      clarification: `Please confirm with the client whether "${item.requirement}" is actually required.`,
    };
  });
};

/**
 * Validate unclear terms against all client source texts (prevents hallucinated vague terms).
 */
export const validateUnclearRequirements = (sources, unclearItems = []) => {
  const seen = new Set();
  const valid = [];

  for (const item of unclearItems) {
    const rawTerm = stripSurroundingQuotes(item.term || '');
    if (!rawTerm) continue;

    const match = findEvidenceSource(sources, rawTerm);
    if (!match) {
      // Drop hallucinated vague terms absent from client text (e.g. "ASAP" when not written)
      continue;
    }

    const key = normalizeText(match.exactQuote);
    if (seen.has(key)) continue;
    seen.add(key);

    valid.push({
      ...item,
      id: item.id || makeId('unc', valid.length, match.exactQuote),
      term: match.exactQuote,
      evidence: match.exactQuote,
      sourceLabel: match.sourceLabel,
      sourceTurn: match.sourceTurn,
      category: item.category || inferCategory(`${match.exactQuote} ${item.reason || ''}`),
      reason: item.reason || `"${match.exactQuote}" is subjective or ambiguous and needs measurable criteria.`,
      clarification: item.clarification || `Ask the client to define "${match.exactQuote}" in concrete, measurable terms.`,
      resolved: Boolean(item.resolved),
      resolvedAnswer: item.resolvedAnswer || '',
    });
  }

  return valid;
};

/**
 * Deduplicate and enrich missing requirements while ensuring they don't duplicate
 * already-confirmed items.
 */
export const validateMissingRequirements = (missingItems = [], confirmedItems = []) => {
  const confirmedNorms = confirmedItems.map((c) => normalizeText(c.requirement));
  const seen = new Set();
  const valid = [];

  for (const item of missingItems) {
    const reqText = String(item.requirement || '').trim();
    if (!reqText) continue;

    const norm = normalizeText(reqText);
    if (seen.has(norm)) continue;
    if (confirmedNorms.some((cn) => cn === norm)) continue;

    seen.add(norm);
    valid.push({
      ...item,
      id: item.id || makeId('miss', valid.length, reqText),
      requirement: reqText,
      importance: ['High', 'Medium', 'Low'].includes(item.importance) ? item.importance : 'High',
      reason: item.reason || 'This information is not specified in the client request and affects scope, cost, or schedule.',
      category: item.category || inferCategory(reqText),
      resolved: Boolean(item.resolved),
      resolvedAnswer: item.resolvedAnswer || '',
    });
  }

  return valid;
};

/**
 * Normalize and deduplicate assumptions requiring clarification.
 */
export const validateAssumptions = (assumptions = [], confirmedItems = []) => {
  const confirmedNorms = new Set(confirmedItems.map((c) => normalizeText(c.requirement)));
  const seen = new Set();
  const valid = [];

  for (const item of assumptions) {
    const text = String(item.assumption || '').trim();
    if (!text) continue;
    const norm = normalizeText(text);
    if (seen.has(norm) || confirmedNorms.has(norm)) continue;
    seen.add(norm);

    valid.push({
      ...item,
      id: item.id || makeId('assump', valid.length, text),
      assumption: text,
      reason: item.reason || 'Inferred from context rather than explicitly stated by the client.',
      clarification: item.clarification || `Please confirm this assumption with the client: "${text}".`,
      category: item.category || inferCategory(text),
      status: item.status || 'needs_clarification',
    });
  }

  return valid;
};

/**
 * Deduplicate clarification questions and remove irrelevant/empty entries.
 */
export const deduplicateQuestions = (questions = []) => {
  const seen = new Set();
  const result = [];

  for (const q of questions) {
    const text = String(q.question || '').trim();
    if (!text) continue;
    const key = normalizeText(text).replace(/[?.!,;:]/g, '');
    if (seen.has(key)) continue;
    seen.add(key);

    result.push({
      ...q,
      id: q.id || makeId('q', result.length, text),
      question: text,
      priority: ['P1', 'P2', 'P3'].includes(q.priority) ? q.priority : 'P2',
      reason: q.reason || 'Clarifies scope, timeline, or acceptance criteria.',
      category: q.category || inferCategory(text),
    });
  }

  return result;
};

/**
 * Full bidirectional sanitization of an AI analysis response.
 * Supports either raw string requestText or multi-turn source array.
 */
export const sanitizeAIResponse = (aiResponse, requestTextOrSources) => {
  const sources = Array.isArray(requestTextOrSources)
    ? requestTextOrSources
    : [{ label: 'Original request', turn: 0, text: String(requestTextOrSources || '') }];

  const validatedConfirmedAll = validateConfirmedRequirements(sources, aiResponse.confirmed || []);
  const validConfirmed = validatedConfirmedAll.filter((item) => item.isValid);
  const downgraded = validatedConfirmedAll.filter((item) => !item.isValid);

  const confirmedSeen = new Set();
  const dedupedConfirmed = [];
  for (const item of validConfirmed) {
    const key = normalizeText(item.requirement);
    if (confirmedSeen.has(key)) continue;
    confirmedSeen.add(key);
    dedupedConfirmed.push(item);
  }

  const validUnclear = validateUnclearRequirements(sources, aiResponse.unclear || []);

  // Move downgraded ungrounded "confirmed" claims to Assumptions (never silently kept as confirmed!)
  const combinedAssumptions = [...(aiResponse.assumptions || [])];
  downgraded.forEach((downgradedItem) => {
    combinedAssumptions.push({
      assumption: downgradedItem.requirement,
      evidence: downgradedItem.evidence || '',
      reason: 'Downgraded from Confirmed — supporting quotation was not found verbatim in the client request.',
      clarification: downgradedItem.clarification || 'Please confirm this requirement directly with the client.',
      category: downgradedItem.category || inferCategory(downgradedItem.requirement),
      status: 'needs_clarification',
    });
  });

  const validAssumptions = validateAssumptions(combinedAssumptions, dedupedConfirmed);
  const validMissing = validateMissingRequirements(aiResponse.missing || [], dedupedConfirmed);
  const validQuestions = deduplicateQuestions(aiResponse.questions || []);

  const draftBrief = {
    objective: aiResponse.draftBrief?.objective || aiResponse.projectOverview?.objective || sources[0]?.text || '',
    scope: Array.isArray(aiResponse.draftBrief?.scope) ? aiResponse.draftBrief.scope : [],
    features: Array.isArray(aiResponse.draftBrief?.features) ? aiResponse.draftBrief.features : [],
    deliverables:
      Array.isArray(aiResponse.draftBrief?.deliverables) && aiResponse.draftBrief.deliverables.length > 0
        ? aiResponse.draftBrief.deliverables
        : Array.isArray(aiResponse.deliverables)
          ? aiResponse.deliverables
          : [],
    timeline: aiResponse.draftBrief?.timeline || 'To be confirmed',
    budgetPayment: aiResponse.draftBrief?.budgetPayment || 'To be confirmed',
    design: aiResponse.draftBrief?.design || 'To be confirmed',
    clientResponsibilities:
      Array.isArray(aiResponse.draftBrief?.clientResponsibilities) &&
      aiResponse.draftBrief.clientResponsibilities.length > 0
        ? aiResponse.draftBrief.clientResponsibilities
        : (aiResponse.responsibilities || []).map((r) =>
            r.owner && r.owner !== 'To be confirmed' ? `${r.task} (${r.owner})` : r.task
          ),
    technicalRequirements: Array.isArray(aiResponse.draftBrief?.technicalRequirements)
      ? aiResponse.draftBrief.technicalRequirements
      : [],
    additionalNotes: aiResponse.draftBrief?.additionalNotes || '',
  };

  return {
    ...aiResponse,
    confirmed: dedupedConfirmed,
    unclear: validUnclear,
    missing: validMissing,
    assumptions: validAssumptions,
    questions: validQuestions,
    deliverables:
      Array.isArray(aiResponse.deliverables) && aiResponse.deliverables.length > 0
        ? aiResponse.deliverables
        : draftBrief.deliverables,
    draftBrief,
    groundingReport: {
      totalConfirmedChecked: validatedConfirmedAll.length,
      confirmedGrounded: dedupedConfirmed.length,
      confirmedDowngraded: downgraded.length,
      totalUnclearChecked: (aiResponse.unclear || []).length,
      unclearGrounded: validUnclear.length,
      unclearDropped: Math.max(0, (aiResponse.unclear || []).length - validUnclear.length),
      assumptionsCount: validAssumptions.length,
      sourcesChecked: sources.length,
    },
  };
};

/**
 * Merge a multi-turn client reply analysis into the existing analysis WITHOUT
 * ever discarding previously confirmed requirements.
 */
export const mergeReplyAnalysis = (previousAnalysis, replyAnalysis, sources, latestTurnNumber) => {
  const latestSource = sources.find((s) => s.turn === latestTurnNumber) || sources[sources.length - 1];

  const validatedNewRaw = (replyAnalysis.newlyConfirmed || []).map((item, idx) => {
    const evidenceText = stripSurroundingQuotes(item.evidence || '');
    const replyMatch = latestSource ? findEvidenceSource([latestSource], evidenceText) : null;
    const match = replyMatch || findEvidenceSource(sources, evidenceText);

    if (match) {
      return {
        ...item,
        id: makeId(`conf-t${latestTurnNumber}`, idx, item.requirement),
        evidence: match.exactQuote,
        sourceLabel: match.sourceLabel,
        sourceTurn: match.sourceTurn,
        category: item.category || inferCategory(`${item.requirement} ${match.exactQuote}`),
        isValid: true,
      };
    }
    return {
      ...item,
      isValid: false,
      category: item.category || inferCategory(item.requirement),
    };
  });

  const validNewConfirmed = validatedNewRaw.filter((i) => i.isValid);
  const downgradedNew = validatedNewRaw.filter((i) => !i.isValid);

  const existingConfirmed = Array.isArray(previousAnalysis.confirmed) ? [...previousAnalysis.confirmed] : [];
  const seenConfirmed = new Set(existingConfirmed.map((c) => normalizeText(c.requirement)));
  const addedConfirmed = [];

  for (const item of validNewConfirmed) {
    const key = normalizeText(item.requirement);
    if (seenConfirmed.has(key)) continue;
    seenConfirmed.add(key);
    existingConfirmed.push(item);
    addedConfirmed.push(item);
  }

  const resolvedUnclearSet = new Set(
    (replyAnalysis.resolvedUnclearTerms || []).map((t) => normalizeText(stripSurroundingQuotes(t)))
  );
  const resolvedUnclearList = [];
  const remainingUnclear = [];

  for (const u of previousAnalysis.unclear || []) {
    const uNorm = normalizeText(stripSurroundingQuotes(u.term));
    const isResolved =
      resolvedUnclearSet.has(uNorm) ||
      [...resolvedUnclearSet].some((r) => r && (uNorm.includes(r) || r.includes(uNorm)));

    if (isResolved) {
      resolvedUnclearList.push({ ...u, resolved: true });
    } else {
      remainingUnclear.push(u);
    }
  }

  const groundedNewUnclear = validateUnclearRequirements(sources, replyAnalysis.remainingUnclear || []);
  const unclearSeen = new Set(remainingUnclear.map((u) => normalizeText(u.term)));
  for (const nu of groundedNewUnclear) {
    const key = normalizeText(nu.term);
    if (!unclearSeen.has(key) && !resolvedUnclearSet.has(key)) {
      unclearSeen.add(key);
      remainingUnclear.push(nu);
    }
  }

  const resolvedMissingSet = new Set(
    (replyAnalysis.resolvedMissingRequirements || []).map((m) => normalizeText(m))
  );
  const resolvedMissingList = [];
  const remainingMissing = [];

  for (const m of previousAnalysis.missing || []) {
    const mNorm = normalizeText(m.requirement);
    const isResolved =
      resolvedMissingSet.has(mNorm) ||
      [...resolvedMissingSet].some((r) => r && (mNorm.includes(r) || r.includes(mNorm)));

    if (isResolved) {
      resolvedMissingList.push({ ...m, resolved: true });
    } else {
      remainingMissing.push(m);
    }
  }

  const newMissingValidated = validateMissingRequirements(replyAnalysis.remainingMissing || [], existingConfirmed);
  const missingSeen = new Set(remainingMissing.map((m) => normalizeText(m.requirement)));
  for (const nm of newMissingValidated) {
    const key = normalizeText(nm.requirement);
    if (!missingSeen.has(key) && !resolvedMissingSet.has(key)) {
      missingSeen.add(key);
      remainingMissing.push(nm);
    }
  }

  const assumptionPool = [
    ...(previousAnalysis.assumptions || []),
    ...(replyAnalysis.newAssumptions || []),
    ...downgradedNew.map((d) => ({
      assumption: d.requirement,
      reason: 'Mentioned during reply analysis but exact supporting quotation was not found in client text.',
      clarification: `Please confirm whether "${d.requirement}" is agreed upon.`,
      category: d.category || inferCategory(d.requirement),
      status: 'needs_clarification',
    })),
  ];
  const mergedAssumptions = validateAssumptions(assumptionPool, existingConfirmed);

  const prevBrief = previousAnalysis.draftBrief || {};
  const updates = replyAnalysis.draftBriefUpdates || {};

  const mergeUniqueStrings = (base = [], extra = []) => {
    const seen = new Set(base.map((s) => normalizeText(s)));
    const out = [...base];
    for (const s of extra) {
      const cleaned = String(s || '').trim();
      if (!cleaned) continue;
      const key = normalizeText(cleaned);
      if (!seen.has(key)) {
        seen.add(key);
        out.push(cleaned);
      }
    }
    return out;
  };

  const isConcreteValue = (v) => v && String(v).trim() && normalizeText(v) !== 'to be confirmed';

  const updatedBrief = {
    ...prevBrief,
    objective: isConcreteValue(updates.objective) ? updates.objective : prevBrief.objective || '',
    timeline: isConcreteValue(updates.timeline) ? updates.timeline : prevBrief.timeline || 'To be confirmed',
    budgetPayment: isConcreteValue(updates.budgetPayment)
      ? updates.budgetPayment
      : prevBrief.budgetPayment || 'To be confirmed',
    design: isConcreteValue(updates.design) ? updates.design : prevBrief.design || 'To be confirmed',
    scope: mergeUniqueStrings(prevBrief.scope, updates.scope),
    features: mergeUniqueStrings(
      prevBrief.features,
      [...(updates.features || []), ...addedConfirmed.map((c) => c.requirement)]
    ),
    deliverables: mergeUniqueStrings(prevBrief.deliverables, updates.deliverables),
    clientResponsibilities: mergeUniqueStrings(prevBrief.clientResponsibilities, updates.clientResponsibilities),
    technicalRequirements: mergeUniqueStrings(prevBrief.technicalRequirements, updates.technicalRequirements),
    additionalNotes: [prevBrief.additionalNotes, updates.additionalNotes].filter(Boolean).join('\n').trim(),
  };

  const updatedQuestions = deduplicateQuestions(replyAnalysis.updatedQuestions || []);

  const mergedAnalysis = {
    ...previousAnalysis,
    confirmed: existingConfirmed,
    unclear: remainingUnclear,
    missing: remainingMissing,
    assumptions: mergedAssumptions,
    questions: updatedQuestions,
    deliverables: updatedBrief.deliverables,
    draftBrief: updatedBrief,
  };

  return {
    mergedAnalysis,
    turnDiff: {
      addedConfirmed,
      resolvedUnclear: resolvedUnclearList,
      resolvedMissing: resolvedMissingList,
      downgradedFromReply: downgradedNew.length,
      summary:
        replyAnalysis.summary ||
        `Added ${addedConfirmed.length} confirmed requirement(s), resolved ${resolvedUnclearList.length} unclear and ${resolvedMissingList.length} missing item(s).`,
    },
  };
};
