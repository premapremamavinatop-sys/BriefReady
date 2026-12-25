import { XCircle, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

const MissingSection = ({ missing = [], onResolveMissing }) => {
  const [activeIndex, setActiveIndex] = useState(null);
  const [answerText, setAnswerText] = useState('');

  if (!missing || missing.length === 0) {
    return null;
  }

  const openCount = missing.filter((m) => !m.resolved).length;

  const handleSave = (item, index) => {
    const cleaned = answerText.trim();
    if (!cleaned) return;
    onResolveMissing?.(item, index, cleaned);
    setActiveIndex(null);
    setAnswerText('');
  };

  return (
    <section className="pt-6" aria-labelledby="missing-title">
      <h2 id="missing-title" className="flex items-center gap-2 text-xl font-semibold text-red-600 mb-4">
        <XCircle className="w-5 h-5 text-red-500 shrink-0" />
        <span>Missing Information</span>
        <span className="text-sm font-normal text-gray-400">
          ({openCount} open{missing.length > openCount ? ` / ${missing.length} total` : ''})
        </span>
      </h2>

      <div className="space-y-3">
        {missing.map((item, index) => (
          <div
            key={item.id || index}
            className={`border rounded-lg p-5 transition-colors ${
              item.resolved
                ? 'border-green-200 bg-green-50/40'
                : 'border-red-200 bg-red-50/30 hover:border-red-300'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
              <span className={`font-medium ${item.resolved ? 'text-green-700' : 'text-red-700'}`}>
                {item.requirement}
              </span>
              <div className="flex items-center gap-2">
                {item.category && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 font-medium">
                    {item.category}
                  </span>
                )}
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    item.resolved
                      ? 'bg-green-100 text-green-700'
                      : item.importance === 'High'
                        ? 'bg-red-100 text-red-600'
                        : 'bg-orange-100 text-orange-600'
                  }`}
                >
                  {item.resolved ? 'Provided' : item.importance}
                </span>
              </div>
            </div>

            <p className="text-xs text-gray-600 mb-1">
              <strong>Why it matters:</strong> {item.reason}
            </p>
            {!item.resolved && item.importance === 'High' && (
              <p className="text-xs text-red-500">
                High priority — impacts project scope, cost, or schedule
              </p>
            )}

            {item.resolved && item.resolvedAnswer && (
              <p className="mt-2 text-xs text-green-800 bg-green-100/70 rounded px-3 py-1.5 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  <strong>Answer:</strong> {item.resolvedAnswer}
                </span>
              </p>
            )}

            {!item.resolved && onResolveMissing && (
              <div className="mt-3">
                {activeIndex === index ? (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      placeholder="Enter client's answer..."
                      className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-md bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleSave(item, index)}
                      className="px-3 py-1.5 text-xs font-medium bg-teal-600 text-white rounded-md hover:bg-teal-700"
                    >
                      Save &amp; Update Score
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveIndex(null);
                        setAnswerText('');
                      }}
                      className="px-3 py-1.5 text-xs font-medium bg-gray-200 text-gray-700 rounded-md"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveIndex(index);
                      setAnswerText('');
                    }}
                    className="text-xs font-medium text-teal-700 hover:text-navy underline"
                  >
                    Provide Answer
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export default MissingSection;
