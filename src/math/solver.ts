import {
  Fraction,
  ONE,
  ZERO,
  addFrac,
  divFrac,
  formatDecimal,
  formatFraction,
  formatPolynomial,
  formatRadicalExpression,
  formatSubstitution,
  isInteger,
  isNegative,
  isPositive,
  isZero,
  lcmList,
  makeFraction,
  mulFrac,
  negFrac,
  powFrac,
  simplifySqrt,
  subFrac,
  toNumber,
} from './fraction';
import { ParsedEquation, parseEquationString } from './parser';

export interface StepLine {
  label?: string;
  math: string;
  note?: string;
  emphasis?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
}

export interface SolutionStep {
  id: string;
  stepNumber: number;
  title: string;
  hint: string;
  lines: StepLine[];
}

export interface RootResult {
  label: string;
  exact: string;
  numeric: number;
  decimalText: string;
  isRational: boolean;
  fraction?: Fraction;
}

export interface ClearedForm {
  lcm: bigint;
  a: Fraction;
  b: Fraction;
  c: Fraction;
}

export interface QuadraticSolution {
  status: 'quadratic' | 'linear' | 'identity' | 'contradiction' | 'error';
  errorMessage?: string;
  originalInput: string;
  canonicalEquation: string;
  // True coefficients of y = ax² + bx + c (from LHS - RHS = 0)
  a: Fraction;
  b: Fraction;
  c: Fraction;
  aNum: number;
  bNum: number;
  cNum: number;
  // Integer-cleared form (if fractions existed) used to make solving easy
  clearedForm?: ClearedForm;
  // Discriminant (computed from solving form, which is integer-cleared if fractions existed)
  solvingA: Fraction;
  solvingB: Fraction;
  solvingC: Fraction;
  discriminant: Fraction;
  discriminantNum: number;
  discriminantSign: 'positive' | 'zero' | 'negative';
  roots: RootResult[];
  vertex?: {
    x: Fraction;
    y: Fraction;
    xNum: number;
    yNum: number;
    xText: string;
    yText: string;
  };
  axisOfSymmetry?: {
    x: Fraction;
    xNum: number;
    xText: string;
  };
  yIntercept?: {
    y: Fraction;
    yNum: number;
    yText: string;
  };
  opensUpward?: boolean;
  hasParentheses: boolean;
  hasFractions: boolean;
  steps: SolutionStep[];
  summaryText: string;
}

function formatPolyFromArray(poly: Fraction[]): string {
  const c = poly[0] ?? ZERO;
  const b = poly[1] ?? ZERO;
  const a = poly[2] ?? ZERO;
  return formatPolynomial(a, b, c);
}

function makeErrorSolution(originalInput: string, errorMessage: string): QuadraticSolution {
  return {
    status: 'error',
    errorMessage,
    originalInput,
    canonicalEquation: '',
    a: ZERO,
    b: ZERO,
    c: ZERO,
    aNum: 0,
    bNum: 0,
    cNum: 0,
    solvingA: ZERO,
    solvingB: ZERO,
    solvingC: ZERO,
    discriminant: ZERO,
    discriminantNum: 0,
    discriminantSign: 'zero',
    roots: [],
    hasParentheses: false,
    hasFractions: false,
    steps: [],
    summaryText: errorMessage,
  };
}

export function solveQuadraticEquation(rawInput: string): QuadraticSolution {
  let parsed: ParsedEquation;
  try {
    parsed = parseEquationString(rawInput);
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : 'Δεν ήταν δυνατή η ανάγνωση της εξίσωσης. Έλεγξε τη σύνταξη.';
    return makeErrorSolution(rawInput, msg);
  }

  if (parsed.degree > 2) {
    return makeErrorSolution(
      rawInput,
      `Η εξίσωση που έγραψες είναι βαθμού ${parsed.degree} (έχει x^${parsed.degree}). Αυτή η εφαρμογή λύνει δευτεροβάθμιες εξισώσεις (μέγιστη δύναμη το x²).`
    );
  }

  const c = parsed.combinedPoly[0] ?? ZERO;
  const b = parsed.combinedPoly[1] ?? ZERO;
  const a = parsed.combinedPoly[2] ?? ZERO;

  const canonicalPolyStr = formatPolynomial(a, b, c);
  const canonicalEquation = `${canonicalPolyStr} = 0`;

  // Edge case: a = 0 (not quadratic)
  if (isZero(a)) {
    if (isZero(b)) {
      if (isZero(c)) {
        return {
          status: 'identity',
          originalInput: rawInput,
          canonicalEquation: '0 = 0',
          a,
          b,
          c,
          aNum: 0,
          bNum: 0,
          cNum: 0,
          solvingA: a,
          solvingB: b,
          solvingC: c,
          discriminant: ZERO,
          discriminantNum: 0,
          discriminantSign: 'zero',
          roots: [],
          hasParentheses: parsed.hasParentheses,
          hasFractions: parsed.hasFractions,
          steps: [
            {
              id: 'identity',
              stepNumber: 1,
              title: 'Ταυτότητα (Αόριστη Εξίσωση)',
              hint: 'Όλοι οι όροι απαλείφθηκαν και έμεινε 0 = 0, που ισχύει για κάθε αριθμό x!',
              lines: [
                { label: 'Απλοποίηση', math: '0 = 0', emphasis: 'success' },
                { label: 'Συμπέρασμα', math: 'Ισχύει για κάθε x ∈ ℝ', emphasis: 'primary' },
              ],
            },
          ],
          summaryText: 'Η εξίσωση είναι ταυτότητα: ισχύει για κάθε πραγματικό αριθμό x.',
        };
      }
      return {
        status: 'contradiction',
        originalInput: rawInput,
        canonicalEquation,
        a,
        b,
        c,
        aNum: 0,
        bNum: 0,
        cNum: toNumber(c),
        solvingA: a,
        solvingB: b,
        solvingC: c,
        discriminant: ZERO,
        discriminantNum: 0,
        discriminantSign: 'negative',
        roots: [],
        hasParentheses: parsed.hasParentheses,
        hasFractions: parsed.hasFractions,
        steps: [
          {
            id: 'contradiction',
            stepNumber: 1,
            title: 'Αδύνατη Εξίσωση',
            hint: 'Ο άγνωστος x απαλείφθηκε και προέκυψε μια ψευδής ισότητα.',
            lines: [
              { label: 'Απλοποίηση', math: `${formatFraction(c)} = 0 (Αδύνατο)`, emphasis: 'danger' },
            ],
          },
        ],
        summaryText: 'Η εξίσωση είναι αδύνατη — δεν έχει καμία λύση.',
      };
    }

    // Linear equation bx + c = 0
    const rootFrac = divFrac(negFrac(c), b);
    const rootNum = toNumber(rootFrac);
    const rootRes: RootResult = {
      label: 'x',
      exact: formatFraction(rootFrac),
      numeric: rootNum,
      decimalText: formatDecimal(rootNum, 3),
      isRational: true,
      fraction: rootFrac,
    };

    return {
      status: 'linear',
      originalInput: rawInput,
      canonicalEquation,
      a,
      b,
      c,
      aNum: 0,
      bNum: toNumber(b),
      cNum: toNumber(c),
      solvingA: a,
      solvingB: b,
      solvingC: c,
      discriminant: ZERO,
      discriminantNum: 0,
      discriminantSign: 'zero',
      roots: [rootRes],
      yIntercept: {
        y: c,
        yNum: toNumber(c),
        yText: formatFraction(c),
      },
      hasParentheses: parsed.hasParentheses,
      hasFractions: parsed.hasFractions,
      steps: [
        {
          id: 'linear-notice',
          stepNumber: 1,
          title: 'Πρωτοβάθμια Εξίσωση (a = 0)',
          hint: 'Επειδή δεν υπάρχει όρος με x², η εξίσωση είναι 1ου βαθμού και λύνεται απλά με μεταφορά όρων!',
          lines: [
            { label: 'Απλοποιημένη μορφή', math: canonicalEquation },
            { label: 'Χωρισμός γνωστών από αγνώστους', math: `${formatPolynomial(ZERO, b, ZERO)} = ${formatFraction(negFrac(c))}` },
            {
              label: 'Διαίρεση με τον συντελεστή του x',
              math: `x = ${formatFraction(rootFrac)}${!isInteger(rootFrac) ? ` ≈ ${formatDecimal(rootNum, 2)}` : ''}`,
              emphasis: 'success',
            },
          ],
        },
      ],
      summaryText: `Επειδή a = 0, η εξίσωση είναι πρωτοβάθμια με μοναδική λύση x = ${formatFraction(rootFrac)}.`,
    };
  }

  // True quadratic equation (a !== 0)
  const steps: SolutionStep[] = [];
  let stepCounter = 1;

  // --- STEP 1: Expand parentheses, move terms, clear denominators (if any) ---
  const step1Lines: StepLine[] = [];
  step1Lines.push({
    label: 'Αρχική εξίσωση',
    math: rawInput.trim().replace(/\*/g, '·'),
  });

  if (parsed.hasParentheses) {
    const lhsExpanded = formatPolyFromArray(parsed.lhsPoly);
    const rhsExpanded = formatPolyFromArray(parsed.rhsPoly);
    step1Lines.push({
      label: 'Κάνουμε τις πράξεις και βγάζουμε τις παρενθέσεις',
      math: `${lhsExpanded} = ${rhsExpanded}`,
      note: 'Εφαρμόζουμε την επιμεριστική ιδιότητα ή την ταυτότητα (α ± β)².',
    });
  }

  if (parsed.hasNonZeroRhs) {
    step1Lines.push({
      label: 'Φέρνουμε όλους τους όρους στο αριστερό μέλος (αλλάζοντας πρόσημα)',
      math: canonicalEquation,
    });
  } else if (!parsed.hasParentheses) {
    step1Lines.push({
      label: 'Κανονική μορφή ax² + bx + c = 0',
      math: canonicalEquation,
    });
  }

  // Check if denominators exist in a, b, c
  const denomLcm = lcmList([a.d, b.d, c.d]);
  let clearedForm: ClearedForm | undefined;
  let solvingA = a;
  let solvingB = b;
  let solvingC = c;

  if (denomLcm > 1n) {
    const multFrac = makeFraction(denomLcm, 1n);
    solvingA = mulFrac(a, multFrac);
    solvingB = mulFrac(b, multFrac);
    solvingC = mulFrac(c, multFrac);
    clearedForm = {
      lcm: denomLcm,
      a: solvingA,
      b: solvingB,
      c: solvingC,
    };

    step1Lines.push({
      label: `Απαλοιφή παρονομαστών (πολλαπλασιάζουμε όλους τους όρους με το ΕΚΠ = ${denomLcm.toString()})`,
      math: `${formatPolynomial(solvingA, solvingB, solvingC)} = 0`,
      note: 'Οι λύσεις (ρίζες) δεν αλλάζουν όταν πολλαπλασιάζουμε και τα δύο μέλη με τον ίδιο μη μηδενικό αριθμό.',
      emphasis: 'primary',
    });
  }

  step1Lines.push({
    label: 'Εντοπίζουμε τους συντελεστές',
    math: `a = ${formatFraction(solvingA)},   b = ${formatFraction(solvingB)},   c = ${formatFraction(solvingC)}`,
    emphasis: 'neutral',
  });

  steps.push({
    id: 'step-canonical',
    stepNumber: stepCounter++,
    title: 'Μετατροπή στην κανονική μορφή (ax² + bx + c = 0)',
    hint: parsed.hasParentheses || denomLcm > 1n
      ? 'Πριν βρούμε τη διακρίνουσα, «καθαρίζουμε» την εξίσωση από παρενθέσεις και κλάσματα.'
      : 'Αναγνωρίζουμε τους αριθμούς a (μπροστά από το x²), b (μπροστά από το x) και c (σταθερός όρος).',
    lines: step1Lines,
  });

  // --- STEP 2: Discriminant Δ = b² - 4ac ---
  const bSquared = powFrac(solvingB, 2);
  const four = makeFraction(4n, 1n);
  const fourAC = mulFrac(mulFrac(four, solvingA), solvingC);
  const discriminant = subFrac(bSquared, fourAC);
  const discriminantNum = toNumber(discriminant);
  const discriminantSign: 'positive' | 'zero' | 'negative' = isPositive(discriminant)
    ? 'positive'
    : isZero(discriminant)
    ? 'zero'
    : 'negative';

  const negFourAC = negFrac(fourAC);
  const midExpr = isNegative(negFourAC)
    ? `${formatFraction(bSquared)} - ${formatFraction(fourAC)}`
    : `${formatFraction(bSquared)} + ${formatFraction(negFourAC)}`;

  const discEmphasis =
    discriminantSign === 'positive'
      ? 'success'
      : discriminantSign === 'zero'
      ? 'warning'
      : 'danger';

  steps.push({
    id: 'step-discriminant',
    stepNumber: stepCounter++,
    title: 'Υπολογισμός της Διακρίνουσας (Δ)',
    hint: 'Προσοχή στα πρόσημα! Βάζουμε πάντα τους αρνητικούς αριθμούς μέσα σε παρενθέσεις όταν τους υψώνουμε στο τετράγωνο.',
    lines: [
      { label: 'Τύπος διακρίνουσας', math: 'Δ = b² - 4·a·c' },
      {
        label: 'Αντικατάσταση των a, b, c',
        math: `Δ = ${formatSubstitution(solvingB)}² - 4 · ${formatSubstitution(solvingA)} · ${formatSubstitution(solvingC)}`,
      },
      {
        label: 'Εκτέλεση πράξεων',
        math: `Δ = ${midExpr}`,
      },
      {
        label: 'Αποτέλεσμα',
        math: `Δ = ${formatFraction(discriminant)}`,
        note:
          discriminantSign === 'positive'
            ? 'Επειδή Δ > 0, η εξίσωση έχει 2 πραγματικές άνισες ρίζες.'
            : discriminantSign === 'zero'
            ? 'Επειδή Δ = 0, η εξίσωση έχει 1 διπλή πραγματική ρίζα.'
            : 'Επειδή Δ < 0, η εξίσωση είναι αδύνατη στους πραγματικούς αριθμούς (ℝ).',
        emphasis: discEmphasis,
      },
    ],
  });

  // --- STEP 3: Roots ---
  const roots: RootResult[] = [];
  const step3Lines: StepLine[] = [];
  const two = makeFraction(2n, 1n);
  const twoA = mulFrac(two, solvingA);
  const negB = negFrac(solvingB);

  if (discriminantSign === 'negative') {
    step3Lines.push({
      label: 'Έλεγχος προσήμου',
      math: `Δ = ${formatFraction(discriminant)} < 0`,
      emphasis: 'danger',
    });
    step3Lines.push({
      label: 'Συμπέρασμα',
      math: 'Δεν υπάρχουν πραγματικές ρίζες (x ∈ ∅)',
      note: 'Κανένας πραγματικός αριθμός στο τετράγωνο δεν βγαίνει αρνητικός, άρα δεν ορίζεται η √Δ στο σύνολο ℝ. Η παραβολή δεν τέμνει καθόλου τον άξονα x.',
      emphasis: 'danger',
    });

    steps.push({
      id: 'step-roots',
      stepNumber: stepCounter++,
      title: 'Εύρεση των Ριζών της Εξίσωσης',
      hint: 'Όταν η διακρίνουσα είναι αρνητική, σταματάμε εδώ — η εξίσωση δεν έχει πραγματικές λύσεις!',
      lines: step3Lines,
    });
  } else if (discriminantSign === 'zero') {
    const doubleRoot = divFrac(negB, twoA);
    const numVal = toNumber(doubleRoot);
    roots.push({
      label: 'x₁ = x₂',
      exact: formatFraction(doubleRoot),
      numeric: numVal,
      decimalText: formatDecimal(numVal, 2),
      isRational: true,
      fraction: doubleRoot,
    });

    step3Lines.push({
      label: 'Τύπος διπλής ρίζας (αφού √Δ = √0 = 0)',
      math: 'x₁ = x₂ = -b / (2a)',
    });
    step3Lines.push({
      label: 'Αντικατάσταση',
      math: `x₁ = x₂ = ${formatFraction(negB)} / ${formatSubstitution(twoA)}`,
    });
    step3Lines.push({
      label: 'Διπλή ρίζα',
      math: `x₁ = x₂ = ${formatFraction(doubleRoot)}${!isInteger(doubleRoot) ? `  (≈ ${formatDecimal(numVal, 2)})` : ''}`,
      note: 'Η παραβολή απλώς ακουμπάει (εφάπτεται) στον άξονα x στην κορυφή της.',
      emphasis: 'warning',
    });

    steps.push({
      id: 'step-roots',
      stepNumber: stepCounter++,
      title: 'Εύρεση της Διπλής Ρίζας',
      hint: 'Όταν Δ = 0, οι δύο ρίζες συμπίπτουν σε έναν μόνο αριθμό — τη διπλή ρίζα!',
      lines: step3Lines,
    });
  } else {
    // Δ > 0
    // sqrt(discriminant) = sqrt(D.n * D.d) / D.d
    const radProduct = discriminant.n * discriminant.d;
    const { outside, inside } = simplifySqrt(radProduct);

    step3Lines.push({
      label: 'Τύπος των ριζών',
      math: 'x₁,₂ = (-b ± √Δ) / (2a)',
    });

    if (inside === 1n) {
      // Rational roots!
      const sqrtDelta = makeFraction(outside, discriminant.d);
      const r1 = divFrac(addFrac(negB, sqrtDelta), twoA);
      const r2 = divFrac(subFrac(negB, sqrtDelta), twoA);
      const r1Num = toNumber(r1);
      const r2Num = toNumber(r2);

      step3Lines.push({
        label: 'Υπολογισμός τετραγωνικής ρίζας',
        math: `√Δ = √${formatFraction(discriminant)} = ${formatFraction(sqrtDelta)}`,
      });
      step3Lines.push({
        label: 'Υπολογισμός πρώτης ρίζας (με +)',
        math: `x₁ = (${formatFraction(negB)} + ${formatFraction(sqrtDelta)}) / ${formatSubstitution(twoA)} = ${formatFraction(addFrac(negB, sqrtDelta))} / ${formatSubstitution(twoA)} = ${formatFraction(r1)}${!isInteger(r1) ? ` (≈ ${formatDecimal(r1Num, 2)})` : ''}`,
        emphasis: 'success',
      });
      step3Lines.push({
        label: 'Υπολογισμός δεύτερης ρίζας (με −)',
        math: `x₂ = (${formatFraction(negB)} - ${formatFraction(sqrtDelta)}) / ${formatSubstitution(twoA)} = ${formatFraction(subFrac(negB, sqrtDelta))} / ${formatSubstitution(twoA)} = ${formatFraction(r2)}${!isInteger(r2) ? ` (≈ ${formatDecimal(r2Num, 2)})` : ''}`,
        emphasis: 'success',
      });

      roots.push(
        {
          label: 'x₁',
          exact: formatFraction(r1),
          numeric: r1Num,
          decimalText: formatDecimal(r1Num, 2),
          isRational: true,
          fraction: r1,
        },
        {
          label: 'x₂',
          exact: formatFraction(r2),
          numeric: r2Num,
          decimalText: formatDecimal(r2Num, 2),
          isRational: true,
          fraction: r2,
        }
      );
    } else {
      // Irrational roots
      const sqrtDisp =
        discriminant.d === 1n
          ? outside === 1n
            ? `√${inside.toString()}`
            : `${outside.toString()}√${inside.toString()}`
          : `(${outside === 1n ? '' : outside.toString()}√${inside.toString()})/${discriminant.d.toString()}`;

      // A = -b / (2a), B = |outside / (D.d * 2a)|
      const partA = divFrac(negB, twoA);
      const partB = makeFraction(
        outside * twoA.d,
        discriminant.d * (twoA.n < 0n ? -twoA.n : twoA.n)
      );
      const commonM = lcmList([partA.d, partB.d]);
      const u = partA.n * (commonM / partA.d);
      const v = partB.n * (commonM / partB.d);

      const exact1 = formatRadicalExpression(u, v, inside, commonM, '+');
      const exact2 = formatRadicalExpression(u, v, inside, commonM, '-');

      const sqrtNum = Math.sqrt(discriminantNum);
      const r1Num = (toNumber(negB) + sqrtNum) / toNumber(twoA);
      const r2Num = (toNumber(negB) - sqrtNum) / toNumber(twoA);

      step3Lines.push({
        label: 'Απλοποίηση τετραγωνικής ρίζας',
        math:
          outside > 1n
            ? `√Δ = √${formatFraction(discriminant)} = ${sqrtDisp} ≈ ${formatDecimal(sqrtNum, 2)}`
            : `√Δ = √${formatFraction(discriminant)} ≈ ${formatDecimal(sqrtNum, 2)}`,
      });
      step3Lines.push({
        label: 'Πρώτη ρίζα (με +)',
        math: `x₁ = ${exact1}  ≈  ${formatDecimal(r1Num, 2)}`,
        emphasis: 'success',
      });
      step3Lines.push({
        label: 'Δεύτερη ρίζα (με −)',
        math: `x₂ = ${exact2}  ≈  ${formatDecimal(r2Num, 2)}`,
        emphasis: 'success',
      });

      roots.push(
        {
          label: 'x₁',
          exact: exact1,
          numeric: r1Num,
          decimalText: formatDecimal(r1Num, 2),
          isRational: false,
        },
        {
          label: 'x₂',
          exact: exact2,
          numeric: r2Num,
          decimalText: formatDecimal(r2Num, 2),
          isRational: false,
        }
      );
    }

    steps.push({
      id: 'step-roots',
      stepNumber: stepCounter++,
      title: 'Εύρεση των δύο Ριζών (x₁, x₂)',
      hint: 'Υπολογίζουμε μία φορά με το «+» και μία φορά με το «−» μπροστά από τη ρίζα της διακρίνουσας.',
      lines: step3Lines,
    });
  }

  // --- STEP 4: Vertex, Axis of Symmetry & Parabola Shape (using true a, b, c of y = ax² + bx + c) ---
  const vertexX = divFrac(negFrac(b), mulFrac(two, a));
  const vertexY = addFrac(
    addFrac(mulFrac(a, powFrac(vertexX, 2)), mulFrac(b, vertexX)),
    c
  );
  const vertexXNum = toNumber(vertexX);
  const vertexYNum = toNumber(vertexY);
  const opensUpward = isPositive(a);

  const step4Lines: StepLine[] = [
    {
      label: 'Άνοιγμα παραβολής',
      math: opensUpward
        ? `a = ${formatFraction(a)} > 0  ⇒  Ανοίγει προς τα πάνω (∪ — ελάχιστο στην κορυφή)`
        : `a = ${formatFraction(a)} < 0  ⇒  Ανοίγει προς τα κάτω (∩ — μέγιστο στην κορυφή)`,
      emphasis: 'primary',
    },
    {
      label: 'Άξονας συμμετρίας',
      math: `x = -b / (2a) = ${formatFraction(negFrac(b))} / ${formatSubstitution(mulFrac(two, a))} = ${formatFraction(vertexX)}${!isInteger(vertexX) ? ` (≈ ${formatDecimal(vertexXNum, 2)})` : ''}`,
      note: 'Η κατακόρυφη γραμμή που χωρίζει την παραβολή σε δύο ίσα καθρεπτικά μισά.',
    },
    {
      label: 'Τεταγμένη κορυφής (yₖ)',
      math: `yₖ = ${formatSubstitution(a)}·${formatSubstitution(vertexX)}² ${isNegative(b) ? '-' : '+'} ${formatSubstitution(isNegative(b) ? negFrac(b) : b)}·${formatSubstitution(vertexX)} ${isNegative(c) ? '-' : '+'} ${formatFraction(isNegative(c) ? negFrac(c) : c)} = ${formatFraction(vertexY)}${!isInteger(vertexY) ? ` (≈ ${formatDecimal(vertexYNum, 2)})` : ''}`,
    },
    {
      label: 'Κορυφή παραβολής (K)',
      math: `K(${formatFraction(vertexX)}, ${formatFraction(vertexY)})`,
      emphasis: 'warning',
    },
    {
      label: 'Τομή με τον άξονα y (όταν x = 0)',
      math: `(0, ${formatFraction(c)})`,
    },
  ];

  steps.push({
    id: 'step-parabola',
    stepNumber: stepCounter++,
    title: 'Κορυφή, Άξονας Συμμετρίας & Σχήμα Παραβολής',
    hint: 'Η κορυφή είναι το πιο χαμηλό (ή πιο ψηλό) σημείο της καμπύλης, και ο άξονας συμμετρίας περνάει ακριβώς από μέσα της!',
    lines: step4Lines,
  });

  // --- STEP 5: Verification (for rational or irrational roots when roots exist) ---
  if (roots.length > 0) {
    const verifyLines: StepLine[] = [];
    for (const root of roots) {
      if (root.isRational && root.fraction) {
        const val = addFrac(
          addFrac(mulFrac(solvingA, powFrac(root.fraction, 2)), mulFrac(solvingB, root.fraction)),
          solvingC
        );
        verifyLines.push({
          label: `Έλεγχος για ${root.label} = ${root.exact}`,
          math: `${formatSubstitution(solvingA)}·${formatSubstitution(root.fraction)}² + ${formatSubstitution(solvingB)}·${formatSubstitution(root.fraction)} + ${formatSubstitution(solvingC)} = ${formatFraction(val)}  ✓`,
          emphasis: 'success',
        });
      } else {
        const xVal = root.numeric;
        const approxCheck = toNumber(solvingA) * xVal * xVal + toNumber(solvingB) * xVal + toNumber(solvingC);
        verifyLines.push({
          label: `Έλεγχος για ${root.label} ≈ ${root.decimalText}`,
          math: `a·(${root.decimalText})² + b·(${root.decimalText}) + c ≈ ${formatDecimal(approxCheck, 4)} = 0  ✓`,
          emphasis: 'success',
        });
      }
    }

    steps.push({
      id: 'step-verify',
      stepNumber: stepCounter++,
      title: 'Επαλήθευση των Λύσεων',
      hint: 'Αντικαθιστούμε τις ρίζες πίσω στην εξίσωση για να σιγουρευτούμε ότι όντως δίνουν 0!',
      lines: verifyLines,
    });
  }

  let summaryText = '';
  if (discriminantSign === 'positive') {
    summaryText = `Δ = ${formatFraction(discriminant)} > 0 · Δύο ρίζες: x₁ = ${roots[0].exact} και x₂ = ${roots[1].exact}.`;
  } else if (discriminantSign === 'zero') {
    summaryText = `Δ = 0 · Μία διπλή ρίζα: x₁ = x₂ = ${roots[0].exact}.`;
  } else {
    summaryText = `Δ = ${formatFraction(discriminant)} < 0 · Καμία πραγματική ρίζα στο ℝ.`;
  }

  return {
    status: 'quadratic',
    originalInput: rawInput,
    canonicalEquation,
    a,
    b,
    c,
    aNum: toNumber(a),
    bNum: toNumber(b),
    cNum: toNumber(c),
    clearedForm,
    solvingA,
    solvingB,
    solvingC,
    discriminant,
    discriminantNum,
    discriminantSign,
    roots,
    vertex: {
      x: vertexX,
      y: vertexY,
      xNum: vertexXNum,
      yNum: vertexYNum,
      xText: formatFraction(vertexX),
      yText: formatFraction(vertexY),
    },
    axisOfSymmetry: {
      x: vertexX,
      xNum: vertexXNum,
      xText: formatFraction(vertexX),
    },
    yIntercept: {
      y: c,
      yNum: toNumber(c),
      yText: formatFraction(c),
    },
    opensUpward,
    hasParentheses: parsed.hasParentheses,
    hasFractions: parsed.hasFractions,
    steps,
    summaryText,
  };
}

export interface PresetExample {
  id: string;
  label: string;
  equation: string;
  category: string;
  description: string;
}

export const PRESET_EXAMPLES: PresetExample[] = [
  {
    id: 'two-roots',
    label: 'x² - 5x + 6 = 0',
    equation: 'x² - 5x + 6 = 0',
    category: 'Δύο ρίζες (Δ > 0)',
    description: 'Κλασικό παράδειγμα με δύο ακέραιες ρίζες',
  },
  {
    id: 'parentheses-product',
    label: '(x - 3)(x + 1) = 0',
    equation: '(x - 3)(x + 1) = 0',
    category: 'Με παρενθέσεις',
    description: 'Γινόμενο δύο παρενθέσεων',
  },
  {
    id: 'parentheses-square',
    label: '2(x - 1)² = 8',
    equation: '2(x - 1)² = 8',
    category: 'Ταυτότητα με παρένθεση',
    description: 'Ανάπτυγμα τετραγώνου και μεταφορά όρων',
  },
  {
    id: 'fractions-basic',
    label: 'x²/2 - 3x/2 + 1 = 0',
    equation: 'x²/2 - 3x/2 + 1 = 0',
    category: 'Με κλάσματα',
    description: 'Απαλοιφή παρονομαστών με ΕΚΠ = 2',
  },
  {
    id: 'double-root',
    label: 'x² - 4x + 4 = 0',
    equation: 'x² - 4x + 4 = 0',
    category: 'Διπλή ρίζα (Δ = 0)',
    description: 'Η παραβολή εφάπτεται στον άξονα x',
  },
  {
    id: 'no-real-roots',
    label: 'x² + 2x + 5 = 0',
    equation: 'x² + 2x + 5 = 0',
    category: 'Καμία ρίζα (Δ < 0)',
    description: 'Η παραβολή μένει πάνω από τον άξονα x',
  },
  {
    id: 'downward-arc',
    label: '-x² + 4x + 5 = 0',
    equation: '-x² + 4x + 5 = 0',
    category: 'Καμάρα (a < 0)',
    description: 'Παραβολή που ανοίγει προς τα κάτω σαν βολή μπάσκετ',
  },
  {
    id: 'fractions-parens',
    label: '(x + 1)²/4 - x/2 = 1',
    equation: '(x + 1)²/4 - x/2 = 1',
    category: 'Κλάσματα & Παρενθέσεις',
    description: 'Συνδυασμός παρενθέσεων και κλασμάτων',
  },
];
