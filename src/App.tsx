import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  Download,
  FileCode2,
  FileText,
  Printer,
} from 'lucide-react';
import { EquationInputPanel } from './components/EquationInputPanel';
import { ParabolaGraph } from './components/ParabolaGraph';
import { SavedEquationItem, SavedNotebook } from './components/SavedNotebook';
import { SolutionStepsPanel } from './components/SolutionStepsPanel';
import { VisualGuides } from './components/VisualGuides';
import { formatFraction } from './math/fraction';
import { solveQuadraticEquation } from './math/solver';
import {
  downloadGraphSvg,
  downloadHtmlWorksheet,
  downloadTextSteps,
} from './utils/exportWorksheet';

const STORAGE_KEY = 'paravoli_saved_notebook_v1';

function loadSavedNotebook(): SavedEquationItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [equation, setEquation] = useState('x² - 5x + 6 = 0');
  const [savedItems, setSavedItems] = useState<SavedEquationItem[]>(() =>
    loadSavedNotebook()
  );
  const [justSaved, setJustSaved] = useState(false);
  const graphSvgRef = useRef<SVGSVGElement | null>(null);

  const solution = useMemo(() => solveQuadraticEquation(equation), [equation]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedItems));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [savedItems]);

  const handleSaveToNotebook = () => {
    if (solution.status === 'error') return;
    const now = new Date();
    const formattedDate = now.toLocaleDateString('el-GR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    const newItem: SavedEquationItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      equation: equation.trim(),
      canonical: solution.canonicalEquation,
      summary: solution.summaryText,
      savedAt: formattedDate,
    };

    setSavedItems((prev) => {
      const withoutDup = prev.filter((it) => it.equation !== newItem.equation);
      return [newItem, ...withoutDup].slice(0, 24);
    });

    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);
  };

  const handlePrint = () => {
    window.print();
  };

  const isQuadratic = solution.status === 'quadratic';

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-[#162032]">
      {/* Top Navigation Bar — Strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Παραβολή
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Κύρια πλοήγηση"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#solver"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Επίλυση
            </a>
            <a
              href="#graph-stage"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Γράφημα
            </a>
            <a
              href="#visual-guides"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Οδηγός Σχημάτων
            </a>
            <a
              href="#notebook"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Τετράδιο
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-700 rounded-xl hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Εκτύπωση
            </button>
          </div>
        </div>
      </header>

      {/* Print-Only Formal Worksheet Header */}
      <div className="hidden print-only border-b-2 border-blue-700 pb-3 mb-5 px-2">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Φύλλο Εργασίας — Δευτεροβάθμια Εξίσωση
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Αναλυτική επίλυση, διακρίνουσα και γραφική παράσταση παραβολής
            </p>
          </div>
          <div className="text-right font-mono-tabular">
            <div className="text-base font-bold text-blue-800">{equation}</div>
            {solution.canonicalEquation && (
              <div className="text-xs text-slate-600">
                Κανονική μορφή: {solution.canonicalEquation}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7">
        {/* Compact Intro Header */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-slate-500">
              Μαθηματικά Α&apos; Γυμνασίου · Παρενθέσεις · Κλάσματα · Παραβολή
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
              Επίλυση Δευτεροβάθμιας Εξίσωσης βήμα προς βήμα
            </h1>
          </div>
          <p className="text-sm text-slate-600 max-w-md">
            Υπολόγισε τη διακρίνουσα <span className="font-math italic font-semibold">Δ</span>,
            βρες τις ρίζες, την κορυφή και τον άξονα συμμετρίας και δες την παραβολή να σχηματίζεται
            μπροστά σου.
          </p>
        </section>

        {/* Equation Input Panel */}
        <EquationInputPanel
          equation={equation}
          onChangeEquation={setEquation}
          errorMessage={solution.status === 'error' ? solution.errorMessage : undefined}
        />

        {/* 4-Column Key Results Strip */}
        {isQuadratic && (
          <section
            aria-label="Σύνοψη αποτελεσμάτων"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print-break-avoid"
          >
            {/* Card 1: Discriminant */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 print-card">
              <div className="text-xs font-medium text-slate-500">
                Διακρίνουσα (Δ = b² − 4ac)
              </div>
              <div className="mt-1.5 text-xl font-mono-tabular font-bold text-slate-900">
                Δ = {formatFraction(solution.discriminant)}
              </div>
              <div
                className={`mt-1 text-xs font-semibold ${
                  solution.discriminantSign === 'positive'
                    ? 'text-emerald-700'
                    : solution.discriminantSign === 'zero'
                    ? 'text-amber-700'
                    : 'text-red-700'
                }`}
              >
                {solution.discriminantSign === 'positive'
                  ? 'Δ > 0 · Δύο άνισες ρίζες'
                  : solution.discriminantSign === 'zero'
                  ? 'Δ = 0 · Μία διπλή ρίζα'
                  : 'Δ < 0 · Καμία πραγματική ρίζα'}
              </div>
            </div>

            {/* Card 2: Roots */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 print-card">
              <div className="text-xs font-medium text-slate-500">
                ● Ρίζες Εξίσωσης (τομές άξονα x)
              </div>
              <div className="mt-1.5 text-lg font-mono-tabular font-bold text-emerald-800 break-words">
                {solution.roots.length === 0
                  ? 'Καμία (x ∈ ∅)'
                  : solution.roots.length === 1
                  ? `x₁ = x₂ = ${solution.roots[0].exact}`
                  : `x₁ = ${solution.roots[0].exact},  x₂ = ${solution.roots[1].exact}`}
              </div>
              <div className="mt-1 text-xs text-slate-500 font-mono-tabular">
                {solution.roots.length === 0
                  ? 'Η καμπύλη δεν τέμνει τον άξονα x'
                  : solution.roots.some((r) => !r.isRational)
                  ? `Προσέγγιση: ${solution.roots.map((r) => `≈ ${r.decimalText}`).join(' · ')}`
                  : `Συντελεστές: a=${formatFraction(solution.a)}, b=${formatFraction(solution.b)}, c=${formatFraction(solution.c)}`}
              </div>
            </div>

            {/* Card 3: Vertex */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 print-card">
              <div className="text-xs font-medium text-slate-500">
                ◆ Κορυφή Παραβολής (K)
              </div>
              <div className="mt-1.5 text-xl font-mono-tabular font-bold text-amber-800">
                K({solution.vertex?.xText}, {solution.vertex?.yText})
              </div>
              <div className="mt-1 text-xs text-slate-600">
                {solution.opensUpward
                  ? 'Ελάχιστο σημείο (ανοίγει προς τα πάνω ∪)'
                  : 'Μέγιστο σημείο (ανοίγει προς τα κάτω ∩)'}
              </div>
            </div>

            {/* Card 4: Axis of Symmetry */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 print-card">
              <div className="text-xs font-medium text-slate-500">
                ┆ Άξονας Συμμετρίας
              </div>
              <div className="mt-1.5 text-xl font-mono-tabular font-bold text-slate-900">
                x = {solution.axisOfSymmetry?.xText}
              </div>
              <div className="mt-1 text-xs text-slate-500 font-mono-tabular">
                Τομή άξονα y: (0, {solution.yIntercept?.yText})
              </div>
            </div>
          </section>
        )}

        {/* Two-Zone Sandbox Stage: Graph + Export Bar (Left) & Step-by-Step Solution (Right) */}
        <section
          id="graph-stage"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          {/* Left Zone: Interactive Graph + Save/Export Action Strip */}
          <div className="lg:col-span-7 space-y-4">
            <ParabolaGraph solution={solution} svgRef={graphSvgRef} />

            {/* Save & Export Actions Bar */}
            {solution.status !== 'error' && (
              <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
                <div className="text-xs font-semibold text-slate-600">
                  Αποθήκευση &amp; Εκτύπωση βημάτων:
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveToNotebook}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      justSaved
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {justSaved ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5" />
                        Αποθηκεύτηκε!
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        Στο Τετράδιο
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadHtmlWorksheet(solution, graphSvgRef.current)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    Φύλλο (.html)
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadTextSteps(solution)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Κείμενο (.txt)
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadGraphSvg(graphSvgRef.current)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Γράφημα (.svg)
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Εκτύπωση
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Zone: Step-by-Step Solution Deck */}
          <div className="lg:col-span-5">
            <SolutionStepsPanel solution={solution} />
          </div>
        </section>

        {/* Visual Comprehension Guides & Real-World Illustrations */}
        <VisualGuides solution={solution} />

        {/* Saved Student Notebook */}
        <SavedNotebook
          items={savedItems}
          onLoad={(eq) => {
            setEquation(eq);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onDelete={(id) => setSavedItems((prev) => prev.filter((item) => item.id !== id))}
          onClearAll={() => setSavedItems([])}
        />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Παραβολή · Διαδραστικός οδηγός δευτεροβάθμιων εξισώσεων για μαθητές Α&apos; Γυμνασίου</span>
          <span>Υποστήριξη παρενθέσεων, κλασμάτων, γραφικής παράστασης και εκτύπωσης</span>
        </div>
      </footer>
    </div>
  );
}
