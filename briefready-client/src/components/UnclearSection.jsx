import { CircleHelp, Eye, Copy } from 'lucide-react';
import { useState } from 'react';

const UnclearSection = ({ unclear }) => {
  if (!unclear || unclear.length === 0) {
    return null;
  }
  
  return (
    <section className="pt-6" aria-labelledby="unclear-title">
      <h2 id="unclear-title" className="text-xl font-semibold text-orange-600 mb-6">
        <CircleHelp className="text-orange-500 mr-2" /> Unclear Requirements
        {unclear.length > 0 && <span className="text-sm text-gray-400">({unclear.length})</span>}
      </h2>
      
      {unclear.map((item, index) => (
        <div key={index} className="border-orange-100 rounded-lg p-5 mb-3 hover:border-orange-200 transition-colors">
          <div className="flex justify-between align-items-start mb-2">
            <span className="font-medium text-orange-600 line-clamp-1">{item.term}</span>
            <span className="text-xs text-orange-400 font-mono">?</span>
          </div>
          <p className="text-xs text-gray-400 mb-2">
            <strong>Why unclear:</strong> {item.reason}
          </p>
          <p className="text-sm text-gray-600 line-clamp-2">
            Suggested clarification: {item.clarification}
          </p>
        </div>
      ))}
    </section>
  );
};

export default UnclearSection;