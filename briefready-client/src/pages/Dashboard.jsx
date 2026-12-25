import Navbar from '../components/Navbar';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Sparkles, ShieldCheck } from 'lucide-react';
import { analysisService } from '../services/api';
import { calculateDynamicScore } from '../utils/scoring';
import ReadinessScore from '../components/ReadinessScore';
import ConfirmedSection from '../components/ConfirmedSection';
import UnclearSection from '../components/UnclearSection';
import MissingSection from '../components/MissingSection';
import AssumptionsSection from '../components/AssumptionsSection';
import QuestionsSection from '../components/QuestionsSection';
import BriefEditor from '../components/BriefEditor';
import Checklist from '../components/Checklist';
import ClientMessage from '../components/ClientMessage';
import ClarificationLoop from '../components/ClarificationLoop';
import ExportBar from '../components/ExportBar';
import VersionHistoryPanel, { ProjectHistoryBar } from '../components/VersionHistoryPanel';

const EXAMPLE_TEXT =
  'Build a modern e-commerce website for my clothing business. I need it quickly. Include payment options.';

const deepClone = (obj) => (obj ? JSON.parse(JSON.stringify(obj)) : obj);

const Dashboard = () => {
  const location = useLocation();
  const [requestText, setRequestText] = useState('');
  const [projectType, setProjectType] = useState('');
  const [activeProject, setActiveProject] = useState(null);
  const [savedProjects, setSavedProjects] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const [analysis, setAnalysis] = useState(null);
  const [originalAnalysis, setOriginalAnalysis] = useState(null);
  const [draftBrief, setDraftBrief] = useState(null);
  const [checklistState, setChecklistState] = useState([]);
  const [isDemo, setIsDemo] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isSavingRevision, setIsSavingRevision] = useState(false);
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [isRegeneratingQuestions, setIsRegeneratingQuestions] = useState(false);
  const [isRestoringRevision, setIsRestoringRevision] = useState(false);
  const [lastTurnDiff, setLastTurnDiff] = useState(null);

  const [error, setError] = useState('');
  const [backendStatus, setBackendStatus] = useState('checking');
  const [showExample, setShowExample] = useState(false);

  const refreshHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    try {
      const res = await analysisService.listProjects();
      if (res?.projects) setSavedProjects(res.projects);
    } catch {
      // History list is optional if backend is momentarily offline
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    analysisService
      .checkHealth()
      .then(() => {
        if (active) {
          setBackendStatus('connected');
          refreshHistory();
        }
      })
      .catch(() => {
        if (active) setBackendStatus('offline');
      });
    return () => {
      active = false;
    };
  }, [refreshHistory]);

  useEffect(() => {
    if (location.state?.useExample) {
      setRequestText(EXAMPLE_TEXT);
      setProjectType('E-commerce');
    }
  }, [location.state]);

  // Live dynamic Readiness Score recalculated immediately on ANY state change
  const liveScore = useMemo(() => {
    if (!analysis) return null;
    return calculateDynamicScore(analysis, draftBrief || analysis.draftBrief, checklistState);
  }, [analysis, draftBrief, checklistState]);

  const hydrateFromProject = useCallback((project) => {
    if (!project) return;
    setActiveProject(project);
    setRequestText(project.originalRequest || '');
    setProjectType(project.projectType || '');
    setAnalysis(deepClone(project.analysis));
    setOriginalAnalysis(deepClone(project.originalAnalysis || project.analysis));
    setDraftBrief(deepClone(project.analysis?.draftBrief || {}));
    setChecklistState(project.checklistState || []);
    setIsDemo(Boolean(project.isDemo));
    setLastTurnDiff(null);
    setError('');
  }, []);

  const persistState = useCallback(
    async (nextAnalysis, nextDraftBrief, nextChecklist, scoreReason = 'Updated project state') => {
      if (!activeProject?.id) return;
      try {
        const res = await analysisService.updateProject(activeProject.id, {
          analysis: { ...nextAnalysis, draftBrief: nextDraftBrief },
          draftBrief: nextDraftBrief,
          checklistState: nextChecklist,
          scoreReason,
        });
        if (res?.project) {
          setActiveProject(res.project);
          refreshHistory();
        }
      } catch (err) {
        console.warn('Background save warning:', err.message);
      }
    },
    [activeProject?.id, refreshHistory]
  );

  const handleAnalyze = async (text, type) => {
    setIsLoading(true);
    setError('');
    setAnalysis(null);
    setOriginalAnalysis(null);
    setDraftBrief(null);
    setActiveProject(null);
    setChecklistState([]);
    setLastTurnDiff(null);
    setIsDemo(false);

    try {
      const response = await analysisService.analyze(text, type);
      if (response.project) {
        hydrateFromProject(response.project);
      } else {
        setAnalysis(response.analysis);
        setOriginalAnalysis(deepClone(response.originalAnalysis || response.analysis));
        setDraftBrief(deepClone(response.analysis?.draftBrief || {}));
        setIsDemo(Boolean(response.isDemo));
      }
      setBackendStatus('connected');
      refreshHistory();
    } catch (err) {
      console.error('Analysis error:', err);
      setError(err.message || 'Failed to analyze requirements. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadProject = async (id) => {
    setIsLoading(true);
    setError('');
    try {
      const res = await analysisService.getProject(id);
      if (res?.project) hydrateFromProject(res.project);
    } catch (err) {
      setError(err.message || 'Failed to load saved project.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteProject = async (id) => {
    try {
      await analysisService.deleteProject(id);
      setSavedProjects((prev) => prev.filter((p) => p.id !== id));
      if (activeProject?.id === id) {
        handleNewAnalysis();
      }
    } catch (err) {
      setError(err.message || 'Failed to delete project.');
    }
  };

  // Feature 1: Live Draft Brief editing & save as versioned revision
  const handleBriefChange = (updatedBrief) => {
    setDraftBrief(updatedBrief);
    setAnalysis((prev) => (prev ? { ...prev, draftBrief: updatedBrief } : prev));
  };

  const handleSaveBrief = async (updatedBrief, label) => {
    setIsSavingRevision(true);
    const nextAnalysis = { ...analysis, draftBrief: updatedBrief };
    setDraftBrief(updatedBrief);
    setAnalysis(nextAnalysis);

    try {
      if (activeProject?.id) {
        const res = await analysisService.saveRevision(activeProject.id, {
          draftBrief: updatedBrief,
          label,
          reason: 'manual_save',
          analysis: nextAnalysis,
          checklistState,
        });
        if (res?.project) {
          setActiveProject(res.project);
          refreshHistory();
        }
      }
    } finally {
      setIsSavingRevision(false);
    }
  };

  // True Reset to Original AI-Generated Brief (never overwrites original!)
  const handleResetToOriginal = async () => {
    if (!originalAnalysis) return;
    const restoredAnalysis = deepClone(originalAnalysis);
    const restoredBrief = deepClone(originalAnalysis.draftBrief || {});
    setAnalysis(restoredAnalysis);
    setDraftBrief(restoredBrief);
    setChecklistState([]);
    setLastTurnDiff(null);

    if (activeProject?.id) {
      try {
        const res = await analysisService.restoreRevision(activeProject.id, 1);
        if (res?.project) {
          setActiveProject(res.project);
          refreshHistory();
        }
      } catch {
        // Keep local restored state even if backend restore fails
      }
    }
  };

  const handleRestoreRevision = async (version) => {
    if (!activeProject?.id) return;
    setIsRestoringRevision(true);
    setError('');
    try {
      const res = await analysisService.restoreRevision(activeProject.id, version);
      if (res?.project) {
        hydrateFromProject(res.project);
        refreshHistory();
      }
    } catch (err) {
      setError(err.message || `Failed to restore revision v${version}.`);
    } finally {
      setIsRestoringRevision(false);
    }
  };

  // Feature 1: Checklist toggle -> live score + persist
  const handleChecklistToggle = (id) => {
    const nextSet = new Set(checklistState);
    if (nextSet.has(id)) nextSet.delete(id);
    else nextSet.add(id);
    const nextChecklist = [...nextSet];
    setChecklistState(nextChecklist);
    persistState(analysis, draftBrief || analysis.draftBrief, nextChecklist, 'Checklist updated');
  };

  const handleResetChecklist = () => {
    setChecklistState([]);
    persistState(analysis, draftBrief || analysis.draftBrief, [], 'Checklist reset');
  };

  // Feature 1: Confirmed add/remove -> live score + persist
  const handleAddConfirmed = (item) => {
    const nextConfirmed = [...(analysis.confirmed || []), item];
    const nextBrief = {
      ...(draftBrief || analysis.draftBrief),
      features: [...new Set([...(draftBrief?.features || []), item.requirement])],
    };
    const nextAnalysis = { ...analysis, confirmed: nextConfirmed, draftBrief: nextBrief };
    setAnalysis(nextAnalysis);
    setDraftBrief(nextBrief);
    persistState(nextAnalysis, nextBrief, checklistState, 'Added confirmed requirement');
  };

  const handleRemoveConfirmed = (index) => {
    const nextConfirmed = (analysis.confirmed || []).filter((_, i) => i !== index);
    const nextAnalysis = { ...analysis, confirmed: nextConfirmed };
    setAnalysis(nextAnalysis);
    persistState(nextAnalysis, draftBrief || analysis.draftBrief, checklistState, 'Removed confirmed requirement');
  };

  // Feature 1: Clarify unclear item inline -> promotes into confirmed + marks resolved
  const handleClarifyUnclear = (item, index, answer) => {
    const nextUnclear = (analysis.unclear || []).map((u, i) =>
      i === index ? { ...u, resolved: true, resolvedAnswer: answer } : u
    );
    const newConfirmed = {
      id: `conf-clar-${Date.now()}`,
      requirement: `${item.term}: ${answer}`,
      evidence: answer,
      sourceLabel: 'Client clarification',
      category: item.category,
      isValid: true,
    };
    const nextConfirmed = [...(analysis.confirmed || []), newConfirmed];
    const nextBrief = { ...(draftBrief || analysis.draftBrief) };
    if (item.category === 'Timeline') nextBrief.timeline = answer;
    else if (item.category === 'Design') nextBrief.design = answer;
    else if (item.category === 'Payment') nextBrief.budgetPayment = answer;

    const nextAnalysis = { ...analysis, unclear: nextUnclear, confirmed: nextConfirmed, draftBrief: nextBrief };
    setAnalysis(nextAnalysis);
    setDraftBrief(nextBrief);
    persistState(nextAnalysis, nextBrief, checklistState, `Clarified "${item.term}"`);
  };

  // Feature 1: Resolve missing item inline -> promotes into confirmed + updates brief
  const handleResolveMissing = (item, index, answer) => {
    const nextMissing = (analysis.missing || []).map((m, i) =>
      i === index ? { ...m, resolved: true, resolvedAnswer: answer } : m
    );
    const newConfirmed = {
      id: `conf-miss-${Date.now()}`,
      requirement: `${item.requirement}: ${answer}`,
      evidence: answer,
      sourceLabel: 'Client clarification',
      category: item.category,
      isValid: true,
    };
    const nextConfirmed = [...(analysis.confirmed || []), newConfirmed];
    const nextBrief = { ...(draftBrief || analysis.draftBrief) };
    if (item.category === 'Timeline') nextBrief.timeline = answer;
    else if (item.category === 'Payment') nextBrief.budgetPayment = answer;
    else if (item.category === 'Design') nextBrief.design = answer;
    else if (item.category === 'Deliverables') {
      nextBrief.deliverables = [...new Set([...(nextBrief.deliverables || []), answer])];
    } else if (item.category === 'Responsibilities') {
      nextBrief.clientResponsibilities = [...new Set([...(nextBrief.clientResponsibilities || []), answer])];
    }

    const nextAnalysis = { ...analysis, missing: nextMissing, confirmed: nextConfirmed, draftBrief: nextBrief };
    setAnalysis(nextAnalysis);
    setDraftBrief(nextBrief);
    persistState(nextAnalysis, nextBrief, checklistState, `Resolved "${item.requirement}"`);
  };

  // Feature 1: Assumptions Confirm / Reject
  const handleConfirmAssumption = (item, index) => {
    const nextAssumptions = (analysis.assumptions || []).map((a, i) =>
      i === index ? { ...a, status: 'confirmed' } : a
    );
    const nextConfirmed = [
      ...(analysis.confirmed || []),
      {
        id: `conf-assump-${Date.now()}`,
        requirement: item.assumption,
        evidence: 'Confirmed by client',
        sourceLabel: 'Confirmed assumption',
        category: item.category,
        isValid: true,
      },
    ];
    const nextAnalysis = { ...analysis, assumptions: nextAssumptions, confirmed: nextConfirmed };
    setAnalysis(nextAnalysis);
    persistState(nextAnalysis, draftBrief || analysis.draftBrief, checklistState, 'Confirmed assumption');
  };

  const handleRejectAssumption = (item, index) => {
    const nextAssumptions = (analysis.assumptions || []).map((a, i) =>
      i === index ? { ...a, status: 'rejected' } : a
    );
    const nextAnalysis = { ...analysis, assumptions: nextAssumptions };
    setAnalysis(nextAnalysis);
    persistState(nextAnalysis, draftBrief || analysis.draftBrief, checklistState, 'Dismissed assumption');
  };

  // Feature 2: Regenerate non-duplicate questions
  const handleRegenerateQuestions = async () => {
    if (!activeProject?.id) return;
    setIsRegeneratingQuestions(true);
    setError('');
    try {
      const res = await analysisService.regenerateQuestions(
        activeProject.id,
        (analysis?.questions || []).map((q) => q.question)
      );
      if (res?.questions) {
        const nextAnalysis = { ...analysis, questions: res.questions };
        setAnalysis(nextAnalysis);
        if (res.project) setActiveProject(res.project);
      }
    } catch (err) {
      setError(err.message || 'Failed to regenerate clarification questions.');
    } finally {
      setIsRegeneratingQuestions(false);
    }
  };

  // Feature 2: Generate clarification message (tone + format)
  const handleGenerateMessage = async ({ tone, format, questions }) => {
    if (!activeProject?.id) return null;
    const res = await analysisService.generateMessage(activeProject.id, { tone, format, questions });
    if (res?.messages) {
      setActiveProject((prev) => (prev ? { ...prev, messages: res.messages } : prev));
    }
    return res?.message || null;
  };

  const handleSaveMessage = (msg) => {
    if (!activeProject?.id) return;
    const nextMessages = [
      { ...msg, id: `msg-${Date.now()}`, createdAt: new Date().toISOString() },
      ...(activeProject.messages || []),
    ].slice(0, 20);
    setActiveProject((prev) => (prev ? { ...prev, messages: nextMessages } : prev));
    analysisService.updateProject(activeProject.id, { messages: nextMessages }).catch(() => {});
  };

  // Feature 3: Multi-turn client reply
  const handleSubmitClientReply = async (replyText) => {
    if (!activeProject?.id) {
      throw new Error('Please run an initial analysis first.');
    }
    setIsSubmittingReply(true);
    setError('');
    try {
      const res = await analysisService.submitReply(activeProject.id, replyText);
      if (res?.project) {
        hydrateFromProject(res.project);
        setLastTurnDiff(res.turnDiff || null);
        refreshHistory();
      }
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleNewAnalysis = () => {
    setAnalysis(null);
    setOriginalAnalysis(null);
    setDraftBrief(null);
    setActiveProject(null);
    setChecklistState([]);
    setLastTurnDiff(null);
    setIsDemo(false);
    setError('');
  };

  const latestRevisionLabel = activeProject?.revisions?.length
    ? `v${activeProject.revisions[activeProject.revisions.length - 1].version} — ${
        activeProject.revisions[activeProject.revisions.length - 1].label
      }`
    : 'v1 — Original AI-Generated Brief';

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 pt-24 pb-12">
        {/* Top bar: backend connection status + actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full bg-white border border-gray-200">
            <span
              className={`w-2 h-2 rounded-full ${
                backendStatus === 'connected'
                  ? 'bg-green-500'
                  : backendStatus === 'offline'
                    ? 'bg-red-500'
                    : 'bg-yellow-400'
              }`}
            />
            <span className="text-gray-600">
              {backendStatus === 'connected'
                ? 'Backend Connected'
                : backendStatus === 'offline'
                  ? 'Backend Offline'
                  : 'Checking backend...'}
            </span>
          </div>

          {analysis && (
            <div className="flex flex-wrap items-center gap-2">
              <ExportBar
                projectTitle={activeProject?.title || analysis?.projectOverview?.projectName}
                projectType={projectType}
                requestText={requestText}
                analysis={analysis}
                draftBrief={draftBrief || analysis.draftBrief}
                readinessScore={liveScore}
                revisionLabel={latestRevisionLabel}
              />
              <button
                type="button"
                onClick={handleNewAnalysis}
                className="px-4 py-2 text-xs font-medium bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-100 transition-colors"
              >
                New Analysis
              </button>
            </div>
          )}
        </div>

        {/* Saved Project History */}
        <ProjectHistoryBar
          projects={savedProjects}
          activeProjectId={activeProject?.id}
          onLoadProject={handleLoadProject}
          onDeleteProject={handleDeleteProject}
          isLoading={isLoadingHistory}
        />

        {/* Error banner */}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-start justify-between gap-4">
            <p className="text-sm">{error}</p>
            <button
              type="button"
              onClick={() => setError('')}
              className="text-xs font-medium underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Analysis Output */}
        {analysis ? (
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-8 space-y-6">
            {isDemo && (
              <div className="px-4 py-2 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs">
                Demo mode: configure an API key in <code>src/server/.env</code> for live AI analysis.
              </div>
            )}

            {/* Evidence Grounding verification badge */}
            {analysis.groundingReport && (
              <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-50/70 border border-teal-200 text-xs text-teal-800">
                <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
                <span>
                  <strong>Evidence Grounding Verified:</strong>{' '}
                  {analysis.groundingReport.confirmedGrounded} confirmed requirement(s) matched verbatim
                  {analysis.groundingReport.confirmedDowngraded > 0
                    ? ` (${analysis.groundingReport.confirmedDowngraded} ungrounded claim(s) moved to Assumptions)`
                    : ''}
                  {analysis.groundingReport.unclearDropped > 0
                    ? ` • ${analysis.groundingReport.unclearDropped} ungrounded vague term(s) filtered out`
                    : ''}
                </span>
              </div>
            )}

            <ReadinessScore
              score={liveScore?.score ?? 0}
              readinessScore={liveScore}
              analysis={analysis}
              projectType={projectType}
            />

            <ConfirmedSection
              confirmed={analysis.confirmed || []}
              onAddConfirmed={handleAddConfirmed}
              onRemoveConfirmed={handleRemoveConfirmed}
            />

            <UnclearSection
              unclear={analysis.unclear || []}
              onClarifyItem={handleClarifyUnclear}
            />

            <MissingSection
              missing={analysis.missing || []}
              onResolveMissing={handleResolveMissing}
            />

            <AssumptionsSection
              assumptions={analysis.assumptions || []}
              onConfirmAssumption={handleConfirmAssumption}
              onRejectAssumption={handleRejectAssumption}
            />

            <QuestionsSection
              questions={analysis.questions || []}
              onRegenerate={handleRegenerateQuestions}
              isRegenerating={isRegeneratingQuestions}
            />

            <ClientMessage
              projectTitle={activeProject?.title || analysis?.projectOverview?.projectName}
              projectType={projectType}
              questions={analysis.questions || []}
              onGenerateMessage={handleGenerateMessage}
              onSaveMessage={handleSaveMessage}
            />

            <ClarificationLoop
              turns={activeProject?.turns || [{ turn: 0, label: 'Original request', text: requestText }]}
              isSubmitting={isSubmittingReply}
              lastDiff={lastTurnDiff}
              onSubmitReply={handleSubmitClientReply}
              disabled={!activeProject?.id}
            />

            <BriefEditor
              draftBrief={draftBrief || analysis.draftBrief || {}}
              originalDraftBrief={originalAnalysis?.draftBrief || analysis.draftBrief || {}}
              onChange={handleBriefChange}
              onSave={handleSaveBrief}
              onResetToOriginal={handleResetToOriginal}
              isSaving={isSavingRevision}
            />

            <Checklist
              missing={analysis.missing || []}
              unclear={analysis.unclear || []}
              completedIds={checklistState}
              onToggle={handleChecklistToggle}
              onResetChecklist={handleResetChecklist}
            />

            <VersionHistoryPanel
              revisions={activeProject?.revisions || []}
              scoreHistory={activeProject?.scoreHistory || []}
              onRestoreRevision={handleRestoreRevision}
              isRestoring={isRestoringRevision}
            />
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm p-8 text-center mb-8">
            <h2 className="text-2xl font-bold text-navy mb-4">Welcome to BriefReady</h2>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              Paste an informal client request below to generate a structured project brief.
            </p>
            <button
              type="button"
              onClick={() => setShowExample(true)}
              className="inline-flex items-center gap-2 px-8 py-3 bg-navy text-white rounded-full font-medium hover:bg-teal-600 transition-colors"
            >
              <Sparkles className="mr-2" /> Try Example
            </button>
          </div>
        )}

        {/* Example modal */}
        {showExample && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl p-8 max-w-md w-full">
              <h3 className="text-2xl font-bold text-navy mb-4">Example Request</h3>
              <blockquote className="border-l-4 border-navy p-4 mb-6 text-gray-600 font-medium">
                &ldquo;{EXAMPLE_TEXT}&rdquo;
              </blockquote>
              <textarea
                readOnly
                rows={3}
                value={EXAMPLE_TEXT}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm resize-y mb-4"
                placeholder="Paste example request"
              />
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setRequestText(EXAMPLE_TEXT);
                    setProjectType('E-commerce');
                    setShowExample(false);
                    handleAnalyze(EXAMPLE_TEXT, 'E-commerce');
                  }}
                  className="flex-1 bg-navy text-white rounded-md py-2 px-3 text-sm font-medium hover:bg-teal-600 transition-colors"
                >
                  Analyze
                </button>
                <button
                  type="button"
                  onClick={() => setShowExample(false)}
                  className="flex-1 bg-gray-200 text-gray-700 rounded-md py-2 px-3 text-sm font-medium hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Analysis Workspace */}
        {!analysis && !showExample && (
          <div className="bg-white rounded-2xl shadow-sm p-8 mb-8">
            <h2 className="text-2xl font-bold text-navy mb-6">Analysis Workspace</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (requestText.trim() && projectType) {
                  handleAnalyze(requestText.trim(), projectType);
                }
              }}
            >
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Project Category
                  </label>
                  <select
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-navy focus:border-navy"
                    required
                  >
                    <option value="">Select category</option>
                    <option value="Website Development">Website Development</option>
                    <option value="Mobile Application">Mobile Application</option>
                    <option value="E-commerce">E-commerce</option>
                    <option value="Software Development">Software Development</option>
                    <option value="AI/ML Project">AI/ML Project</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Client Request
                  </label>
                  <textarea
                    value={requestText}
                    onChange={(e) => setRequestText(e.target.value)}
                    rows={4}
                    maxLength={2000}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm resize-y"
                    placeholder="Paste the client's informal request here..."
                    required
                  />
                  <div className="mt-2 flex justify-between text-xs text-gray-500">
                    <span>Avoid including passwords, confidential information or sensitive personal data</span>
                    <span>{requestText.length}/2000</span>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex-1 bg-navy text-white font-medium rounded-md py-2.5 px-4 hover:bg-teal-700 transition-colors disabled:opacity-50"
                  >
                    {isLoading ? 'Analyzing...' : 'Analyze Requirements'}
                  </button>
                  <button
                    onClick={() => setShowExample(true)}
                    className="flex-1 bg-gray-200 text-gray-700 font-medium rounded-md py-2.5 px-4 hover:bg-gray-300 transition-colors"
                    type="button"
                  >
                    Example
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
