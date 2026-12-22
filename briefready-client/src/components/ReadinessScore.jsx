import { Search, Zap, Clock, TrendingUp, Layout, Palette, Users, Mail, Image, Folder, CheckCircle, XCircle } from 'lucide-react';
import { useState, useMemo } from 'react';

const ReadinessScore = ({ score, analysis, projectType }) => {
  const scoreCategory = useMemo(() => {
    if (score >= 80) return { label: 'Excellent', color: 'green', description: 'Project is well-defined and ready to start.' };
    if (score >= 60) return { label: 'Good', color: 'teal', description: 'Most requirements are clarified. Some details still need confirmation.' };
    if (score >= 40) return { label: 'Fair', color: 'orange', description: 'Several key details are unclear or missing. Recommend generating clarification questions.' };
    if (score >= 20) return { label: 'Needs Work', color: 'orange-red', description: 'Many important details are missing. Significant clarification needed before development.' };
    return { label: 'Not Started', color: 'red', description: 'Very few requirements are clarified. Strongly recommend starting with client clarification.' };
  }, [score]);
  
  const borderColor = score >= 80 ? 'border-green-500' : score >= 40 ? 'border-orange-500' : 'border-red-500';
  const textColor = score >= 80 ? 'text-green-600' : score >= 40 ? 'text-orange-600' : 'text-red-600';
  const bgColor = score >= 80 ? 'bg-green-50' : score >= 40 ? 'bg-orange-50' : 'bg-red-50';
  
  return (
    <div className={`bg-white rounded-2xl shadow-sm p-6 border ${borderColor}`}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <svg width={48} height={48} viewBox="0 0 32 32" className={`${textColor}`}>
            <circle cx={16} cy={16} r={14} fill={`${score >= 80 ? 'green' : score >= 40 ? 'orange' : 'red'}`}/>
            <path d="M16 2L16 6M16 26L16 30M2 16L6 16M26 16L30 16" stroke="white" strokeWidth="2"/>
          </svg>
          <div>
            <p className={`text-3xl font-bold ${textColor}`}>{score}</p>
            <p className="text-sm text-gray-500">{scoreCategory.label}</p>
          </div>
        </div>
        
        <div className="text-right">
          <p className="text-sm text-gray-500">Readiness</p>
          <p className={`text-xs font-medium ${score >= 80 ? 'text-green-500' : score >= 40 ? 'text-orange-400' : 'text-red-400'}`}>{score}%</p>
        </div>
      </div>
      
      {/* Progress bar */}
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-4">
        <div 
          className="h-full bg-gradient-to-r from-navy to-teal-500 rounded-full transition-width"
          style={{ width: `${score}%` }}
        />
      </div>
      
      {/* Requirement counts */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className={`p-3 rounded-lg ${bgColor}`}>
          <div className={`text-2xl font-bold ${textColor}`}>{analysis.confirmed?.length || 0}</div>
          <p className="text-xs text-gray-500">Confirmed</p>
        </div>
        <div className={`p-3 rounded-lg ${score >= 40 ? 'bg-orange-50' : 'bg-yellow-50'}`}>
          <div className={`text-2xl font-bold ${score >= 40 ? 'text-orange-600' : 'text-yellow-600'}`}>{analysis.unclear?.length || 0}</div>
          <p className="text-xs text-gray-500">Unclear</p>
        </div>
        <div className={`p-3 rounded-lg ${score < 60 ? 'bg-red-50' : 'bg-green-50'}`}>
          <div className={`text-2xl font-bold ${score < 60 ? 'text-red-600' : 'text-green-600'}`}>{analysis.missing?.length || 0}</div>
          <p className="text-xs text-gray-500">Missing</p>
        </div>
      </div>
      
      {/* Category breakdown */}
      <details className="space-y-2">
        <summary className="flex items-center justify-between text-sm text-gray-600 cursor-pointer py-2">
          Requirement Categories
          <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M5 12h14M12 5l7 7-7 7"/>
          </svg>
        </summary>
        <div className="grid grid-cols-5 gap-2 text-xs">
          {[...Array(10).keys()].map((_, i) => {
            const barClass = score > (i + 1) * 10
              ? 'bg-green-100 text-green-600'
              : score > i * 10
                ? 'bg-orange-100 text-orange-600'
                : 'bg-red-100 text-red-600';
            return (
              <span
                key={i}
                className={`${barClass} rounded w-full h-3`}
              ></span>
            );
          })}
        </div>
      </details>
    </div>
  );
};

export default ReadinessScore;