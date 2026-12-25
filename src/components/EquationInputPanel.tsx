import React, { useRef, useState } from 'react';
import { Delete, Eraser, RotateCcw, SlidersHorizontal, Type } from 'lucide-react';
import {
  formatPolynomial,
  parseSimpleFractionInput,
} from '../math/fraction';
import { PRESET_EXAMPLES } from '../math/solver';

interface EquationInputPanelProps {
  equation: string;
  onChangeEquation: (eq: string) => void;
  errorMessage?: string;
}

const MATH_KEYS = [
  { label: 'x²', insert: 'x²' },
  { label: 'x', insert: 'x' },
  { label: '(', insert: '(' },
  { label: ')', insert: ')' },
  { label: '²', insert: '²' },
  { label: '/', insert: '/' },
  { label: '+', insert: ' + ' },
  { label: '−', insert: ' - ' },
  { label: '=', insert: ' = ' },
];

export const EquationInputPanel: React.FC<EquationInputPanelProps> = ({
  equation,
  onChangeEquation,
  errorMessage,
}) => {
  const [inputMode, setInputMode] = useState<'free' | 'sliders'>('free');
  const [coeffA, setCoeffA] = useState('1');
  const [coeffB, setCoeffB] = useState('-5');
  const [coeffC, setCoeffC] = useState('6');
  const [coeffError, setCoeffError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const applyCoefficients = (nextA: string, nextB: string, nextC: string) => {
    setCoeffA(nextA);
    setCoeffB(nextB);
    setCoeffC(nextC);
    try {
      const fa = parseSimpleFractionInput(nextA);
      const fb = parseSimpleFractionInput(nextB);
      const fc = parseSimpleFractionInput(nextC);
      setCoeffError(null);
      const poly = formatPolynomial(fa, fb, fc);
      onChangeEquation(`${poly} = 0`);
    } catch (err) {
      setCoeffError(err instanceof Error ? err.message : 'Μη έγκυρη τιμή συντελεστή.');
    }
  };

  const handleInsertSymbol = (symbol: string) => {
    const el = inputRef.current;
    if (!el) {
      onChangeEquation(equation + symbol);
      return;
    }
    const start = el.selectionStart ?? equation.length;
    const end = el.selectionEnd ?? equation.length;
    const next = equation.slice(0, start) + symbol + equation.slice(end);
    onChangeEquation(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + symbol.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleBackspace = () => {
    const el = inputRef.current;
    if (!el) {
      onChangeEquation(equation.slice(0, -1));
      return;
    }
    const start = el.selectionStart ?? equation.length;
    const end = el.selectionEnd ?? equation.length;
    if (start !== end) {
      const next = equation.slice(0, start) + equation.slice(end);
      onChangeEquation(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start, start);
      });
    } else if (start > 0) {
      const next = equation.slice(0, start - 1) + equation.slice(start);
      onChangeEquation(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start - 1, start - 1);
      });
    }
  };

  const parseSliderVal = (val: string, fallback: number): number => {
    try {
      const f = parseSimpleFractionInput(val);
      const n = Number(f.n) / Number(f.d);
      if (Number.isFinite(n)) return Math.max(-10, Math.min(10, n));
    } catch {
      // ignore while typing
    }
    return fallback;
  };

  return (
    <section
      id="solver"
      className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 print-card no-print"
    >
      {/* Top Row: Heading + Segmented Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Είσοδος Δευτεροβάθμιας Εξίσωσης</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Γράψε ελεύθερα την εξίσωση (με παρενθέσεις ή κλάσματα) ή δοκίμασε ζωντανά τους συντελεστές{' '}
            <span className="font-math italic font-semibold">a, b, c</span>.
          </p>
        </div>

        {/* Segmented Control */}
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start shrink-0"
          role="tablist"
          aria-label="Τρόπος εισαγωγής εξίσωσης"
        >
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === 'free'}
            onClick={() => setInputMode('free')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              inputMode === 'free'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            Ελεύθερη Εξίσωση
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === 'sliders'}
            onClick={() => {
              setInputMode('sliders');
              applyCoefficients(coeffA, coeffB, coeffC);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              inputMode === 'sliders'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Συντελεστές a, b, c
          </button>
        </div>
      </div>

      {/* Mode 1: Free Equation Input + Math Keypad */}
      {inputMode === 'free' ? (
        <div className="mt-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <label htmlFor="equation-input" className="sr-only">
                Δευτεροβάθμια εξίσωση
              </label>
              <input
                ref={inputRef}
                id="equation-input"
                type="text"
                value={equation}
                onChange={(e) => onChangeEquation(e.target.value)}
                placeholder="π.χ. 2(x - 1)² = 8  ή  x²/2 - 3x/2 + 1 = 0"
                autoComplete="off"
                spellCheck={false}
                className={`w-full px-4 py-3.5 rounded-xl border text-lg font-mono-tabular font-semibold text-slate-900 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 transition-colors ${
                  errorMessage
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100'
                }`}
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleBackspace}
                title="Διαγραφή τελευταίου χαρακτήρα"
                aria-label="Διαγραφή τελευταίου χαρακτήρα"
                className="inline-flex items-center justify-center h-[54px] px-3.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <Delete className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onChangeEquation('')}
                className="inline-flex items-center gap-1.5 h-[54px] px-4 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Eraser className="w-4 h-4" />
                Καθαρισμός
              </button>
            </div>
          </div>

          {/* Math Symbols Keypad */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 mr-1">Μαθηματικά σύμβολα:</span>
            {MATH_KEYS.map((key) => (
              <button
                key={key.label}
                type="button"
                onClick={() => handleInsertSymbol(key.insert)}
                className="min-w-[42px] h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-800 text-sm font-mono-tabular font-semibold text-slate-800 transition-colors cursor-pointer"
              >
                {key.label}
              </button>
            ))}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-800"
            >
              <span className="font-semibold">Έλεγξε την εξίσωση: </span>
              {errorMessage}
            </div>
          )}
        </div>
      ) : (
        /* Mode 2: Interactive Sliders & Fraction Inputs for a, b, c */
        <div className="mt-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Coefficient a */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <label htmlFor="coeff-a" className="text-sm font-semibold text-slate-900">
                  Συντελεστής <span className="font-math italic text-blue-700">a</span> (του x²)
                </label>
                <input
                  id="coeff-a"
                  type="text"
                  value={coeffA}
                  onChange={(e) => applyCoefficients(e.target.value, coeffB, coeffC)}
                  className="w-20 px-2.5 py-1.5 text-right font-mono-tabular font-semibold text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <input
                type="range"
                min={-6}
                max={6}
                step={0.5}
                value={parseSliderVal(coeffA, 1)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  const str = Number.isInteger(v) ? String(v) : `${Math.round(v * 2)}/2`;
                  applyCoefficients(str, coeffB, coeffC);
                }}
                aria-label="Ρυθμιστής συντελεστή a"
                className="w-full accent-blue-700 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono-tabular text-slate-500 mt-1">
                <span>−6</span>
                <span>0</span>
                <span>+6</span>
              </div>
            </div>

            {/* Coefficient b */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <label htmlFor="coeff-b" className="text-sm font-semibold text-slate-900">
                  Συντελεστής <span className="font-math italic text-blue-700">b</span> (του x)
                </label>
                <input
                  id="coeff-b"
                  type="text"
                  value={coeffB}
                  onChange={(e) => applyCoefficients(coeffA, e.target.value, coeffC)}
                  className="w-20 px-2.5 py-1.5 text-right font-mono-tabular font-semibold text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <input
                type="range"
                min={-10}
                max={10}
                step={0.5}
                value={parseSliderVal(coeffB, -5)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  const str = Number.isInteger(v) ? String(v) : `${Math.round(v * 2)}/2`;
                  applyCoefficients(coeffA, str, coeffC);
                }}
                aria-label="Ρυθμιστής συντελεστή b"
                className="w-full accent-blue-700 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono-tabular text-slate-500 mt-1">
                <span>−10</span>
                <span>0</span>
                <span>+10</span>
              </div>
            </div>

            {/* Coefficient c */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <label htmlFor="coeff-c" className="text-sm font-semibold text-slate-900">
                  Σταθερός όρος <span className="font-math italic text-blue-700">c</span>
                </label>
                <input
                  id="coeff-c"
                  type="text"
                  value={coeffC}
                  onChange={(e) => applyCoefficients(coeffA, coeffB, e.target.value)}
                  className="w-20 px-2.5 py-1.5 text-right font-mono-tabular font-semibold text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <input
                type="range"
                min={-10}
                max={10}
                step={0.5}
                value={parseSliderVal(coeffC, 6)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  const str = Number.isInteger(v) ? String(v) : `${Math.round(v * 2)}/2`;
                  applyCoefficients(coeffA, coeffB, str);
                }}
                aria-label="Ρυθμιστής σταθερού όρου c"
                className="w-full accent-blue-700 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono-tabular text-slate-500 mt-1">
                <span>−10</span>
                <span>0</span>
                <span>+10</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <span>
              Μπορείς να γράψεις και κλάσματα μέσα στα πεδία (π.χ. <span className="font-mono-tabular font-semibold">1/2</span> ή{' '}
              <span className="font-mono-tabular font-semibold">-3/4</span>).
            </span>
            <button
              type="button"
              onClick={() => applyCoefficients('1', '-5', '6')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Επαναφορά (1, −5, 6)
            </button>
          </div>

          {coeffError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
              {coeffError}
            </div>
          )}
        </div>
      )}

      {/* Ready-Made Student Examples */}
      <div className="mt-5 pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-semibold text-slate-600">
            Έτοιμα παραδείγματα για εξάσκηση:
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {PRESET_EXAMPLES.map((ex) => {
            const isActive = equation.trim() === ex.equation;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => {
                  setInputMode('free');
                  onChangeEquation(ex.equation);
                }}
                className={`text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blue-50/80 border-blue-400 text-blue-950'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="text-sm font-mono-tabular font-semibold truncate">{ex.label}</div>
                <div className="text-xs text-slate-500 mt-0.5 truncate">{ex.category}</div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
