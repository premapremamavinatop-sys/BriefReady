import { XCircle, Info, Copy } from 'lucide-react';
import { useState } from 'react';

const MissingSection = ({ missing }) => {
  if (!missing || missing.length === 0) {
    return null;
  }
  
  return (
    <section className="pt-6" aria-labelledby="missing-title">
      <h2 id="missing-title" className="text-xl font-semibold text-red-600 mb-6">
        <XCircle className="text-red-500 mr-2" /> Missing Information
        {missing.length > 0 && <span className="text-sm text-gray-400">({missing.length})</span>}
      </h2>
      
      {missing.map((item, index) => (
        <div key={index} className="border-red-100 rounded-lg p-5 mb-3 hover:border-red-200 transition-colors">
          <div className="flex justify-between align-items-start mb-2">
            <span className="font-medium text-red-600 line-clamp-1">{item.requirement}</span>
            <span className={`text-xs font-medium ${item.importance === 'High' ? 'text-red-500' : 'text-orange-500'}`}>{item.importance}</span>
          </div>
          <p className="text-xs text-gray-400 mb-1">
            <strong>Why it matters:</strong> {item.reason}
          </p>
          {item.importance === 'High' && (
            <p className="text-xs text-red-500">
              ⚠️ High priority - impacts project scope, cost, or schedule
            </p>
          )}
        </div>
      ))}
    </section>
  );
};

export default MissingSection;