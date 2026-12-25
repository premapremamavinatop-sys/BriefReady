import { CheckCircle, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { inferCategory } from '../utils/scoring';

const ConfirmedSection = ({ confirmed = [], onAddConfirmed, onRemoveConfirmed }) => {
  const [newReq, setNewReq] = useState('');
  const [newEvidence, setNewEvidence] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const handleAdd = (e) => {
    e.preventDefault();
    const req = newReq.trim();
    if (!req) return;
    onAddConfirmed?.({
      id: `conf-manual-${Date.now()}`,
      requirement: req,
      evidence: newEvidence.trim() || 'Added manually after client confirmation',
      sourceLabel: newEvidence.trim() ? 'Client confirmation' : 'Manual entry',
      category: inferCategory(req),
      isValid: true,
    });
    setNewReq('');
    setNewEvidence('');
    setShowAdd(false);
  };

  if ((!confirmed || confirmed.length === 0) && !onAddConfirmed) {
    return null;
  }

  return (
    <section className="pt-6" aria-labelledby="confirmed-title">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 id="confirmed-title" className="flex items-center gap-2 text-xl font-semibold text-navy">
          <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />
          <span>Confirmed Requirements</span>
          <span className="text-sm font-normal text-gray-400">({confirmed.length})</span>
        </h2>

        {onAddConfirmed && (
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md border border-green-300 text-green-700 bg-green-50 hover:bg-green-100 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Requirement
          </button>
        )}
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="mb-4 p-4 rounded-lg border border-green-200 bg-green-50/40 space-y-2.5">
          <input
            type="text"
            value={newReq}
            onChange={(e) => setNewReq(e.target.value)}
            placeholder="Confirmed requirement (e.g., Stripe checkout integration)"
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-white"
            required
          />
          <input
            type="text"
            value={newEvidence}
            onChange={(e) => setNewEvidence(e.target.value)}
            placeholder="Supporting quote / note from client (optional)"
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-white"
          />
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-gray-200 text-gray-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-green-600 text-white hover:bg-green-700"
            >
              Save Confirmed
            </button>
          </div>
        </form>
      )}

      {confirmed.length === 0 ? (
        <p className="text-sm text-gray-400 italic">No confirmed requirements yet.</p>
      ) : (
        <div className="space-y-3">
          {confirmed.map((item, index) => (
            <div
              key={item.id || index}
              className="border border-green-200 bg-green-50/30 rounded-lg p-5 hover:border-green-300 transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                <span className="font-medium text-navy">{item.requirement}</span>
                <div className="flex flex-wrap items-center gap-2">
                  {item.category && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">
                      {item.category}
                    </span>
                  )}
                  {item.sourceLabel && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-green-200 text-gray-600">
                      {item.sourceLabel}
                    </span>
                  )}
                  {onRemoveConfirmed && (
                    <button
                      type="button"
                      onClick={() => onRemoveConfirmed(index)}
                      className="text-gray-400 hover:text-red-600 p-0.5"
                      title="Remove confirmed requirement"
                      aria-label="Remove confirmed requirement"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-gray-600">
                <strong>Evidence:</strong>{' '}
                <span className="font-mono text-green-700">&ldquo;{item.evidence}&rdquo;</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default ConfirmedSection;
