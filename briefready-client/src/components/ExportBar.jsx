import { FileDown, FileText } from 'lucide-react';
import { useState } from 'react';
import { downloadMarkdownBrief, downloadPdfBrief } from '../utils/exportBrief';

const ExportBar = ({ projectTitle, projectType, requestText, analysis, draftBrief, readinessScore, revisionLabel }) => {
  const [status, setStatus] = useState('');

  const payload = {
    projectTitle,
    projectType,
    requestText,
    analysis,
    draftBrief,
    readinessScore,
    revisionLabel,
  };

  const handleExportPdf = () => {
    try {
      downloadPdfBrief(payload);
      setStatus('PDF exported!');
      setTimeout(() => setStatus(''), 2500);
    } catch (err) {
      setStatus(`PDF failed: ${err.message}`);
    }
  };

  const handleExportMd = () => {
    try {
      downloadMarkdownBrief(payload);
      setStatus('Markdown exported!');
      setTimeout(() => setStatus(''), 2500);
    } catch (err) {
      setStatus(`Markdown failed: ${err.message}`);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleExportPdf}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-navy text-white rounded-md hover:bg-teal-600 transition-colors"
      >
        <FileDown className="w-4 h-4" />
        Export PDF
      </button>
      <button
        type="button"
        onClick={handleExportMd}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-100 transition-colors"
      >
        <FileText className="w-4 h-4" />
        Export Markdown (.md)
      </button>
      {status && (
        <span className="text-xs font-medium text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full">
          {status}
        </span>
      )}
    </div>
  );
};

export default ExportBar;
