import { CheckSquare, XCircle, ClipboardList, RefreshCw } from 'lucide-react';
import { useState } from 'react';

const Checklist = ({ missing, unclear, onRefresh }) => {
  const [completed, setCompleted] = useState(new Set());
  
  // Generate checklist items from missing and unclear requirements
  const checklistItems = [
    ...missing.map((item, i) => ({
      id: `missing-${i}`,
      text: item.requirement,
      importance: item.importance,
      type: 'missing',
    })),
    ...unclear.map((item, i) => ({
      id: `unclear-${i}`,
      text: item.term,
      importance: 'Medium',
      type: 'unclear',
    })),
  ];
  
  const handleToggle = (id) => setCompleted(prev => {
    const newSet = new Set(prev);
    newSet.has(id) ? newSet.delete(id) : newSet.add(id);
    return newSet;
  });
  
  const completedCount = checklistItems.filter(item => completed.has(item.id)).length;
  const totalCount = checklistItems.length;
  
  return (
    <section className="pt-6" aria-labelledby="checklist-title">
      <h2 id="checklist-title" className="text-xl font-semibold text-navy mb-6">
        <ClipboardList className="text-navy mr-2" /> Requirement Checklist
        {totalCount > 0 && <span className="text-sm text-gray-400">({completedCount}/{totalCount})</span>}
      </h2>
      
      {checklistItems.length === 0 && (
        <p className="text-gray-400">No checklist items generated yet.</p>
      )}
      
      <div className="space-y-2">
        {checklistItems.map((item) => {
          const isCompleted = completed.has(item.id);
          const textClass = isCompleted ? 'line-through text-green-500' : 'text-gray-600';
          
          return (
            <div
              key={item.id}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg border-b ${isCompleted ? 'bg-green-50' : 'bg-white'}`}
              onClick={() => handleToggle(item.id)}
              role="checkbox"
              aria-checked={isCompleted}
              tabIndex={0}
            >
              <CheckSquare 
                className={`w-5 h-5 ${isCompleted ? 'text-green-500' : 'text-gray-300'}`}
                fill="none"
                stroke="currentColor"
              />
              <span className={`${textClass} line-clamp-1`}>
                {item.text}
              </span>
              {item.importance === 'High' && (
                <span className="ml-2 text-xs bg-red-100 text-red-600 rounded px-2 py-1">
                  High
                </span>
              )}
            </div>
          );
        })}
      </div>
      
      {/* Progress */}
      {totalCount > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <p className="text-sm text-gray-500 mb-2">
            Progress: {completedCount}/{totalCount} items completed
          </p>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className={`h-2 rounded-full ${completedCount === totalCount ? 'bg-navy' : 'bg-teal-500'} transition-width`}
              style={{ width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%` }}
            />
          </div>
        </div>
      )}
      
      {/* Action button */}
      <div className="mt-4">
        <button 
          onClick={onRefresh}
          className="w-full bg-navy text-white py-2 rounded-md text-sm font-medium hover:bg-teal-600 transition-colors"
        >
          Refresh Checklist
        </button>
      </div>
    </section>
  );
};

export default Checklist;