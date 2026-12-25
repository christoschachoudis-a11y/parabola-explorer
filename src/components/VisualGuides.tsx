import React, { useState } from 'react';
import { QuadraticSolution } from '../math/solver';

interface VisualGuidesProps {
  solution: QuadraticSolution;
}

const REAL_WORLD_CARDS = [
  {
    id: 'bridge',
    orientation: 'up' as const,
    title: 'Κρεμαστή Γέφυρα (a > 0)',
    subtitle: 'Άνοιγμα προς τα πάνω (∪)',
    description:
      'Τα μεγάλα καλώδια μιας κρεμαστής γέφυρας σχηματίζουν παραβολή που ανοίγει προς τα πάνω. Η κορυφή βρίσκεται στο χαμηλότερο σημείο στο κέντρο.',
    image: '/src/assets/images/parabola_bridge_arch_1798103544140.jpg',
    alt: 'Εκπαιδευτική εικόνα κρεμαστής γέφυρας της οποίας το καλώδιο σχηματίζει παραβολή προς τα πάνω',
  },
  {
    id: 'basketball',
    orientation: 'down' as const,
    title: 'Βολή Μπάσκετ (a < 0)',
    subtitle: 'Άνοιγμα προς τα κάτω (∩)',
    description:
      'Όταν πετάς μια μπάλα προς το καλάθι, η τροχιά της είναι παραβολή προς τα κάτω. Η κορυφή είναι το πιο ψηλό σημείο που φτάνει η μπάλα!',
    image: '/src/assets/images/parabola_basketball_arc_1798103546538.jpg',
    alt: 'Εκπαιδευτική εικόνα βολής μπάσκετ με παραβολική τροχιά και επισημασμένη κορυφή',
  },
  {
    id: 'fountain',
    orientation: 'down' as const,
    title: 'Σιντριβάνι Πάρκου (a < 0)',
    subtitle: 'Συμμετρική καμπύλη νερού',
    description:
      'Ο πίδακας του νερού ανεβαίνει και κατεβαίνει με απόλυτη συμμετρία γύρω από τον κατακόρυφο άξονα συμμετρίας που περνά από την κορυφή.',
    image: '/src/assets/images/parabola_fountain_water_1798103547569.jpg',
    alt: 'Εκπαιδευτική εικόνα σιντριβανιού πάρκου με συμμετρική παραβολική τροχιά νερού',
  },
];

export const VisualGuides: React.FC<VisualGuidesProps> = ({ solution }) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const isQuad = solution.status === 'quadratic';
  const opensUp = isQuad ? solution.opensUpward : undefined;
  const discSign = isQuad ? solution.discriminantSign : undefined;

  return (
    <section id="visual-guides" className="space-y-8 print-break-avoid">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-medium text-blue-700">Οπτικός Οδηγός Κατανόησης</p>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Απλά Σχήματα &amp; Παραβολές στη Ζωή μας
          </h2>
        </div>
        <p className="text-sm text-slate-600 max-w-md">
          Τα παρακάτω σχήματα τονίζουν αυτόματα την περίπτωση που αντιστοιχεί στη δική σου εξίσωση.
        </p>
      </div>

      {/* Part 1: Dynamic Math Schematics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Schematic 1: Opening Direction (a > 0 vs a < 0) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between print-card">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              1. Πώς «κοιτάζει» η παραβολή;
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Το πρόσημο του συντελεστή <span className="font-math italic font-semibold">a</span>{' '}
              αποφασίζει αν η καμπύλη μοιάζει με χαμόγελο ή με καμάρα.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-5">
            {/* a > 0 */}
            <div
              className={`rounded-xl border p-3 text-center transition-colors ${
                opensUp === true
                  ? 'bg-blue-50/70 border-blue-400'
                  : 'bg-slate-50/60 border-slate-200'
              }`}
            >
              <svg viewBox="0 0 120 84" className="w-full h-20 mx-auto" aria-hidden="true">
                <line x1="12" y1="68" x2="108" y2="68" stroke="#CBD5E1" strokeWidth="1.2" />
                <line x1="60" y1="10" x2="60" y2="76" stroke="#D97706" strokeWidth="1.4" strokeDasharray="3 3" />
                <path
                  d="M 22 18 Q 60 104 98 18"
                  fill="none"
                  stroke={opensUp === true ? '#1D4ED8' : '#475569'}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <polygon points="60,55 65,60 60,65 55,60" fill="#D97706" />
              </svg>
              <p className="text-xs font-bold text-slate-900 mt-1 font-mono-tabular">a &gt; 0 (∪)</p>
              <p className="text-xs text-slate-600 mt-0.5">Προς τα πάνω · Ελάχιστο</p>
              {opensUp === true && (
                <p className="text-xs font-semibold text-blue-700 mt-1">✓ Η εξίσωσή σου</p>
              )}
            </div>

            {/* a < 0 */}
            <div
              className={`rounded-xl border p-3 text-center transition-colors ${
                opensUp === false
                  ? 'bg-blue-50/70 border-blue-400'
                  : 'bg-slate-50/60 border-slate-200'
              }`}
            >
              <svg viewBox="0 0 120 84" className="w-full h-20 mx-auto" aria-hidden="true">
                <line x1="12" y1="68" x2="108" y2="68" stroke="#CBD5E1" strokeWidth="1.2" />
                <line x1="60" y1="10" x2="60" y2="76" stroke="#D97706" strokeWidth="1.4" strokeDasharray="3 3" />
                <path
                  d="M 22 70 Q 60 -16 98 70"
                  fill="none"
                  stroke={opensUp === false ? '#1D4ED8' : '#475569'}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <polygon points="60,22 65,27 60,32 55,27" fill="#D97706" />
              </svg>
              <p className="text-xs font-bold text-slate-900 mt-1 font-mono-tabular">a &lt; 0 (∩)</p>
              <p className="text-xs text-slate-600 mt-0.5">Προς τα κάτω · Μέγιστο</p>
              {opensUp === false && (
                <p className="text-xs font-semibold text-blue-700 mt-1">✓ Η εξίσωσή σου</p>
              )}
            </div>
          </div>
        </div>

        {/* Schematic 2: Discriminant Cases */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between print-card">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              2. Οι 3 περιπτώσεις της Διακρίνουσας (Δ)
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Η διακρίνουσα δείχνει πόσες φορές η παραβολή κόβει τον οριζόντιο άξονα{' '}
              <span className="font-math italic font-semibold">x</span>.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 mt-5">
            {/* Δ > 0 */}
            <div
              className={`rounded-xl border p-2.5 text-center transition-colors ${
                discSign === 'positive'
                  ? 'bg-emerald-50/70 border-emerald-400'
                  : 'bg-slate-50/60 border-slate-200'
              }`}
            >
              <svg viewBox="0 0 90 76" className="w-full h-16 mx-auto" aria-hidden="true">
                <line x1="6" y1="50" x2="84" y2="50" stroke="#475569" strokeWidth="1.4" />
                <path d="M 16 14 Q 45 96 74 14" fill="none" stroke="#1D4ED8" strokeWidth="2.4" />
                <circle cx="32" cy="50" r="4" fill="#059669" stroke="#FFFFFF" strokeWidth="1.2" />
                <circle cx="58" cy="50" r="4" fill="#059669" stroke="#FFFFFF" strokeWidth="1.2" />
              </svg>
              <p className="text-xs font-bold text-emerald-800 font-mono-tabular">Δ &gt; 0</p>
              <p className="text-[11px] text-slate-600">2 ρίζες</p>
              {discSign === 'positive' && (
                <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">✓ Ενεργό</p>
              )}
            </div>

            {/* Δ = 0 */}
            <div
              className={`rounded-xl border p-2.5 text-center transition-colors ${
                discSign === 'zero'
                  ? 'bg-amber-50/80 border-amber-400'
                  : 'bg-slate-50/60 border-slate-200'
              }`}
            >
              <svg viewBox="0 0 90 76" className="w-full h-16 mx-auto" aria-hidden="true">
                <line x1="6" y1="56" x2="84" y2="56" stroke="#475569" strokeWidth="1.4" />
                <path d="M 16 14 Q 45 98 74 14" fill="none" stroke="#1D4ED8" strokeWidth="2.4" />
                <circle cx="45" cy="56" r="4.2" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.2" />
              </svg>
              <p className="text-xs font-bold text-amber-800 font-mono-tabular">Δ = 0</p>
              <p className="text-[11px] text-slate-600">1 διπλή</p>
              {discSign === 'zero' && (
                <p className="text-[11px] font-semibold text-amber-800 mt-0.5">✓ Ενεργό</p>
              )}
            </div>

            {/* Δ < 0 */}
            <div
              className={`rounded-xl border p-2.5 text-center transition-colors ${
                discSign === 'negative'
                  ? 'bg-red-50/70 border-red-300'
                  : 'bg-slate-50/60 border-slate-200'
              }`}
            >
              <svg viewBox="0 0 90 76" className="w-full h-16 mx-auto" aria-hidden="true">
                <line x1="6" y1="62" x2="84" y2="62" stroke="#475569" strokeWidth="1.4" />
                <path d="M 16 10 Q 45 78 74 10" fill="none" stroke="#DC2626" strokeWidth="2.4" />
              </svg>
              <p className="text-xs font-bold text-red-700 font-mono-tabular">Δ &lt; 0</p>
              <p className="text-[11px] text-slate-600">0 ρίζες</p>
              {discSign === 'negative' && (
                <p className="text-[11px] font-semibold text-red-700 mt-0.5">✓ Ενεργό</p>
              )}
            </div>
          </div>
        </div>

        {/* Schematic 3: Anatomy of a Parabola */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between print-card">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              3. Ανατομία &amp; Καθρέφτης Συμμετρίας
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Αν διπλώσεις το γράφημα πάνω στον άξονα συμμετρίας, οι δύο πλευρές της παραβολής
              ταυτίζονται ακριβώς!
            </p>
          </div>

          <div className="mt-4 rounded-xl bg-slate-50/80 border border-slate-200 p-3">
            <svg viewBox="0 0 260 116" className="w-full h-28" aria-label="Σχήμα ανατομίας παραβολής">
              {/* x-axis */}
              <line x1="16" y1="68" x2="244" y2="68" stroke="#64748B" strokeWidth="1.4" />
              <text x="247" y="72" fontSize="11" fill="#475569" fontStyle="italic" fontFamily="Lora, serif">x</text>
              {/* Symmetry Axis */}
              <line x1="130" y1="10" x2="130" y2="108" stroke="#D97706" strokeWidth="1.8" strokeDasharray="5 4" />
              <text x="136" y="20" fontSize="10" fontWeight="600" fill="#92400E" fontFamily="IBM Plex Sans, sans-serif">
                Άξονας συμμετρίας
              </text>
              {/* Curve */}
              <path d="M 55 18 Q 130 174 205 18" fill="none" stroke="#1D4ED8" strokeWidth="2.8" strokeLinecap="round" />
              {/* Equal distance arrows */}
              <line x1="87" y1="54" x2="127" y2="54" stroke="#059669" strokeWidth="1.2" strokeDasharray="2 2" />
              <line x1="133" y1="54" x2="173" y2="54" stroke="#059669" strokeWidth="1.2" strokeDasharray="2 2" />
              <text x="107" y="49" textAnchor="middle" fontSize="9.5" fill="#065F46" fontWeight="600">ίση</text>
              <text x="153" y="49" textAnchor="middle" fontSize="9.5" fill="#065F46" fontWeight="600">ίση</text>
              {/* Roots */}
              <circle cx="87" cy="68" r="4.5" fill="#059669" stroke="#FFF" strokeWidth="1.4" />
              <circle cx="173" cy="68" r="4.5" fill="#059669" stroke="#FFF" strokeWidth="1.4" />
              <text x="72" y="84" textAnchor="middle" fontSize="10" fontWeight="600" fill="#065F46">Ρίζα x₁</text>
              <text x="190" y="84" textAnchor="middle" fontSize="10" fontWeight="600" fill="#065F46">Ρίζα x₂</text>
              {/* Vertex */}
              <polygon points="130,89 136,95 130,101 124,95" fill="#D97706" stroke="#FFF" strokeWidth="1.4" />
              <text x="130" y="113" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400E">
                Κορυφή K
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* Part 2: Real-world Parabola Illustrations */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 no-print">
        {REAL_WORLD_CARDS.map((card) => {
          const matchesCurrent =
            (opensUp === true && card.orientation === 'up') ||
            (opensUp === false && card.orientation === 'down');

          return (
            <article
              key={card.id}
              className={`bg-white rounded-2xl overflow-hidden border transition-colors ${
                matchesCurrent ? 'border-blue-300 ring-1 ring-blue-100' : 'border-slate-200'
              }`}
            >
              <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                {failedImages[card.id] ? (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 text-slate-600 p-4 text-center">
                    <span className="text-sm font-semibold">{card.title}</span>
                    <span className="text-xs text-slate-500 mt-1">{card.subtitle}</span>
                  </div>
                ) : (
                  <img
                    src={card.image}
                    alt={card.alt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [card.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{card.subtitle}</span>
                  {matchesCurrent && (
                    <span className="font-semibold text-blue-700">Ίδιο σχήμα με τη δική σου</span>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1">{card.title}</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{card.description}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
