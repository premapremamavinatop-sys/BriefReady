import { AlertTriangle, Check, X } from 'lucide-react';

const AssumptionsSection = ({ assumptions = [], onConfirmAssumption, onRejectAssumption }) => {
  if (!assumptions || assumptions.length === 0) {
    return null;
  }

  return (
    <section className="pt-6" aria-labelledby="assumptions-title">
      <h2 id="assumptions-title" className="flex items-center gap-2 text-xl font-semibold text-amber-700 mb-4">
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
        <span>Assumptions Requiring Clarification</span>
        <span className="text-sm font-normal text-gray-400">({assumptions.length})</span>
      </h2>

      <div className="space-y-3">
        {assumptions.map((item, index) => {
          const isConfirmed = item.status === 'confirmed';
          const isRejected = item.status === 'rejected';
          return (
            <div
              key={item.id || index}
              className={`border rounded-lg p-5 transition-colors ${
                isConfirmed
                  ? 'border-green-200 bg-green-50/40'
                  : isRejected
                    ? 'border-gray-200 bg-gray-50 opacity-70'
                    : 'border-amber-200 bg-amber-50/40 hover:border-amber-300'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                <span className={`font-medium ${isRejected ? 'line-through text-gray-500' : 'text-amber-800'}`}>
                  {item.assumption}
                </span>
                <div className="flex items-center gap-2">
                  {item.category && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">
                      {item.category}
                    </span>
                  )}
                  <span className="text-xs px-2 py-0.5 rounded-full bg-white border border-amber-200 text-amber-700">
                    {isConfirmed ? 'Confirmed' : isRejected ? 'Dismissed' : 'Unconfirmed'}
                  </span>
                </div>
              </div>

              <p className="text-xs text-gray-600 mb-1">
                <strong>Why flagged:</strong> {item.reason}
              </p>
              {item.clarification && !isConfirmed && !isRejected && (
                <p className="text-xs text-gray-600 mb-3">
                  <strong>Clarification needed:</strong> {item.clarification}
                </p>
              )}

              {(onConfirmAssumption || onRejectAssumption) && !isConfirmed && !isRejected && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {onConfirmAssumption && (
                    <button
                      type="button"
                      onClick={() => onConfirmAssumption(item, index)}
                      className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md bg-green-600 text-white hover:bg-green-700 transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" /> Confirm as Requirement
                    </button>
                  )}
                  {onRejectAssumption && (
                    <button
                      type="button"
                      onClick={() => onRejectAssumption(item, index)}
                      className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" /> Dismiss
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default AssumptionsSection;
