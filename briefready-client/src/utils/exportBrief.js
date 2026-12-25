import { jsPDF } from 'jspdf';

const safeFileSlug = (title) =>
  String(title || 'briefready-project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'briefready-project';

/**
 * Build a clean, professional Markdown representation of the finalized project brief.
 */
export const buildMarkdownBrief = ({ projectTitle, projectType, requestText, analysis, draftBrief, readinessScore, revisionLabel }) => {
  const brief = draftBrief || analysis?.draftBrief || {};
  const title = projectTitle || analysis?.projectOverview?.projectName || `${projectType || 'Project'} Brief`;
  const lines = [];

  lines.push(`# ${title}`);
  lines.push('');
  lines.push(`- **Project Type:** ${projectType || 'General'}`);
  lines.push(`- **Readiness Score:** ${readinessScore?.score ?? 0}/100`);
  if (revisionLabel) lines.push(`- **Revision:** ${revisionLabel}`);
  lines.push(`- **Generated:** ${new Date().toLocaleString()}`);
  lines.push('');

  lines.push('## Project Objective');
  lines.push(brief.objective || requestText || 'To be confirmed');
  lines.push('');

  if (requestText) {
    lines.push('## Original Client Request');
    lines.push(`> ${requestText.replace(/\n/g, '\n> ')}`);
    lines.push('');
  }

  // Category Readiness Breakdown
  if (Array.isArray(readinessScore?.categories) && readinessScore.categories.length > 0) {
    lines.push('## Readiness Breakdown by Category');
    lines.push('| Category | Score | Status | Confirmed | Open Unclear | Open Missing |');
    lines.push('| :--- | :---: | :--- | :---: | :---: | :---: |');
    readinessScore.categories.forEach((c) => {
      lines.push(`| ${c.label} | ${c.score}% | ${c.status} | ${c.confirmed} | ${c.unclear} | ${c.missing} |`);
    });
    lines.push('');
  }

  // Key Brief Details
  lines.push('## Brief Summary');
  lines.push(`- **Timeline:** ${brief.timeline || 'To be confirmed'}`);
  lines.push(`- **Budget / Payment:** ${brief.budgetPayment || 'To be confirmed'}`);
  lines.push(`- **Design Requirements:** ${brief.design || 'To be confirmed'}`);
  lines.push('');

  const addListSection = (heading, items) => {
    lines.push(`## ${heading}`);
    if (Array.isArray(items) && items.length > 0) {
      items.forEach((item) => lines.push(`- ${item}`));
    } else {
      lines.push('_To be confirmed_');
    }
    lines.push('');
  };

  addListSection('Scope', brief.scope);
  addListSection('Confirmed Features', brief.features);
  addListSection('Deliverables', brief.deliverables);
  addListSection('Technical Requirements', brief.technicalRequirements);
  addListSection('Client Responsibilities', brief.clientResponsibilities);

  if (brief.additionalNotes) {
    lines.push('## Additional Notes');
    lines.push(brief.additionalNotes);
    lines.push('');
  }

  // Confirmed Requirements with Quoted Evidence
  lines.push('## Confirmed Requirements (Evidence-Grounded)');
  if (analysis?.confirmed?.length > 0) {
    analysis.confirmed.forEach((c, i) => {
      const source = c.sourceLabel ? ` — _Source: ${c.sourceLabel}_` : '';
      lines.push(`${i + 1}. **${c.requirement}**`);
      lines.push(`   - Evidence: "${c.evidence}"${source}`);
    });
  } else {
    lines.push('_No confirmed requirements recorded yet._');
  }
  lines.push('');

  // Open Unclear Requirements
  const openUnclear = (analysis?.unclear || []).filter((u) => !u.resolved);
  if (openUnclear.length > 0) {
    lines.push('## Unresolved / Unclear Requirements');
    openUnclear.forEach((u) => {
      lines.push(`- **"${u.term}"** — ${u.reason}`);
      if (u.clarification) lines.push(`  - Suggested clarification: ${u.clarification}`);
    });
    lines.push('');
  }

  // Assumptions Requiring Clarification
  const openAssumptions = (analysis?.assumptions || []).filter((a) => a.status !== 'confirmed' && a.status !== 'rejected');
  if (openAssumptions.length > 0) {
    lines.push('## Assumptions Requiring Clarification');
    openAssumptions.forEach((a) => {
      lines.push(`- **${a.assumption}** — ${a.reason}`);
    });
    lines.push('');
  }

  // Missing Information
  const openMissing = (analysis?.missing || []).filter((m) => !m.resolved);
  if (openMissing.length > 0) {
    lines.push('## Missing Information');
    openMissing.forEach((m) => {
      lines.push(`- **[${m.importance}] ${m.requirement}** — ${m.reason}`);
    });
    lines.push('');
  }

  // Clarification Questions
  if (analysis?.questions?.length > 0) {
    lines.push('## Open Clarification Questions');
    analysis.questions.forEach((q, i) => {
      lines.push(`${i + 1}. **[${q.priority}]** ${q.question}`);
      if (q.reason) lines.push(`   - Reason: ${q.reason}`);
    });
    lines.push('');
  }

  lines.push('---');
  lines.push('_Generated with BriefReady — Evidence-Grounded Project Brief Builder_');
  return lines.join('\n');
};

/**
 * Trigger a real downloadable .md file.
 */
export const downloadMarkdownBrief = (payload) => {
  const md = buildMarkdownBrief(payload);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeFileSlug(payload.projectTitle || payload.projectType)}-brief.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

/**
 * Trigger a real downloadable .pdf file using jsPDF (no popup blocker required).
 */
export const downloadPdfBrief = ({ projectTitle, projectType, requestText, analysis, draftBrief, readinessScore, revisionLabel }) => {
  const brief = draftBrief || analysis?.draftBrief || {};
  const title = projectTitle || analysis?.projectOverview?.projectName || `${projectType || 'Project'} Brief`;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed = 24) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const addSectionHeader = (text) => {
    ensureSpace(34);
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 58, 138); // BriefReady navy
    doc.text(text, margin, y);
    y += 5;
    doc.setDrawColor(20, 184, 166); // BriefReady teal
    doc.setLineWidth(1.2);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addWrapped = (text, { size = 9.5, color = [51, 65, 85], style = 'normal', indent = 0, lineGap = 13 } = {}) => {
    doc.setFont('helvetica', style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text || ''), maxWidth - indent);
    lines.forEach((line) => {
      ensureSpace(lineGap + 4);
      doc.text(line, margin + indent, y);
      y += lineGap;
    });
  };

  const addBullets = (items, emptyLabel = 'To be confirmed') => {
    if (!Array.isArray(items) || items.length === 0) {
      addWrapped(emptyLabel, { style: 'italic', color: [100, 116, 139], indent: 8 });
      return;
    }
    items.forEach((item) => {
      addWrapped(`• ${item}`, { indent: 8, lineGap: 12.5 });
      y += 2;
    });
  };

  // Header Banner
  doc.setFillColor(30, 58, 138);
  doc.roundedRect(margin, y, maxWidth, 72, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(title, maxWidth - 130);
  doc.text(titleLines[0] || title, margin + 16, y + 28);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(226, 232, 240);
  doc.text(`Project Type: ${projectType || 'General'}${revisionLabel ? `  |  ${revisionLabel}` : ''}`, margin + 16, y + 48);
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, margin + 16, y + 61);

  // Score badge inside banner
  doc.setFillColor(20, 184, 166);
  doc.roundedRect(pageWidth - margin - 96, y + 14, 80, 44, 5, 5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(255, 255, 255);
  doc.text(`${readinessScore?.score ?? 0}/100`, pageWidth - margin - 56, y + 36, { align: 'center' });
  doc.setFontSize(7.5);
  doc.text('READINESS', pageWidth - margin - 56, y + 49, { align: 'center' });

  y += 88;

  // Objective
  addSectionHeader('Project Objective');
  addWrapped(brief.objective || requestText || 'To be confirmed');

  // Key Brief Details
  addSectionHeader('Key Project Details');
  addWrapped(`Timeline: ${brief.timeline || 'To be confirmed'}`, { style: 'bold' });
  addWrapped(`Budget / Payment: ${brief.budgetPayment || 'To be confirmed'}`, { style: 'bold' });
  addWrapped(`Design Requirements: ${brief.design || 'To be confirmed'}`, { style: 'bold' });

  // Category Breakdown
  if (Array.isArray(readinessScore?.categories) && readinessScore.categories.length > 0) {
    addSectionHeader('Readiness Breakdown by Category');
    readinessScore.categories.forEach((c) => {
      addWrapped(
        `${c.label}: ${c.score}% (${c.status}) — Confirmed: ${c.confirmed}, Unclear: ${c.unclear}, Missing: ${c.missing}`,
        { size: 9, indent: 6 }
      );
      y += 2;
    });
  }

  // Scope, Features, Deliverables, Responsibilities, Tech
  addSectionHeader('Project Features');
  addBullets(brief.features);

  addSectionHeader('Scope');
  addBullets(brief.scope);

  addSectionHeader('Deliverables');
  addBullets(brief.deliverables);

  addSectionHeader('Technical Requirements');
  addBullets(brief.technicalRequirements);

  addSectionHeader('Client Responsibilities');
  addBullets(brief.clientResponsibilities);

  if (brief.additionalNotes) {
    addSectionHeader('Additional Notes');
    addWrapped(brief.additionalNotes);
  }

  // Confirmed Requirements with Evidence
  addSectionHeader(`Confirmed Requirements (${analysis?.confirmed?.length || 0})`);
  if (analysis?.confirmed?.length > 0) {
    analysis.confirmed.forEach((c, i) => {
      addWrapped(`${i + 1}. ${c.requirement}`, { style: 'bold', indent: 4 });
      addWrapped(`Evidence: "${c.evidence}"${c.sourceLabel ? ` (${c.sourceLabel})` : ''}`, {
        size: 8.5,
        color: [71, 85, 105],
        style: 'italic',
        indent: 14,
      });
      y += 3;
    });
  } else {
    addWrapped('No confirmed requirements recorded yet.', { style: 'italic', color: [100, 116, 139] });
  }

  // Unresolved Unclear Items
  const openUnclear = (analysis?.unclear || []).filter((u) => !u.resolved);
  if (openUnclear.length > 0) {
    addSectionHeader(`Unresolved / Unclear Requirements (${openUnclear.length})`);
    openUnclear.forEach((u) => {
      addWrapped(`• "${u.term}" — ${u.reason}`, { indent: 6 });
      if (u.clarification) {
        addWrapped(`Suggested clarification: ${u.clarification}`, {
          size: 8.5,
          color: [71, 85, 105],
          indent: 16,
        });
      }
      y += 2;
    });
  }

  // Assumptions
  const openAssumptions = (analysis?.assumptions || []).filter((a) => a.status !== 'confirmed' && a.status !== 'rejected');
  if (openAssumptions.length > 0) {
    addSectionHeader(`Assumptions Requiring Clarification (${openAssumptions.length})`);
    openAssumptions.forEach((a) => {
      addWrapped(`• ${a.assumption} — ${a.reason}`, { indent: 6 });
      y += 2;
    });
  }

  // Missing Information
  const openMissing = (analysis?.missing || []).filter((m) => !m.resolved);
  if (openMissing.length > 0) {
    addSectionHeader(`Missing Information (${openMissing.length})`);
    openMissing.forEach((m) => {
      addWrapped(`• [${m.importance}] ${m.requirement} — ${m.reason}`, { indent: 6 });
      y += 2;
    });
  }

  // Open Clarification Questions
  if (analysis?.questions?.length > 0) {
    addSectionHeader(`Open Clarification Questions (${analysis.questions.length})`);
    analysis.questions.forEach((q, i) => {
      addWrapped(`${i + 1}. [${q.priority}] ${q.question}`, { style: 'bold', indent: 4 });
      if (q.reason) {
        addWrapped(`Reason: ${q.reason}`, { size: 8.5, color: [71, 85, 105], indent: 14 });
      }
      y += 3;
    });
  }

  // Footer on every page
  const pageCount = doc.internal.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Generated by BriefReady — Evidence-Grounded Project Brief', margin, pageHeight - 20);
    doc.text(`Page ${p} of ${pageCount}`, pageWidth - margin, pageHeight - 20, { align: 'right' });
  }

  doc.save(`${safeFileSlug(title)}-brief.pdf`);
};
