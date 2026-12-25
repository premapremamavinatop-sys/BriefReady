/**
 * Dynamic Category-Wise Requirement Readiness Score Calculator
 *
 * Computes a transparent 0-100 score strictly from categories that actually exist
 * in the client's request, analysis, draft brief, and checklist — never fabricating
 * irrelevant categories that are absent from the project.
 */

import { inferCategory } from './validationService.js';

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

const isConcreteText = (value) => {
  const s = String(value || '').trim().toLowerCase();
  return Boolean(s) && s !== 'to be confirmed' && s !== 'tbd' && s !== 'n/a';
};

const collectActiveCategories = (analysis = {}, draftBrief = {}) => {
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

  (analysis.unclear || []).forEach((item) => {
    const cat = item.category || inferCategory(`${item.term} ${item.reason || ''}`);
    if (item.resolved) ensure(cat).confirmed += 1;
    else ensure(cat).unclear += 1;
  });

  (analysis.missing || []).forEach((item) => {
    const cat = item.category || inferCategory(item.requirement);
    if (item.resolved) ensure(cat).confirmed += 1;
    else ensure(cat).missing += 1;
  });

  (analysis.assumptions || []).forEach((item) => {
    const cat = item.category || inferCategory(item.assumption);
    if (item.status === 'confirmed') ensure(cat).confirmed += 1;
    else if (item.status !== 'rejected') ensure(cat).assumptions += 1;
  });

  if (Array.isArray(draftBrief.features) && draftBrief.features.length > 0) {
    ensure('Features').briefFilled = true;
  }
  if (Array.isArray(draftBrief.deliverables) && draftBrief.deliverables.length > 0) {
    ensure('Deliverables').briefFilled = true;
  }
  if (Array.isArray(draftBrief.clientResponsibilities) && draftBrief.clientResponsibilities.length > 0) {
    ensure('Responsibilities').briefFilled = true;
  }
  if (Array.isArray(draftBrief.technicalRequirements) && draftBrief.technicalRequirements.length > 0) {
    ensure('Technical').briefFilled = true;
  }
  if (isConcreteText(draftBrief.timeline)) {
    ensure('Timeline').briefFilled = true;
  }
  if (isConcreteText(draftBrief.budgetPayment)) {
    ensure('Payment').briefFilled = true;
  }
  if (isConcreteText(draftBrief.design)) {
    ensure('Design').briefFilled = true;
  }

  return buckets;
};

export const calculateReadinessScore = (aiAnalysis = {}, projectType = '', options = {}) => {
  const draftBrief = options.draftBrief || aiAnalysis.draftBrief || {};
  const completedIds = new Set(Array.isArray(options.checklistCompletedIds) ? options.checklistCompletedIds : []);

  const buckets = collectActiveCategories(aiAnalysis, draftBrief);

  (aiAnalysis.missing || []).forEach((item, i) => {
    if (item.resolved) return;
    const id = item.id || `missing-${i}`;
    const cat = item.category || inferCategory(item.requirement);
    const bucket = buckets.get(CATEGORY_LABELS[cat] ? cat : 'Features');
    if (bucket) {
      bucket.checklistTotal += 1;
      if (completedIds.has(id)) bucket.checklistDone += 1;
    }
  });

  (aiAnalysis.unclear || []).forEach((item, i) => {
    if (item.resolved) return;
    const id = item.id || `unclear-${i}`;
    const cat = item.category || inferCategory(`${item.term} ${item.reason || ''}`);
    const bucket = buckets.get(CATEGORY_LABELS[cat] ? cat : 'Features');
    if (bucket) {
      bucket.checklistTotal += 1;
      if (completedIds.has(id)) bucket.checklistDone += 1;
    }
  });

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

  let finalScore = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;

  const { checklistCompleted = 0, totalChecklist = 0 } = options;
  if (completedIds.size === 0 && totalChecklist > 0 && checklistCompleted > 0) {
    finalScore = Math.min(100, finalScore + Math.round((checklistCompleted / totalChecklist) * 15));
  }

  finalScore = Math.min(100, Math.max(0, finalScore));

  const confirmedCount = (aiAnalysis.confirmed || []).length;
  const unclearCount = (aiAnalysis.unclear || []).filter((u) => !u.resolved).length;
  const missingCount = (aiAnalysis.missing || []).filter((m) => !m.resolved).length;
  const assumptionsCount = (aiAnalysis.assumptions || []).filter(
    (a) => a.status !== 'confirmed' && a.status !== 'rejected'
  ).length;
  const clearCategories = categories.filter((c) => c.score >= 80).length;

  const addressedCategories = {};
  categories.forEach((c) => {
    addressedCategories[c.key] = c.score >= 60;
  });

  const explanation = `Readiness score: ${finalScore}/100 across ${categories.length} extracted ${
    categories.length === 1 ? 'category' : 'categories'
  } (${clearCategories} clear). ${confirmedCount} confirmed, ${unclearCount} unclear, ${missingCount} missing, ${assumptionsCount} assumptions.`;

  return {
    score: finalScore,
    totalPossible: 100,
    categories,
    addressedCategories,
    confirmedCount,
    unclearCount,
    missingCount,
    assumptionsCount,
    checklistCompleted: completedIds.size || checklistCompleted,
    explanation,
    projectType,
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

export const getScoreCategory = (score) => {
  if (score >= 80) return { label: 'Excellent', color: 'green', description: 'Project is well-defined and ready to start.' };
  if (score >= 60) return { label: 'Good', color: 'teal', description: 'Most requirements are clarified. Some details still need confirmation.' };
  if (score >= 40) return { label: 'Fair', color: 'orange', description: 'Several key details are unclear or missing. Recommend generating clarification questions.' };
  if (score >= 20) return { label: 'Needs Work', color: 'orange-red', description: 'Many important details are missing. Significant clarification needed before development.' };
  return { label: 'Not Started', color: 'red', description: 'Very few requirements are clarified. Strongly recommend starting with client clarification.' };
};
