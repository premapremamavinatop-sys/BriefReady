import { MessageSquarePlus, Send, CheckCircle2, ArrowRight } from 'lucide-react';
import { useState } from 'react';

const ClarificationLoop = ({ turns = [], isSubmitting = false, lastDiff = null, onSubmitReply, disabled = false }) => {
  const [replyText, setReplyText] = useState('');
  const [localError, setLocalError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = replyText.trim();
    if (!cleaned) {
      setLocalError('Please paste the client reply first.');
      return;
    }
    setLocalError('');
    try {
      await onSubmitReply(cleaned);
      setReplyText('');
    } catch (err) {
      setLocalError(err.message || 'Failed to process client reply.');
    }
  };

  return (
    <section className="pt-6 border-t border-gray-200" aria-labelledby="clarification-loop-title">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 id="clarification-loop-title" className="flex items-center gap-2 text-xl font-semibold text-navy">
          <MessageSquarePlus className="w-5 h-5 text-teal-500 shrink-0" />
          <span>Multi-Turn Clarification Loop</span>
          <span className="text-sm font-normal text-gray-400">
            ({Math.max(0, turns.length - 1)} {turns.length - 1 === 1 ? 'reply' : 'replies'})
          </span>
        </h2>
        <span className="text-xs px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-700 font-medium">
          Preserves all confirmed requirements
        </span>
      </div>

      {/* Turn History */}
      {turns.length > 0 && (
        <div className="space-y-2.5 mb-5 max-h-64 overflow-y-auto pr-1">
          {turns.map((turn, idx) => (
            <div
              key={idx}
              className={`border rounded-lg p-3.5 text-sm ${
                turn.turn === 0
                  ? 'border-gray-200 bg-gray-50'
                  : 'border-teal-200 bg-teal-50/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-semibold text-navy uppercase tracking-wide">
                  {turn.label || (turn.turn === 0 ? 'Original Request' : `Client Reply #${turn.turn}`)}
                </span>
                {turn.createdAt && (
                  <span className="text-xs text-gray-400">
                    {new Date(turn.createdAt).toLocaleString()}
                  </span>
                )}
              </div>
              <p className="text-gray-700 whitespace-pre-wrap text-xs leading-relaxed">{turn.text}</p>
              {turn.diffSummary && (
                <div className="mt-2 pt-2 border-t border-teal-200/70 flex flex-wrap gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-green-100 text-green-700 font-medium">
                    +{turn.diffSummary.addedConfirmed?.length || 0} confirmed
                  </span>
                  <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-700 font-medium">
                    {turn.diffSummary.resolvedUnclear?.length || 0} unclear resolved
                  </span>
                  <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 font-medium">
                    {turn.diffSummary.resolvedMissing?.length || 0} missing resolved
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Last reply diff highlight */}
      {lastDiff && (
        <div className="mb-4 p-4 rounded-lg bg-green-50 border border-green-200 text-sm">
          <div className="flex items-center gap-2 font-semibold text-green-800 mb-1">
            <CheckCircle2 className="w-4 h-4" />
            Latest Reply Merged
          </div>
          <p className="text-xs text-green-700 mb-2">{lastDiff.summary}</p>
          {lastDiff.addedConfirmed?.length > 0 && (
            <ul className="space-y-1">
              {lastDiff.addedConfirmed.map((item, i) => (
                <li key={i} className="text-xs text-green-800 flex items-start gap-1.5">
                  <ArrowRight className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>
                    <strong>{item.requirement}</strong>{' '}
                    <span className="italic text-green-700">&ldquo;{item.evidence}&rdquo;</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Submit Reply Form */}
      <form onSubmit={handleSubmit} className="border border-gray-200 rounded-lg p-4 bg-white space-y-3">
        <label className="block text-sm font-medium text-navy">
          Paste Client&apos;s Reply to Re-Analyze &amp; Merge
        </label>
        <textarea
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          rows={3}
          maxLength={4000}
          disabled={disabled || isSubmitting}
          placeholder="Example: We want a minimalist white and navy design inspired by Zara. Target launch is within 6 weeks. Budget is $4,000 and we prefer Stripe for payments. We will provide product photos and descriptions."
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm resize-y focus:outline-none focus:ring-2 focus:ring-navy"
        />
        {localError && <p className="text-xs text-red-600">{localError}</p>}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-gray-400">{replyText.length}/4000</span>
          <button
            type="submit"
            disabled={disabled || isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2 bg-navy text-white rounded-md text-sm font-medium hover:bg-teal-600 transition-colors disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {isSubmitting ? 'Analyzing Reply...' : 'Submit Client Reply & Update Brief'}
          </button>
        </div>
      </form>
    </section>
  );
};

export default ClarificationLoop;
