import { useMemo } from 'react';

const ReadinessScore = ({ score, readinessScore, analysis, projectType }) => {
  const scoreCategory = useMemo(() => {
    if (score >= 80) return { label: 'Excellent', description: 'Project is well-defined and ready to start.' };
    if (score >= 60) return { label: 'Good', description: 'Most requirements are clarified. Some details still need confirmation.' };
    if (score >= 40) return { label: 'Fair', description: 'Several key details are unclear or missing. Recommend generating clarification questions.' };
    if (score >= 20) return { label: 'Needs Work', description: 'Many important details are missing. Significant clarification needed before development.' };
    return { label: 'Not Started', description: 'Very few requirements are clarified. Strongly recommend starting with client clarification.' };
  }, [score]);

  const borderColor = score >= 80 ? 'border-green-500' : score >= 40 ? 'border-orange-500' : 'border-red-500';
  const textColor = score >= 80 ? 'text-green-600' : score >= 40 ? 'text-orange-600' : 'text-red-600';
  const bgColor = score >= 80 ? 'bg-green-50' : score >= 40 ? 'bg-orange-50' : 'bg-red-50';

  const categories = readinessScore?.categories || [];
  const openUnclearCount = (analysis.unclear || []).filter((u) => !u.resolved).length;
  const openMissingCount = (analysis.missing || []).filter((m) => !m.resolved).length;
  const openAssumptionsCount = (analysis.assumptions || []).filter(
    (a) => a.status !== 'confirmed' && a.status !== 'rejected'
  ).length;

  return (
    <div className={`bg-white rounded-2xl shadow-sm p-6 border ${borderColor}`}>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <svg width={48} height={48} viewBox="0 0 32 32" className={textColor}>
            <circle cx={16} cy={16} r={14} fill={score >= 80 ? '#16a34a' : score >= 40 ? '#ea580c' : '#dc2626'} />
            <path d="M16 2L16 6M16 26L16 30M2 16L6 16M26 16L30 16" stroke="white" strokeWidth="2" />
          </svg>
          <div>
            <p className={`text-3xl font-bold ${textColor}`}>{score}</p>
            <p className="text-sm text-gray-600 font-medium">{scoreCategory.label}</p>
            <p className="text-xs text-gray-500">{scoreCategory.description}</p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-xs text-gray-500 uppercase tracking-wide">{projectType || 'Project'} Readiness</p>
          <p className={`text-sm font-semibold ${textColor}`}>{score}%</p>
          {readinessScore?.checklistCompleted > 0 && (
            <p className="text-[11px] text-teal-600 font-medium">
              Live ({readinessScore.checklistCompleted} checklist checked)
            </p>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden mb-5">
        <div
          className="h-full bg-gradient-to-r from-navy to-teal-500 rounded-full transition-all duration-300"
          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
        />
      </div>

      {/* Requirement counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <div className={`p-3 rounded-lg ${bgColor}`}>
          <div className={`text-2xl font-bold ${textColor}`}>{analysis.confirmed?.length || 0}</div>
          <p className="text-xs text-gray-600">Confirmed</p>
        </div>
        <div className="p-3 rounded-lg bg-orange-50">
          <div className="text-2xl font-bold text-orange-600">{openUnclearCount}</div>
          <p className="text-xs text-gray-600">Unclear</p>
        </div>
        <div className="p-3 rounded-lg bg-red-50">
          <div className="text-2xl font-bold text-red-600">{openMissingCount}</div>
          <p className="text-xs text-gray-600">Missing</p>
        </div>
        <div className="p-3 rounded-lg bg-amber-50">
          <div className="text-2xl font-bold text-amber-600">{openAssumptionsCount}</div>
          <p className="text-xs text-gray-600">Assumptions</p>
        </div>
      </div>

      {/* Exact extracted category-wise breakdown */}
      {categories.length > 0 && (
        <details open className="space-y-2 border-t border-gray-100 pt-4">
          <summary className="flex items-center justify-between text-sm font-semibold text-navy cursor-pointer py-1">
            <span>Category-Wise Breakdown ({categories.length} extracted)</span>
            <span className="text-xs font-normal text-gray-400">Updates live</span>
          </summary>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {categories.map((cat) => {
              const barColor =
                cat.score >= 80
                  ? 'bg-green-500'
                  : cat.score >= 45
                    ? 'bg-teal-500'
                    : 'bg-orange-500';
              const badgeColor =
                cat.score >= 80
                  ? 'bg-green-100 text-green-700'
                  : cat.score >= 45
                    ? 'bg-teal-100 text-teal-700'
                    : 'bg-orange-100 text-orange-700';

              return (
                <div key={cat.key} className="border border-gray-200 rounded-lg p-3 bg-gray-50/60">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-sm font-semibold text-navy">{cat.label}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${badgeColor}`}>
                        {cat.status}
                      </span>
                      <span className="text-xs font-bold text-gray-700">{cat.score}%</span>
                    </div>
                  </div>
                  <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden mb-1.5">
                    <div
                      className={`h-full ${barColor} rounded-full transition-all duration-300`}
                      style={{ width: `${cat.score}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-gray-500">
                    {cat.confirmed} confirmed • {cat.unclear} unclear • {cat.missing} missing
                    {cat.assumptions > 0 ? ` • ${cat.assumptions} assumption(s)` : ''}
                    {cat.briefFilled ? ' • in brief' : ''}
                  </p>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
};

export default ReadinessScore;
