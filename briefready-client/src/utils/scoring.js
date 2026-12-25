/**
 * Client-side mirror of the backend's Dynamic Category-Wise Readiness Score calculator.
 * Keeps the Readiness Score and category breakdown updating instantaneously on every
 * checklist toggle, draft brief edit, add/remove requirement, or clarification.
 */

const CATEGORY_LABELS = {
  Payment: 'Payment & Budget',
  Timeline: 'Timeline',
  Design: 'Design',
  Features: 'Features',
  Deliverables: 'Deliverables',
  Responsibilities: 'Responsibilities',
  Technical: 'Technical',
  Shipping: 'Shipping',
  'Data & AI': 'Data & AI',
  Platform: 'Platform',
};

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

const isConcreteText = (value) => {
  const s = String(value || '').trim().toLowerCase();
  return Boolean(s) && s !== 'to be confirmed' && s !== 'tbd' && s !== 'n/a';
};

export const calculateDynamicScore = (analysis = {}, draftBrief = null, checklistCompletedIds = []) => {
  const brief = draftBrief || analysis?.draftBrief || {};
  const completedSet = new Set(Array.isArray(checklistCompletedIds) ? checklistCompletedIds : [...(checklistCompletedIds || [])]);
  const buckets = new Map();

  const ensure = (cat) => {
    const key = CATEGORY_LABELS[cat] ? cat : 'Features';
    if (!buckets.has(key)) {
      buckets.set(key, {
        key,
        label: CATEGORY_LABELS[key],
        confirmed: 0,
        unclear: 0,
        missing: 0,
        assumptions: 0,
        checklistTotal: 0,
        checklistDone: 0,
        briefFilled: false,
      });
    }
    return buckets.get(key);
  };

  (analysis.confirmed || []).forEach((item) => {
    const cat = item.category || inferCategory(`${item.requirement} ${item.evidence || ''}`);
    ensure(cat).confirmed += 1;
  });

  (analysis.unclear || []).forEach((item, i) => {
    const cat = item.category || inferCategory(`${item.term} ${item.reason || ''}`);
    const bucket = ensure(cat);
    if (item.resolved) {
      bucket.confirmed += 1;
    } else {
      bucket.unclear += 1;
      bucket.checklistTotal += 1;
      const id = item.id || `unclear-${i}`;
      if (completedSet.has(id)) bucket.checklistDone += 1;
    }
  });

  (analysis.missing || []).forEach((item, i) => {
    const cat = item.category || inferCategory(item.requirement);
    const bucket = ensure(cat);
    if (item.resolved) {
      bucket.confirmed += 1;
    } else {
      bucket.missing += 1;
      bucket.checklistTotal += 1;
      const id = item.id || `missing-${i}`;
      if (completedSet.has(id)) bucket.checklistDone += 1;
    }
  });

  (analysis.assumptions || []).forEach((item) => {
    const cat = item.category || inferCategory(item.assumption);
    if (item.status === 'confirmed') ensure(cat).confirmed += 1;
    else if (item.status !== 'rejected') ensure(cat).assumptions += 1;
  });

  if (Array.isArray(brief.features) && brief.features.length > 0) ensure('Features').briefFilled = true;
  if (Array.isArray(brief.deliverables) && brief.deliverables.length > 0) ensure('Deliverables').briefFilled = true;
  if (Array.isArray(brief.clientResponsibilities) && brief.clientResponsibilities.length > 0) ensure('Responsibilities').briefFilled = true;
  if (Array.isArray(brief.technicalRequirements) && brief.technicalRequirements.length > 0) ensure('Technical').briefFilled = true;
  if (isConcreteText(brief.timeline)) ensure('Timeline').briefFilled = true;
  if (isConcreteText(brief.budgetPayment)) ensure('Payment').briefFilled = true;
  if (isConcreteText(brief.design)) ensure('Design').briefFilled = true;

  const categories = [];
  for (const b of buckets.values()) {
    const positiveUnits = b.confirmed + b.checklistDone + (b.briefFilled ? 1 : 0);
    const openPenaltyUnits =
      Math.max(0, b.unclear + b.missing - b.checklistDone) + b.assumptions * 0.5;
    const totalUnits = positiveUnits + openPenaltyUnits;
    const catScore = totalUnits > 0 ? Math.min(100, Math.max(0, Math.round((positiveUnits / totalUnits) * 100))) : 0;
    const status = catScore >= 80 ? 'Clear' : catScore >= 45 ? 'Partial' : 'Needs Clarification';

    categories.push({
      key: b.key,
      label: b.label,
      score: catScore,
      status,
      confirmed: b.confirmed,
      unclear: b.unclear,
      missing: b.missing,
      assumptions: b.assumptions,
      briefFilled: b.briefFilled,
      checklistDone: b.checklistDone,
      checklistTotal: b.checklistTotal,
    });
  }

  categories.sort(
    (a, b) =>
      a.score - b.score ||
      b.confirmed + b.unclear + b.missing - (a.confirmed + a.unclear + a.missing)
  );

  let totalWeight = 0;
  let weightedSum = 0;
  for (const c of categories) {
    const weight = Math.max(1, c.confirmed + c.unclear + c.missing + c.assumptions + (c.briefFilled ? 1 : 0));
    weightedSum += c.score * weight;
    totalWeight += weight;
  }

  const finalScore = totalWeight > 0 ? Math.min(100, Math.max(0, Math.round(weightedSum / totalWeight))) : 0;
  const confirmedCount = (analysis.confirmed || []).length;
  const unclearCount = (analysis.unclear || []).filter((u) => !u.resolved).length;
  const missingCount = (analysis.missing || []).filter((m) => !m.resolved).length;
  const assumptionsCount = (analysis.assumptions || []).filter(
    (a) => a.status !== 'confirmed' && a.status !== 'rejected'
  ).length;
  const clearCategories = categories.filter((c) => c.score >= 80).length;

  return {
    score: finalScore,
    totalPossible: 100,
    categories,
    confirmedCount,
    unclearCount,
    missingCount,
    assumptionsCount,
    checklistCompleted: completedSet.size,
    explanation: `Readiness score: ${finalScore}/100 across ${categories.length} extracted ${
      categories.length === 1 ? 'category' : 'categories'
    } (${clearCategories} clear). ${confirmedCount} confirmed, ${unclearCount} unclear, ${missingCount} missing, ${assumptionsCount} assumptions.`,
    breakdown: {
      confirmed: confirmedCount,
      unclear: unclearCount,
      missing: missingCount,
      assumptions: assumptionsCount,
      addressed: clearCategories,
      total: categories.length,
    },
  };
};
