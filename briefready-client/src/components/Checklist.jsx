import { CheckSquare, ClipboardList, RotateCcw } from 'lucide-react';

const Checklist = ({ missing = [], unclear = [], completedIds = [], onToggle, onResetChecklist }) => {
  const completedSet = new Set(completedIds);

  const checklistItems = [
    ...missing
      .filter((item) => !item.resolved)
      .map((item, i) => ({
        id: item.id || `missing-${i}`,
        text: item.requirement,
        importance: item.importance,
        category: item.category,
        type: 'missing',
      })),
    ...unclear
      .filter((item) => !item.resolved)
      .map((item, i) => ({
        id: item.id || `unclear-${i}`,
        text: `Clarify "${item.term}"`,
        importance: 'Medium',
        category: item.category,
        type: 'unclear',
      })),
  ];

  const completedCount = checklistItems.filter((item) => completedSet.has(item.id)).length;
  const totalCount = checklistItems.length;

  return (
    <section className="pt-6 border-t border-gray-200" aria-labelledby="checklist-title">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 id="checklist-title" className="flex items-center gap-2 text-xl font-semibold text-navy">
          <ClipboardList className="w-5 h-5 text-navy shrink-0" />
          <span>Requirement Checklist</span>
          {totalCount > 0 && (
            <span className="text-sm font-normal text-gray-400">({completedCount}/{totalCount})</span>
          )}
        </h2>
        <span className="text-xs text-teal-700 font-medium">
          Toggling updates Readiness Score live
        </span>
      </div>

      {checklistItems.length === 0 ? (
        <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">
          All checklist items are resolved!
        </p>
      ) : (
        <div className="space-y-2">
          {checklistItems.map((item) => {
            const isCompleted = completedSet.has(item.id);
            return (
              <div
                key={item.id}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                  isCompleted
                    ? 'bg-green-50 border-green-200'
                    : 'bg-white border-gray-200 hover:border-teal-300'
                }`}
                onClick={() => onToggle?.(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggle?.(item.id);
                  }
                }}
                role="checkbox"
                aria-checked={isCompleted}
                tabIndex={0}
              >
                <CheckSquare
                  className={`w-5 h-5 shrink-0 ${isCompleted ? 'text-green-600' : 'text-gray-300'}`}
                />
                <span className={`flex-1 text-sm ${isCompleted ? 'line-through text-green-700' : 'text-gray-700'}`}>
                  {item.text}
                </span>
                {item.category && (
                  <span className="text-[11px] bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">
                    {item.category}
                  </span>
                )}
                {item.importance === 'High' && !isCompleted && (
                  <span className="text-xs bg-red-100 text-red-600 rounded-full px-2 py-0.5 font-medium">
                    High
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {totalCount > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <p className="text-sm text-gray-600 mb-2">
            Progress: {completedCount}/{totalCount} items completed
          </p>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all duration-300 ${
                completedCount === totalCount ? 'bg-green-600' : 'bg-teal-500'
              }`}
              style={{ width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%` }}
            />
          </div>
        </div>
      )}

      {totalCount > 0 && onResetChecklist && (
        <div className="mt-4">
          <button
            type="button"
            onClick={onResetChecklist}
            className="w-full inline-flex items-center justify-center gap-2 bg-gray-100 border border-gray-300 text-gray-700 py-2 rounded-md text-sm font-medium hover:bg-gray-200 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Checklist Ticks
          </button>
        </div>
      )}
    </section>
  );
};

export default Checklist;
