import { UseForm } from 'react-hook-form';
import { AiAnalysis } from 'lucide-react';
import { useState, useRef } from 'react';
import { analyzeRequirements } from '../services/api';

const AnalysisInput = ({ onAnalyze }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [showExample, setShowExample] = useState(false);
  const inputRef = useRef(null);
  
  const handleAnalyze = async (values) => {
    setIsLoading(true);
    try {
      await onAnalyze(values.requestText, values.projectType);
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-xl font-semibold text-navy mb-6">Analysis Workspace</h2>
      
      <form 
        onSubmit={e => {
          e.preventDefault();
          handleAnalyze({ requestText: inputRef.current.value, projectType });
        }}
        className="space-y-4"
      >
        {/* Project category dropdown */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Project Category
          </label>
          <select 
            name="projectType"
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-navy focus:border-navy"
            required
          >
            <option value="">Select category</option>
            <option value="Website Development">Website Development</option>
            <option value="Mobile Application">Mobile Application</option>
            <option value="E-commerce">E-commerce</option>
            <option value="Software Development">Software Development</option>
            <option value="AI/ML Project">AI/ML Project</option>
            <option value="Other">Other</option>
          </select>
        </div>
        
        {/* Large text input area */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Client Request
          </label>
          <textarea
            ref={inputRef}
            name="requestText"
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-navy focus:border-navy resize-y"
            placeholder="Paste the client's informal request here..."
            required
          >{showExample ? 'Build a modern e-commerce website for my clothing business. I need it quickly. Include payment options.' : ''}</textarea>
          <div className="mt-2 text-xs text-gray-500">
            {inputRef.current?.placeholder && 'Paste the client request to get started'}
          </div>
        </div>
        
        {/* Character counter */}
        {inputRef.current && (
          <div className="mt-1 flex justify-between text-xs">
            <span className="text-gray-400">{inputRef.current.value.length}/500</span>
            <span 
              className={inputRef.current.value.length >= 500 ? 'text-red-500' : 'text-gray-300'}
            >
              {inputRef.current.value.length >= 500 ? 'Max reached' : ''}
            </span>
          </div>
        )}
        
        {/* Action buttons */}
        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 bg-navy text-white font-medium rounded-md py-2.5 px-4 hover:bg-teal-700 transition-colors disabled:opacity-50"
            type="button"
          >
            {isLoading ? 'Analyzing...' : 'Analyze Requirements'}
          </button>
          <button
            onClick={() => setShowExample(true)}
            className="flex-1 bg-gray-200 text-gray-700 font-medium rounded-md py-2.5 px-4 hover:bg-gray-300 transition-colors"
            type="button"
          >
            Example
          </button>
        </div>
        
        <button
          onClick={() => inputRef.current?.remove()}
          className="mt-2 flex-1 bg-red-100 text-red-700 font-medium rounded-md py-2.5 px-4 hover:bg-red-200 transition-colors"
          type="button"
        >
          Clear Input
        </button>
      </form>
    </div>
  );
};

export default AnalysisInput;