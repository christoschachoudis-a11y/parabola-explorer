import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ListOrdered, Play } from 'lucide-react';
import { QuadraticSolution, StepLine } from '../math/solver';

interface SolutionStepsPanelProps {
  solution: QuadraticSolution;
}

function getLineClasses(emphasis?: StepLine['emphasis']): string {
  switch (emphasis) {
    case 'primary':
      return 'bg-blue-50/70 border-blue-200 text-blue-950';
    case 'success':
      return 'bg-emerald-50/70 border-emerald-200 text-emerald-950';
    case 'warning':
      return 'bg-amber-50/70 border-amber-200 text-amber-950';
    case 'danger':
      return 'bg-red-50/70 border-red-200 text-red-950';
    default:
      return 'bg-slate-50/80 border-slate-200/80 text-slate-900';
  }
}

export const SolutionStepsPanel: React.FC<SolutionStepsPanelProps> = ({ solution }) => {
  const [viewMode, setViewMode] = useState<'all' | 'guided'>('all');
  const [guidedIndex, setGuidedIndex] = useState(0);

  const totalSteps = solution.steps.length;
  const clampedIndex = Math.min(guidedIndex, Math.max(totalSteps - 1, 0));

  if (solution.status === 'error') {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 print-card">
        <h2 className="text-base font-bold text-slate-900">Αναλυτικά Βήματα Επίλυσης</h2>
        <p className="text-sm text-slate-600 mt-2">
          Μόλις γράψεις μια έγκυρη δευτεροβάθμια εξίσωση, θα εμφανιστούν εδώ όλα τα βήματα της
          λύσης με απλές εξηγήσεις.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden print-card">
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
        <div>
          <h2 className="text-base font-bold text-slate-900">Αναλυτικά Βήματα Επίλυσης</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {totalSteps} {totalSteps === 1 ? 'βήμα' : 'βήματα'} · {solution.summaryText}
          </p>
        </div>

        {totalSteps > 1 && (
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg no-print">
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              Όλα
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('guided');
                setGuidedIndex(0);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'guided'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              Ένα-ένα
            </button>
          </div>
        )}
      </div>

      {/* Guided Step Controls (hidden when printing so all steps print cleanly) */}
      {viewMode === 'guided' && totalSteps > 1 && (
        <div className="px-5 py-3 border-b border-slate-100 bg-blue-50/40 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-900 font-mono-tabular">
            <span>
              Βήμα {clampedIndex + 1} από {totalSteps}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={clampedIndex === 0}
              onClick={() => setGuidedIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Προηγούμενο
            </button>
            <button
              type="button"
              disabled={clampedIndex >= totalSteps - 1}
              onClick={() => setGuidedIndex((i) => Math.min(totalSteps - 1, i + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Επόμενο
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Steps List */}
      <div className="divide-y divide-slate-100">
        {solution.steps.map((step, idx) => {
          const hiddenInGuided = viewMode === 'guided' && idx > clampedIndex;
          const isFocusedInGuided = viewMode === 'guided' && idx === clampedIndex;

          return (
            <div
              key={step.id}
              className={`p-5 print-break-avoid transition-opacity ${
                hiddenInGuided ? 'hidden print:block' : ''
              } ${isFocusedInGuided ? 'bg-blue-50/20' : ''}`}
            >
              <div className="flex items-baseline gap-2.5">
                <span className="text-xs font-bold font-mono-tabular text-blue-700 shrink-0">
                  0{step.stepNumber}.
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    {step.hint}
                  </p>
                </div>
              </div>

              <div className="mt-3.5 space-y-2">
                {step.lines.map((line, lineIdx) => (
                  <div
                    key={lineIdx}
                    className={`rounded-xl border px-3.5 py-2.5 ${getLineClasses(line.emphasis)}`}
                  >
                    {line.label && (
                      <div className="text-xs font-medium text-slate-500 mb-0.5">
                        {line.label}
                      </div>
                    )}
                    <div className="text-sm sm:text-[15px] font-mono-tabular font-semibold break-words">
                      {line.math}
                    </div>
                    {line.note && (
                      <div className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {line.note}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
