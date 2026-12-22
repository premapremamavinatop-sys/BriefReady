import { CheckSquare } from 'lucide-react';
import { useState, useEffect } from 'react';

const BriefEditor = ({ draftBrief, onSave, onReset }) => {
  const [edited, setEdited] = useState(draftBrief || {});
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setEdited(draftBrief || {});
  }, [draftBrief]);

  const updateField = (field, value) => {
    setEdited((prev) => ({ ...prev, [field]: value }));
    setSavedNotice(false);
  };

  const handleSave = () => {
    onSave?.(edited);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleReset = () => {
    setEdited(draftBrief || {});
    setSavedNotice(false);
    onReset?.();
  };
  
  return (
    <div className="space-y-4">
      {/* Project Overview section */}
      <div>
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Project Overview</h3>
        <div className="border-gray-200 rounded-md p-3 mb-3">
          <p className="text-sm text-gray-600 line-clamp-2">{edited.objective || 'To be confirmed'}</p>
        </div>
      </div>
      
      {/* Project Objective */}
      <div>
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Project Objective</h3>
        <textarea 
          value={edited.objective || ''}
          onChange={(e) => updateField('objective', e.target.value)}
          className="w-full px-3 py-2 border rounded-md shadow-sm resize-none"
          rows={2}
          placeholder="Project objective"
        ></textarea>
      </div>
      
      {/* Confirmed Features */}
      <div>
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Confirmed Features</h3>
        <ul className="space-y-2 max-h-40 overflow-y-auto">
          {edited.features?.map((feature, i) => (
            <li key={i} className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-green-500" />
              <span className="flex-1 text-sm text-gray-600 line-clamp-1">{feature || 'Feature'}</span>
            </li>
          ))}
          {(!edited.features || edited.features.length === 0) && (
            <li className="text-xs text-gray-400 italic">No features confirmed yet</li>
          )}
        </ul>
      </div>
      
      {/* Deliverables */}
      <div>
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Deliverables</h3>
        <ul className="space-y-2 max-h-40 overflow-y-auto">
          {edited.deliverables?.map((deliverable, i) => (
            <li key={i} className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-green-500" />
              <span className="flex-1 text-sm text-gray-600 line-clamp-1">{deliverable || 'Deliverable'}</span>
            </li>
          ))}
        </ul>
      </div>
      
      {/* Design Requirements */}
      <div>
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Design Requirements</h3>
        <textarea 
          value={edited.design || 'To be confirmed'}
          onChange={(e) => updateField('design', e.target.value)}
          className="w-full px-3 py-2 border rounded-md shadow-sm resize-none"
          rows={2}
          placeholder="Design requirements"
        ></textarea>
      </div>
      
      {/* Technical Requirements */}
      <div>
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Technical Requirements</h3>
        <textarea 
          value={edited.technicalRequirements?.join(', ') || ''}
          onChange={(e) => updateField('technicalRequirements', e.target.value.split(',').map(t => t.trim()).filter(t => t))}
          className="w-full px-3 py-2 border rounded-md shadow-sm resize-none"
          rows={2}
          placeholder="Technical requirements (comma-separated)"
        ></textarea>
      </div>
      
      {/* Timeline */}
      <div>
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Timeline</h3>
        <select 
          value={edited.timeline || 'To be confirmed'}
          onChange={(e) => updateField('timeline', e.target.value)}
          className="w-full px-3 py-2 border rounded-md shadow-sm"
        >
          <option value="To be confirmed">To be confirmed</option>
          <option value="1-2 months">1-2 months</option>
          <option value="3-6 months">3-6 months</option>
          <option value="6-12 months">6-12 months</option>
          <option value="12+ months">12+ months</option>
        </select>
      </div>
      
      {/* Client Responsibilities */}
      <div>
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Client Responsibilities</h3>
        <textarea 
          value={edited.clientResponsibilities?.join(', ') || ''}
          onChange={(e) => updateField('clientResponsibilities', e.target.value.split(',').map(t => t.trim()).filter(t => t))}
          className="w-full px-3 py-2 border rounded-md shadow-sm resize-none"
          rows={2}
          placeholder="Client responsibilities (comma-separated)"
        ></textarea>
      </div>
      
      {/* Pending Clarifications */}
      <div>
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Pending Clarifications</h3>
        <p className="text-xs text-gray-500">{edited.objective ? 'Some information still pending' : 'Review the analysis above'}</p>
      </div>
      
      {/* Action buttons */}
      <div className="flex gap-3 pt-4">
        <button
          onClick={handleReset}
          type="button"
          className="flex-1 bg-gray-200 text-gray-700 rounded-md py-2 px-3 text-sm font-medium hover:bg-gray-300 transition-colors"
        >
          Reset Changes
        </button>
        <button
          onClick={handleSave}
          type="button"
          className="flex-1 bg-navy text-white rounded-md py-2 px-3 text-sm font-medium hover:bg-teal-600 transition-colors"
        >
          {savedNotice ? 'Saved!' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
};

export default BriefEditor;