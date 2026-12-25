import { CircleHelp, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

const UnclearSection = ({ unclear = [], onClarifyItem }) => {
  const [activeIndex, setActiveIndex] = useState(null);
  const [answerText, setAnswerText] = useState('');

  if (!unclear || unclear.length === 0) {
    return null;
  }

  const openCount = unclear.filter((u) => !u.resolved).length;

  const handleSaveClarification = (item, index) => {
    const cleaned = answerText.trim();
    if (!cleaned) return;
    onClarifyItem?.(item, index, cleaned);
    setActiveIndex(null);
    setAnswerText('');
  };

  return (
    <section className="pt-6" aria-labelledby="unclear-title">
      <h2 id="unclear-title" className="flex items-center gap-2 text-xl font-semibold text-orange-600 mb-4">
        <CircleHelp className="w-5 h-5 text-orange-500 shrink-0" />
        <span>Unclear Requirements</span>
        <span className="text-sm font-normal text-gray-400">
          ({openCount} open{unclear.length > openCount ? ` / ${unclear.length} total` : ''})
        </span>
      </h2>

      <div className="space-y-3">
        {unclear.map((item, index) => (
          <div
            key={item.id || index}
            className={`border rounded-lg p-5 transition-colors ${
              item.resolved
                ? 'border-green-200 bg-green-50/40'
                : 'border-orange-200 bg-orange-50/40 hover:border-orange-300'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
              <span className={`font-semibold ${item.resolved ? 'text-green-700' : 'text-orange-700'}`}>
                &ldquo;{item.term}&rdquo;
              </span>
              <div className="flex items-center gap-2">
                {item.category && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 font-medium">
                    {item.category}
                  </span>
                )}
                <span
                  className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                    item.resolved
                      ? 'bg-green-100 text-green-700'
                      : 'bg-white border border-orange-200 text-orange-600'
                  }`}
                >
                  {item.resolved ? 'Clarified' : 'Needs clarification'}
                </span>
              </div>
            </div>

            <p className="text-xs text-gray-600 mb-1.5">
              <strong>Why unclear:</strong> {item.reason}
            </p>
            <p className="text-sm text-gray-700">
              <strong>Suggested clarification:</strong> {item.clarification}
            </p>

            {item.resolved && item.resolvedAnswer && (
              <p className="mt-2 text-xs text-green-800 bg-green-100/70 rounded px-3 py-1.5 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  <strong>Clarified answer:</strong> {item.resolvedAnswer}
                </span>
              </p>
            )}

            {!item.resolved && onClarifyItem && (
              <div className="mt-3">
                {activeIndex === index ? (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      placeholder={`Define "${item.term}" concretely...`}
                      className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-md bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveClarification(item, index)}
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
                    Mark as Clarified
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

export default UnclearSection;
