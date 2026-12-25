import { CheckSquare, Plus, Trash2, RotateCcw, Save } from 'lucide-react';
import { useState, useEffect } from 'react';

const EditableListSection = ({ title, items = [], placeholder, onChange }) => {
  const [newItem, setNewItem] = useState('');

  const handleAdd = () => {
    const val = newItem.trim();
    if (!val) return;
    onChange([...items, val]);
    setNewItem('');
  };

  const handleEdit = (idx, value) => {
    const updated = [...items];
    updated[idx] = value;
    onChange(updated);
  };

  const handleRemove = (idx) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-white">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
        {title} ({items.length})
      </h3>
      <div className="space-y-2 mb-3">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-green-500 shrink-0" />
            <input
              type="text"
              value={item}
              onChange={(e) => handleEdit(i, e.target.value)}
              className="flex-1 px-2.5 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-navy"
            />
            <button
              type="button"
              onClick={() => handleRemove(i)}
              className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
              title={`Remove ${title} item`}
              aria-label={`Remove ${title} item`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-xs text-gray-400 italic">No items yet — add one below.</p>
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-md"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-navy text-white rounded-md hover:bg-teal-600 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </div>
    </div>
  );
};

const BriefEditor = ({
  draftBrief = {},
  originalDraftBrief = null,
  onChange,
  onSave,
  onResetToOriginal,
  isSaving = false,
}) => {
  const [edited, setEdited] = useState(draftBrief);
  const [revisionLabel, setRevisionLabel] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setEdited(draftBrief || {});
  }, [draftBrief]);

  const updateField = (field, value) => {
    const next = { ...edited, [field]: value };
    setEdited(next);
    setSavedNotice('');
    // Live-propagate edits immediately so Readiness Score updates instantaneously
    onChange?.(next);
  };

  const handleSave = async () => {
    try {
      await onSave?.(edited, revisionLabel.trim() || undefined);
      setRevisionLabel('');
      setSavedNotice('Saved as new revision!');
      setTimeout(() => setSavedNotice(''), 2500);
    } catch (err) {
      setSavedNotice(`Error: ${err.message}`);
    }
  };

  const handleReset = () => {
    const base = originalDraftBrief || draftBrief || {};
    setEdited(base);
    onResetToOriginal?.();
    setSavedNotice('Restored original AI-generated brief.');
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const presetTimelines = ['To be confirmed', '1-2 weeks', '3-4 weeks', '1-2 months', '3-6 months', '6-12 months', '12+ months'];
  const currentTimeline = edited.timeline || 'To be confirmed';
  const isCustomTimeline = currentTimeline && !presetTimelines.includes(currentTimeline);

  return (
    <section className="pt-6 border-t border-gray-200 space-y-4" aria-labelledby="brief-editor-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="brief-editor-title" className="text-xl font-semibold text-navy">
          Draft Brief Editor
        </h2>
        <span className="text-xs text-gray-500">Edits update the Readiness Score live</span>
      </div>

      {/* Project Objective */}
      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
          Project Objective
        </label>
        <textarea
          value={edited.objective || ''}
          onChange={(e) => updateField('objective', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm resize-y text-sm"
          rows={2}
          placeholder="Project objective"
        />
      </div>

      {/* Scalar key details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
            Timeline
          </label>
          <input
            type="text"
            list="brief-timeline-options"
            value={edited.timeline || ''}
            onChange={(e) => updateField('timeline', e.target.value)}
            placeholder="e.g., 6 weeks or To be confirmed"
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm"
          />
          <datalist id="brief-timeline-options">
            {presetTimelines.map((opt) => (
              <option key={opt} value={opt} />
            ))}
            {isCustomTimeline && <option value={currentTimeline} />}
          </datalist>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
            Budget / Payment
          </label>
          <input
            type="text"
            value={edited.budgetPayment || ''}
            onChange={(e) => updateField('budgetPayment', e.target.value)}
            placeholder="e.g., $4,000, Stripe checkout"
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
            Design Requirements
          </label>
          <input
            type="text"
            value={edited.design || ''}
            onChange={(e) => updateField('design', e.target.value)}
            placeholder="e.g., Minimalist, dark mode"
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm"
          />
        </div>
      </div>

      {/* Editable Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <EditableListSection
          title="Project Features"
          items={edited.features || []}
          placeholder="Add a feature..."
          onChange={(val) => updateField('features', val)}
        />
        <EditableListSection
          title="Deliverables"
          items={edited.deliverables || []}
          placeholder="Add a deliverable..."
          onChange={(val) => updateField('deliverables', val)}
        />
        <EditableListSection
          title="Scope"
          items={edited.scope || []}
          placeholder="Add a scope item..."
          onChange={(val) => updateField('scope', val)}
        />
        <EditableListSection
          title="Technical Requirements"
          items={edited.technicalRequirements || []}
          placeholder="Add a tech requirement..."
          onChange={(val) => updateField('technicalRequirements', val)}
        />
      </div>

      <EditableListSection
        title="Client Responsibilities"
        items={edited.clientResponsibilities || []}
        placeholder="Add a client responsibility..."
        onChange={(val) => updateField('clientResponsibilities', val)}
      />

      {/* Additional Notes */}
      <div>
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
          Other Project Details / Notes
        </label>
        <textarea
          value={edited.additionalNotes || ''}
          onChange={(e) => updateField('additionalNotes', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm resize-y text-sm"
          rows={2}
          placeholder="Constraints, integrations, compliance, or other notes..."
        />
      </div>

      {/* Revision label + Action buttons */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2 items-stretch sm:items-center">
        <input
          type="text"
          value={revisionLabel}
          onChange={(e) => setRevisionLabel(e.target.value)}
          placeholder="Optional revision note (e.g., Added payment & deadline)"
          className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md"
        />
        <button
          onClick={handleReset}
          type="button"
          className="inline-flex items-center justify-center gap-1.5 bg-gray-200 text-gray-700 rounded-md py-2 px-4 text-sm font-medium hover:bg-gray-300 transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          Reset to Original
        </button>
        <button
          onClick={handleSave}
          disabled={isSaving}
          type="button"
          className="inline-flex items-center justify-center gap-1.5 bg-navy text-white rounded-md py-2 px-5 text-sm font-medium hover:bg-teal-600 transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {isSaving ? 'Saving...' : 'Save Revision'}
        </button>
      </div>

      {savedNotice && (
        <p className={`text-xs font-medium ${savedNotice.startsWith('Error') ? 'text-red-600' : 'text-teal-700'}`}>
          {savedNotice}
        </p>
      )}
    </section>
  );
};

export default BriefEditor;
