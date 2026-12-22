import { CheckCircle, Edit, Copy } from 'lucide-react';
import { useState } from 'react';

const ConfirmedSection = ({ confirmed }) => {
  if (!confirmed || confirmed.length === 0) {
    return null;
  }
  
  return (
    <section className="pt-6" aria-labelledby="confirmed-title">
      <h2 id="confirmed-title" className="text-xl font-semibold text-navy mb-6">
        <CheckCircle className="text-green-500 mr-2" /> Confirmed Requirements
        {confirmed.length > 0 && <span className="text-sm text-gray-400">({confirmed.length})</span>}
      </h2>
      
      {confirmed.map((item, index) => (
        <div key={index} className="border-green-100 rounded-lg p-5 mb-3 hover:border-green-200 transition-colors">
          <div className="flex justify-between align-items-start mb-2">
            <span className="font-medium text-navy line-clamp-1">{item.requirement}</span>
            <span className="text-xs text-green-500 font-mono">{item.evidence}</span>
          </div>
          <p className="text-sm text-gray-600 line-clamp-2">
            {item.clarification || 'No additional clarification needed.'}
          </p>
        </div>
      ))}
    </section>
  );
};

export default ConfirmedSection;