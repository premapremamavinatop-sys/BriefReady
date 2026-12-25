import { MessageCircle, Copy, RefreshCw, Check } from 'lucide-react';
import { useState } from 'react';

const QuestionsSection = ({ questions = [], onRegenerate, isRegenerating = false }) => {
  const [copiedKey, setCopiedKey] = useState(null);
  const [error, setError] = useState('');

  if (!questions || questions.length === 0) {
    return (
      <section className="pt-6" aria-labelledby="questions-title">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 id="questions-title" className="flex items-center gap-2 text-xl font-semibold text-navy">
            <MessageCircle className="w-5 h-5 text-navy shrink-0" />
            <span>Clarification Questions</span>
            <span className="text-sm font-normal text-gray-400">(0)</span>
          </h2>
          {onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              disabled={isRegenerating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />
              {isRegenerating ? 'Generating...' : 'Generate Questions'}
            </button>
          )}
        </div>
        <p className="text-sm text-gray-500 italic">No open clarification questions remaining.</p>
      </section>
    );
  }

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setError('');
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Fallback copy method for restricted contexts
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 1800);
      } catch {
        setError('Clipboard copy was blocked by the browser.');
      }
      document.body.removeChild(ta);
    }
  };

  const handleCopyAll = () => {
    const formatted = questions
      .map((item, i) => `${i + 1}. [${item.priority}] ${item.question}`)
      .join('\n');
    copyText(formatted, 'all');
  };

  return (
    <section className="pt-6" aria-labelledby="questions-title">
      <h2 id="questions-title" className="flex items-center gap-2 text-xl font-semibold text-navy mb-4">
        <MessageCircle className="w-5 h-5 text-navy shrink-0" />
        <span>Clarification Questions</span>
        <span className="text-sm font-normal text-gray-400">({questions.length})</span>
      </h2>

      <div className="space-y-3">
        {questions.map((item, index) => {
          const priorityClass =
            item.priority === 'P1'
              ? 'bg-red-100 text-red-600'
              : item.priority === 'P2'
                ? 'bg-orange-100 text-orange-600'
                : 'bg-green-100 text-green-600';
          const priorityLabel =
            item.priority === 'P1'
              ? 'Critical (P1)'
              : item.priority === 'P2'
                ? 'Important (P2)'
                : 'Optional (P3)';
          const key = `q-${index}`;

          return (
            <div key={item.id || index} className="border border-gray-200 rounded-lg p-5 hover:border-gray-300 transition-colors">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-navy">{item.question}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${priorityClass}`}>
                    {priorityLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(item.question, key)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs border border-gray-200 rounded hover:bg-gray-100 text-gray-600"
                    title="Copy question"
                  >
                    {copiedKey === key ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === key ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
              <p className="text-xs text-gray-500">
                <strong>Reason:</strong> {item.reason}
              </p>
            </div>
          );
        })}
      </div>

      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}

      {/* Action buttons */}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleCopyAll}
          className="flex-1 inline-flex items-center justify-center gap-2 bg-navy text-white rounded-md py-2 px-3 text-sm font-medium hover:bg-teal-600 transition-colors"
        >
          {copiedKey === 'all' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copiedKey === 'all' ? 'Copied All Questions!' : 'Copy All'}
        </button>
        <button
          type="button"
          onClick={onRegenerate}
          disabled={!onRegenerate || isRegenerating}
          className="flex-1 inline-flex items-center justify-center gap-2 bg-gray-200 text-gray-700 rounded-md py-2 px-3 text-sm font-medium hover:bg-gray-300 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isRegenerating ? 'animate-spin' : ''}`} />
          {isRegenerating ? 'Regenerating...' : 'Regenerate'}
        </button>
      </div>
    </section>
  );
};

export default QuestionsSection;
