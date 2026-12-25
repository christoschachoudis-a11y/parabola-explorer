import React from 'react';
import { ArrowUpRight, Bookmark, Trash2 } from 'lucide-react';

export interface SavedEquationItem {
  id: string;
  equation: string;
  canonical: string;
  summary: string;
  savedAt: string;
}

interface SavedNotebookProps {
  items: SavedEquationItem[];
  onLoad: (equation: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export const SavedNotebook: React.FC<SavedNotebookProps> = ({
  items,
  onLoad,
  onDelete,
  onClearAll,
}) => {
  return (
    <section id="notebook" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 no-print">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Το Τετράδιό μου (Αποθηκευμένες Εξισώσεις)</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Αποθήκευσε τις ασκήσεις που έλυσες για να τις ξαναδείς ή να τις εκτυπώσεις αργότερα.
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-slate-500 hover:text-red-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            Διαγραφή όλων
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-10 text-center">
          <Bookmark className="w-7 h-7 text-slate-300 mx-auto mb-2.5" />
          <p className="text-sm font-medium text-slate-700">
            Το τετράδιό σου είναι ακόμα άδειο.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Πάτησε «Αποθήκευση στο Τετράδιο» κάτω από το γράφημα για να κρατήσεις μια εξίσωση.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="text-xs text-slate-500">{item.savedAt}</div>
                <div className="text-base font-mono-tabular font-bold text-slate-900 mt-1 break-words">
                  {item.equation}
                </div>
                <div className="text-xs text-slate-600 mt-1 leading-relaxed">{item.summary}</div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                <button
                  type="button"
                  onClick={() => onLoad(item.equation)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Άνοιγμα άσκησης
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  title="Αφαίρεση από το τετράδιο"
                  aria-label="Αφαίρεση εξίσωσης"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
