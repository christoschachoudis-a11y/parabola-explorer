/**
 * Exact rational arithmetic (BigInt-backed) for school-grade algebra.
 * Ensures fractions like 1/3, -5/6, 7/4 never suffer floating-point rounding drift.
 */

export interface Fraction {
  readonly n: bigint;
  readonly d: bigint;
}

export function absBigInt(x: bigint): bigint {
  return x < 0n ? -x : x;
}

export function gcd(a: bigint, b: bigint): bigint {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function lcm(a: bigint, b: bigint): bigint {
  const x = absBigInt(a);
  const y = absBigInt(b);
  if (x === 0n || y === 0n) return 0n;
  return (x / gcd(x, y)) * y;
}

export function lcmList(values: bigint[]): bigint {
  return values.reduce((acc, v) => (v === 0n ? acc : lcm(acc, v)), 1n);
}

export function makeFraction(n: bigint | number, d: bigint | number = 1n): Fraction {
  let num = typeof n === 'number' ? BigInt(Math.round(n)) : n;
  let den = typeof d === 'number' ? BigInt(Math.round(d)) : d;
  if (den === 0n) {
    throw new Error('Δεν επιτρέπεται διαίρεση με το μηδέν.');
  }
  if (num === 0n) {
    return { n: 0n, d: 1n };
  }
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  return { n: num / g, d: den / g };
}

export const ZERO: Fraction = { n: 0n, d: 1n };
export const ONE: Fraction = { n: 1n, d: 1n };
export const NEG_ONE: Fraction = { n: -1n, d: 1n };

export function parseNumberToFraction(raw: string): Fraction {
  const cleaned = raw.trim().replace(',', '.');
  if (!/^[+-]?\d+(\.\d+)?$/.test(cleaned)) {
    throw new Error(`Μη έγκυρος αριθμός: «${raw}»`);
  }
  const negative = cleaned.startsWith('-');
  const unsigned = cleaned.replace(/^[+-]/, '');
  const parts = unsigned.split('.');
  if (parts.length === 1) {
    const num = BigInt(parts[0]);
    return makeFraction(negative ? -num : num, 1n);
  }
  const decimals = parts[1].length;
  const den = 10n ** BigInt(decimals);
  const num = BigInt(parts[0] + parts[1]);
  return makeFraction(negative ? -num : num, den);
}

export function parseSimpleFractionInput(raw: string): Fraction {
  const cleaned = raw.trim().replace(/−/g, '-').replace(/,/g, '.').replace(/\s+/g, '');
  if (!cleaned) {
    return ZERO;
  }
  if (cleaned.includes('/')) {
    const parts = cleaned.split('/');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      throw new Error(`Μη έγκυρο κλάσμα: «${raw}»`);
    }
    const num = parseNumberToFraction(parts[0]);
    const den = parseNumberToFraction(parts[1]);
    return divFrac(num, den);
  }
  return parseNumberToFraction(cleaned);
}

export function addFrac(a: Fraction, b: Fraction): Fraction {
  return makeFraction(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function subFrac(a: Fraction, b: Fraction): Fraction {
  return makeFraction(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function mulFrac(a: Fraction, b: Fraction): Fraction {
  return makeFraction(a.n * b.n, a.d * b.d);
}

export function divFrac(a: Fraction, b: Fraction): Fraction {
  if (b.n === 0n) {
    throw new Error('Δεν επιτρέπεται διαίρεση με το μηδέν.');
  }
  return makeFraction(a.n * b.d, a.d * b.n);
}

export function negFrac(a: Fraction): Fraction {
  return { n: -a.n, d: a.d };
}

export function absFrac(a: Fraction): Fraction {
  return { n: absBigInt(a.n), d: a.d };
}

export function powFrac(a: Fraction, exp: number): Fraction {
  if (!Number.isInteger(exp) || exp < 0) {
    throw new Error('Υποστηρίζονται μόνο μη αρνητικοί ακέραιοι εκθέτες.');
  }
  if (exp === 0) return ONE;
  return makeFraction(a.n ** BigInt(exp), a.d ** BigInt(exp));
}

export function isZero(a: Fraction): boolean {
  return a.n === 0n;
}

export function isNegative(a: Fraction): boolean {
  return a.n < 0n;
}

export function isPositive(a: Fraction): boolean {
  return a.n > 0n;
}

export function isInteger(a: Fraction): boolean {
  return a.d === 1n;
}

export function eqFrac(a: Fraction, b: Fraction): boolean {
  return a.n === b.n && a.d === b.d;
}

export function toNumber(a: Fraction): number {
  // Handle very large BigInts safely by scaling if needed
  const maxSafe = 9007199254740991n;
  if (absBigInt(a.n) <= maxSafe && a.d <= maxSafe) {
    return Number(a.n) / Number(a.d);
  }
  const scaled = (a.n * 1000000n) / a.d;
  return Number(scaled) / 1000000;
}

export function formatFraction(f: Fraction): string {
  if (f.d === 1n) {
    return f.n.toString();
  }
  return `${f.n.toString()}/${f.d.toString()}`;
}

/**
 * Wrap negative numbers or fractions in parentheses when substituted into formulas,
 * e.g. (-3)^2 or (1/2).
 */
export function formatSubstitution(f: Fraction): string {
  const s = formatFraction(f);
  if (f.n < 0n || f.d !== 1n) {
    return `(${s})`;
  }
  return s;
}

export function formatDecimal(val: number, maxDecimals = 2): string {
  if (!Number.isFinite(val)) return '—';
  const rounded = Math.abs(val) < 1e-10 ? 0 : val;
  const fixed = Number(rounded.toFixed(maxDecimals));
  return fixed.toString().replace('.', ',');
}

/**
 * Computes integer square root floor(sqrt(n)) for bigint n >= 0.
 */
export function isqrt(n: bigint): bigint {
  if (n < 0n) throw new Error('Αρνητικός αριθμός σε τετραγωνική ρίζα.');
  if (n < 2n) return n;
  let x0 = n;
  let x1 = (x0 + n / x0) >> 1n;
  while (x1 < x0) {
    x0 = x1;
    x1 = (x0 + n / x0) >> 1n;
  }
  return x0;
}

/**
 * Simplifies sqrt(n) into outside * sqrt(inside) where inside is square-free.
 * For very large numbers (> 10^12), checks perfect square first, then factors primes up to 10000.
 */
export function simplifySqrt(n: bigint): { outside: bigint; inside: bigint } {
  if (n <= 0n) return { outside: 0n, inside: 0n };
  const exactRoot = isqrt(n);
  if (exactRoot * exactRoot === n) {
    return { outside: exactRoot, inside: 1n };
  }

  let outside = 1n;
  let rem = n;

  // Factor out powers of 2
  while (rem % 4n === 0n) {
    outside *= 2n;
    rem /= 4n;
  }

  // Factor out odd squares up to min(sqrt(rem), 10000)
  const limit = 10000n;
  for (let p = 3n; p * p <= rem && p <= limit; p += 2n) {
    const p2 = p * p;
    while (rem % p2 === 0n) {
      outside *= p;
      rem /= p2;
    }
  }

  // Check if remaining part itself is a perfect square
  const remRoot = isqrt(rem);
  if (remRoot > 1n && remRoot * remRoot === rem) {
    outside *= remRoot;
    rem = 1n;
  }

  return { outside, inside: rem };
}

/**
 * Formats an irrational expression of the form (u ± v * sqrt(r)) / m
 * where r > 1 is square-free, v > 0, m > 0.
 */
export function formatRadicalExpression(
  u: bigint,
  v: bigint,
  r: bigint,
  m: bigint,
  sign: '+' | '-'
): string {
  const g = gcd(gcd(absBigInt(u), absBigInt(v)), m);
  const nu = u / g;
  const nv = v / g;
  const nm = m / g;

  const radPart = nv === 1n ? `√${r.toString()}` : `${nv.toString()}√${r.toString()}`;

  let numeratorStr: string;
  if (nu === 0n) {
    numeratorStr = sign === '+' ? radPart : `-${radPart}`;
  } else {
    numeratorStr = `${nu.toString()} ${sign} ${radPart}`;
  }

  if (nm === 1n) {
    return numeratorStr;
  }
  if (nu === 0n) {
    return `${numeratorStr}/${nm.toString()}`;
  }
  return `(${numeratorStr})/${nm.toString()}`;
}

/**
 * Formats a quadratic polynomial a*x² + b*x + c nicely in Greek math style.
 */
export function formatPolynomial(a: Fraction, b: Fraction, c: Fraction): string {
  const terms: string[] = [];

  const appendTerm = (coeff: Fraction, varPart: string) => {
    if (isZero(coeff)) return;
    const isNeg = isNegative(coeff);
    const absC = absFrac(coeff);
    const isFirst = terms.length === 0;

    let magStr = '';
    if (varPart === '') {
      magStr = formatFraction(absC);
    } else if (absC.n === 1n && absC.d === 1n) {
      magStr = varPart;
    } else if (absC.d === 1n) {
      magStr = `${absC.n.toString()}${varPart}`;
    } else {
      magStr = `(${formatFraction(absC)})${varPart}`;
    }

    if (isFirst) {
      terms.push(isNeg ? `-${magStr}` : magStr);
    } else {
      terms.push(isNeg ? `- ${magStr}` : `+ ${magStr}`);
    }
  };

  appendTerm(a, 'x²');
  appendTerm(b, 'x');
  appendTerm(c, '');

  return terms.length === 0 ? '0' : terms.join(' ');
}
