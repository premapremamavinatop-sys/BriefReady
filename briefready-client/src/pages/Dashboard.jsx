import Navbar from '../components/Navbar';
import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { analysisService } from '../services/api';
import ReadinessScore from '../components/ReadinessScore';
import ConfirmedSection from '../components/ConfirmedSection';
import UnclearSection from '../components/UnclearSection';
import MissingSection from '../components/MissingSection';
import QuestionsSection from '../components/QuestionsSection';
import BriefEditor from '../components/BriefEditor';
import Checklist from '../components/Checklist';
import ClientMessage from '../components/ClientMessage';

const EXAMPLE_TEXT =
  'Build a modern e-commerce website for my clothing business. I need it quickly. Include payment options.';

const Dashboard = () => {
  const location = useLocation();
  const [requestText, setRequestText] = useState('');
  const [projectType, setProjectType] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [readinessScore, setReadinessScore] = useState(null);
  const [isDemo, setIsDemo] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [backendStatus, setBackendStatus] = useState('checking');
  const [showExample, setShowExample] = useState(false);

  useEffect(() => {
    let active = true;
    analysisService
      .checkHealth()
      .then(() => {
        if (active) setBackendStatus('connected');
      })
      .catch(() => {
        if (active) setBackendStatus('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (location.state?.useExample) {
      setRequestText(EXAMPLE_TEXT);
      setProjectType('E-commerce');
    }
  }, [location.state]);

  const handleAnalyze = async (text, type) => {
    setIsLoading(true);
    setError('');
    setAnalysis(null);
    setReadinessScore(null);
    setIsDemo(false);
    try {
      const response = await analysisService.analyze(text, type);
      setAnalysis(response.analysis);
      setReadinessScore(response.readinessScore);
      setIsDemo(Boolean(response.isDemo));
      setBackendStatus('connected');
    } catch (err) {
      console.error('Analysis error:', err);
      setError(err.message || 'Failed to analyze requirements. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveBrief = (updatedBrief) => {
    if (analysis && updatedBrief && typeof updatedBrief === 'object') {
      setAnalysis((prev) => (prev ? { ...prev, draftBrief: { ...prev.draftBrief, ...updatedBrief } } : prev));
    }
  };

  const handleResetBrief = () => {
    if (analysis) {
      setAnalysis((prev) => (prev ? { ...prev, draftBrief: { ...prev.draftBrief } } : prev));
    }
  };

  const handleNewAnalysis = () => {
    setAnalysis(null);
    setReadinessScore(null);
    setIsDemo(false);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 pt-24 pb-12">
        {/* Backend connection status */}
        <div className="flex items-center justify-between mb-6">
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
                  ? 'Backend Offline (port 5000)'
                  : 'Checking backend...'}
            </span>
          </div>

          {analysis && (
            <button
              type="button"
              onClick={handleNewAnalysis}
              className="px-4 py-2 text-sm font-medium bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-100 transition-colors"
            >
              New Analysis
            </button>
          )}
        </div>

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

        {/* Analysis Section or Example */}
        {analysis ? (
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-8 space-y-6">
            {isDemo && (
              <div className="px-4 py-2 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs">
                Demo mode: configure an API key in <code>src/server/.env</code> for live AI analysis.
              </div>
            )}

            <ReadinessScore
              score={readinessScore?.score ?? 0}
              analysis={analysis}
              projectType={projectType}
            />

            <ConfirmedSection confirmed={analysis.confirmed} />
            <UnclearSection unclear={analysis.unclear} />
            <MissingSection missing={analysis.missing} />
            <QuestionsSection questions={analysis.questions} />

            <BriefEditor
              draftBrief={analysis.draftBrief || {}}
              onSave={handleSaveBrief}
              onReset={handleResetBrief}
            />

            <Checklist
              missing={analysis.missing || []}
              unclear={analysis.unclear || []}
              onRefresh={handleNewAnalysis}
            />

            <ClientMessage
              questions={analysis.questions || []}
              onRegenerate={() => handleAnalyze(requestText, projectType)}
              onEdit={() => {}}
            />
          </div>
        ) : (
          // Welcome section when no analysis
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
            <div className="bg-white rounded-2xl p-8 max-w-md w-full transform scale-100 opacity-100 transition-all">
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
                {/* Project category */}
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

                {/* Text input */}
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

                {/* Action buttons */}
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