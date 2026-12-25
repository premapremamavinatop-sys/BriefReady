import { History, RotateCcw, FolderOpen, Trash2, GitCommit } from 'lucide-react';
import { useState } from 'react';

export const ProjectHistoryBar = ({ projects = [], activeProjectId, onLoadProject, onDeleteProject, isLoading }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="mb-6">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-100 transition-colors"
      >
        <FolderOpen className="w-4 h-4 text-navy" />
        Saved Project History ({projects.length})
      </button>

      {open && (
        <div className="mt-3 bg-white border border-gray-200 rounded-xl shadow-sm p-4 space-y-2 max-h-72 overflow-y-auto">
          {isLoading ? (
            <p className="text-xs text-gray-500">Loading saved projects...</p>
          ) : projects.length === 0 ? (
            <p className="text-xs text-gray-500 italic">No saved analyses yet. Run an analysis to save it automatically.</p>
          ) : (
            projects.map((p) => {
              const isActive = p.id === activeProjectId;
              return (
                <div
                  key={p.id}
                  className={`flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border transition-colors ${
                    isActive ? 'border-navy bg-blue-50/40' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-navy truncate">{p.title}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{p.projectType}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 font-medium">
                        Score: {p.latestScore}
                      </span>
                      <span className="text-xs text-gray-400">
                        v{p.revisionsCount} • {p.currentTurn} {p.currentTurn === 1 ? 'reply' : 'replies'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 truncate mt-0.5">{p.originalRequest}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadProject(p.id);
                        setOpen(false);
                      }}
                      className="px-3 py-1 text-xs font-medium rounded-md bg-navy text-white hover:bg-teal-600 transition-colors"
                    >
                      {isActive ? 'Open' : 'Load'}
                    </button>
                    {onDeleteProject && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(p.id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                        title="Delete saved project"
                        aria-label="Delete saved project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

const VersionHistoryPanel = ({ revisions = [], scoreHistory = [], onRestoreRevision, isRestoring = false }) => {
  const [expandedVersion, setExpandedVersion] = useState(null);

  if ((!revisions || revisions.length === 0) && (!scoreHistory || scoreHistory.length === 0)) {
    return null;
  }

  return (
    <section className="pt-6 border-t border-gray-200" aria-labelledby="revisions-title">
      <h2 id="revisions-title" className="flex items-center gap-2 text-xl font-semibold text-navy mb-4">
        <History className="w-5 h-5 text-navy shrink-0" />
        <span>Draft Brief Revisions &amp; Score History</span>
        <span className="text-sm font-normal text-gray-400">({revisions.length} versions)</span>
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Revisions List */}
        <div className="border border-gray-200 rounded-lg p-4 space-y-2.5 max-h-80 overflow-y-auto">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
            Saved Brief Versions
          </h3>
          {[...revisions].reverse().map((rev) => {
            const isExpanded = expandedVersion === rev.version;
            return (
              <div
                key={rev.version}
                className={`border rounded-lg p-3 ${
                  rev.isOriginal ? 'border-teal-200 bg-teal-50/40' : 'border-gray-200 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <GitCommit className="w-4 h-4 text-navy shrink-0" />
                    <span className="text-sm font-semibold text-navy">v{rev.version}</span>
                    <span className="text-xs text-gray-700 truncate">{rev.label}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 font-medium">
                      {rev.score}/100
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {rev.changes?.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setExpandedVersion(isExpanded ? null : rev.version)}
                        className="text-xs text-teal-700 hover:underline"
                      >
                        {isExpanded ? 'Hide changes' : `${rev.changes.length} change(s)`}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isRestoring}
                      onClick={() => onRestoreRevision(rev.version)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                    >
                      <RotateCcw className="w-3 h-3" />
                      {rev.isOriginal ? 'Restore Original' : 'Restore'}
                    </button>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(rev.createdAt).toLocaleString()}
                </p>

                {isExpanded && rev.changes?.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-gray-200 space-y-1.5 text-xs">
                    {rev.changes.map((c, idx) => (
                      <div key={idx} className="text-gray-600">
                        <strong className="text-navy">{c.field}:</strong>{' '}
                        {c.type === 'updated' ? (
                          <span>
                            <span className="line-through text-red-500">{c.before}</span> →{' '}
                            <span className="text-green-700 font-medium">{c.after}</span>
                          </span>
                        ) : (
                          <span>
                            {c.added?.length > 0 && (
                              <span className="text-green-700 mr-2">+{c.added.join(', ')}</span>
                            )}
                            {c.removed?.length > 0 && (
                              <span className="text-red-500">−{c.removed.join(', ')}</span>
                            )}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Score History */}
        <div className="border border-gray-200 rounded-lg p-4 space-y-2 max-h-80 overflow-y-auto">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
            Readiness Score History
          </h3>
          {scoreHistory.length === 0 ? (
            <p className="text-xs text-gray-400 italic">No score history recorded yet.</p>
          ) : (
            [...scoreHistory].reverse().map((entry, i) => (
              <div key={i} className="flex items-center justify-between gap-3 py-2 border-b border-gray-100 last:border-b-0">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-700 truncate">{entry.reason}</p>
                  <p className="text-[11px] text-gray-400">{new Date(entry.timestamp).toLocaleString()}</p>
                </div>
                <span
                  className={`shrink-0 text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    entry.score >= 80
                      ? 'bg-green-100 text-green-700'
                      : entry.score >= 50
                        ? 'bg-teal-100 text-teal-700'
                        : 'bg-orange-100 text-orange-700'
                  }`}
                >
                  {entry.score}/100
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
};

export default VersionHistoryPanel;
