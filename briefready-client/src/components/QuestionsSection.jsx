import { MessageCircle, Repeat, Copy, RefreshCw } from 'lucide-react';
import { useState } from 'react';

const QuestionsSection = ({ questions }) => {
  if (!questions || questions.length === 0) {
    return null;
  }
  
  return (
    <section className="pt-6" aria-labelledby="questions-title">
      <h2 id="questions-title" className="text-xl font-semibold text-navy mb-6">
        <MessageCircle className="text-navy mr-2" /> Clarification Questions
        {questions.length > 0 && <span className="text-sm text-gray-400">({questions.length})</span>}
      </h2>
      
      {questions.map((item, index) => {
        const priorityClass = item.priority === 'P1' ? 'bg-red-100 text-red-600' : 
                             item.priority === 'P2' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600';
        const priorityLabel = item.priority === 'P1' ? 'Critical (P1)' : 
                             item.priority === 'P2' ? 'Important (P2)' : 'Optional (P3)';
        
        return (
          <div key={index} className="border-gray-200 rounded-lg p-5 mb-3">
            <div className="flex justify-between align-items-start mb-3">
              <div>
                <p className="font-medium text-navy line-clamp-1">{item.question}</p>
                <p className="text-xs text-gray-400">
                  <strong>Priority:</strong> {priorityLabel}
                </p>
              </div>
              <span className={`px-2 py-1 text-xs rounded ${priorityClass}`}>{priorityLabel}</span>
            </div>
            <p className="text-xs text-gray-500">
              <strong>Reason:</strong> {item.reason}
            </p>
          </div>
        );
      })}
      
      {/* Action buttons */}
      <div className="mt-4 flex gap-2">
        <button className="flex-1 bg-navy text-white rounded-md py-2 px-3 text-sm font-medium hover:bg-teal-600 transition-colors">
          Copy All
        </button>
        <button className="flex-1 bg-gray-200 text-gray-700 rounded-md py-2 px-3 text-sm font-medium hover:bg-gray-300 transition-colors">
          Regenerate
        </button>
      </div>
    </section>
  );
};

export default QuestionsSection;