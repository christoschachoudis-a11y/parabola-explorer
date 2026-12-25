import {
  Fraction,
  ONE,
  ZERO,
  addFrac,
  divFrac,
  isZero,
  mulFrac,
  negFrac,
  parseNumberToFraction,
  subFrac,
} from './fraction';

/**
 * Polynomial represented as coefficients [c0, c1, c2, ...] where index is degree.
 */
export type Poly = Fraction[];

function trimPoly(p: Poly): Poly {
  const copy = [...p];
  while (copy.length > 1 && isZero(copy[copy.length - 1])) {
    copy.pop();
  }
  return copy.length === 0 ? [ZERO] : copy;
}

export function polyDegree(p: Poly): number {
  const t = trimPoly(p);
  if (t.length === 1 && isZero(t[0])) return 0;
  return t.length - 1;
}

function addPoly(a: Poly, b: Poly): Poly {
  const len = Math.max(a.length, b.length);
  const res: Poly = [];
  for (let i = 0; i < len; i++) {
    res.push(addFrac(a[i] ?? ZERO, b[i] ?? ZERO));
  }
  return trimPoly(res);
}

function subPoly(a: Poly, b: Poly): Poly {
  const len = Math.max(a.length, b.length);
  const res: Poly = [];
  for (let i = 0; i < len; i++) {
    res.push(subFrac(a[i] ?? ZERO, b[i] ?? ZERO));
  }
  return trimPoly(res);
}

function negPoly(a: Poly): Poly {
  return trimPoly(a.map(negFrac));
}

function mulPoly(a: Poly, b: Poly): Poly {
  const res: Poly = new Array(a.length + b.length - 1).fill(ZERO);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      res[i + j] = addFrac(res[i + j], mulFrac(a[i], b[j]));
    }
  }
  return trimPoly(res);
}

function divPolyByConst(a: Poly, b: Poly): Poly {
  const tb = trimPoly(b);
  if (tb.length > 1) {
    throw new Error(
      'Η μεταβλητή x δεν μπορεί να βρίσκεται στον παρονομαστή κλάσματος. Δοκίμασε κλάσματα με αριθμούς στον παρονομαστή (π.χ. x²/2 ή (x+1)/3).'
    );
  }
  if (isZero(tb[0])) {
    throw new Error('Δεν επιτρέπεται διαίρεση με το μηδέν (0).');
  }
  return trimPoly(a.map((c) => divFrac(c, tb[0])));
}

function powPoly(base: Poly, expPoly: Poly): Poly {
  const te = trimPoly(expPoly);
  if (te.length > 1 || te[0].d !== 1n) {
    throw new Error('Ο εκθέτης πρέπει να είναι ακέραιος αριθμός (π.χ. x² ή (x - 1)²).');
  }
  const expNum = Number(te[0].n);
  if (expNum < 0) {
    throw new Error('Δεν υποστηρίζονται αρνητικοί εκθέτες σε δευτεροβάθμιες εξισώσεις.');
  }
  if (expNum > 6) {
    throw new Error('Ο εκθέτης είναι πολύ μεγάλος. Οι δευτεροβάθμιες εξισώσεις έχουν βαθμό έως 2.');
  }
  let res: Poly = [ONE];
  for (let i = 0; i < expNum; i++) {
    res = mulPoly(res, base);
  }
  return trimPoly(res);
}

type TokenType =
  | 'NUMBER'
  | 'VAR'
  | 'PLUS'
  | 'MINUS'
  | 'STAR'
  | 'SLASH'
  | 'CARET'
  | 'LPAREN'
  | 'RPAREN'
  | 'EOF';

interface Token {
  type: TokenType;
  value: string;
}

function normalizeEquationText(raw: string): string {
  return raw
    .trim()
    .replace(/[χΧX]/g, 'x')
    .replace(/[−–—]/g, '-')
    .replace(/[×·∙]/g, '*')
    .replace(/[÷:]/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/¹/g, '^1')
    .replace(/⁰/g, '^0')
    .replace(/(\d),(\d)/g, '$1.$2');
}

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/\d/.test(ch) || (ch === '.' && i + 1 < expr.length && /\d/.test(expr[i + 1]))) {
      let numStr = '';
      let dotCount = 0;
      while (i < expr.length && (/\d/.test(expr[i]) || expr[i] === '.')) {
        if (expr[i] === '.') {
          dotCount++;
          if (dotCount > 1) {
            throw new Error(`Μη έγκυρος δεκαδικός αριθμός κοντά στο «${numStr}.»`);
          }
        }
        numStr += expr[i];
        i++;
      }
      tokens.push({ type: 'NUMBER', value: numStr });
      continue;
    }
    if (ch === 'x') {
      tokens.push({ type: 'VAR', value: 'x' });
      i++;
      continue;
    }
    if (ch === '+') {
      tokens.push({ type: 'PLUS', value: '+' });
      i++;
      continue;
    }
    if (ch === '-') {
      tokens.push({ type: 'MINUS', value: '-' });
      i++;
      continue;
    }
    if (ch === '*') {
      tokens.push({ type: 'STAR', value: '*' });
      i++;
      continue;
    }
    if (ch === '/') {
      tokens.push({ type: 'SLASH', value: '/' });
      i++;
      continue;
    }
    if (ch === '^') {
      tokens.push({ type: 'CARET', value: '^' });
      i++;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') {
      tokens.push({ type: 'LPAREN', value: '(' });
      i++;
      continue;
    }
    if (ch === ')' || ch === ']' || ch === '}') {
      tokens.push({ type: 'RPAREN', value: ')' });
      i++;
      continue;
    }
    throw new Error(
      `Άγνωστος χαρακτήρας «${ch}». Χρησιμοποίησε το x, αριθμούς, παρενθέσεις και τα σύμβολα +, -, *, /, ^, =.`
    );
  }
  tokens.push({ type: 'EOF', value: '' });
  return tokens;
}

class ExprParser {
  private tokens: Token[];
  private pos = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(): Token {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    return this.tokens[this.pos++];
  }

  public parse(): Poly {
    const result = this.parseAddSub();
    if (this.peek().type !== 'EOF') {
      if (this.peek().type === 'RPAREN') {
        throw new Error('Υπάρχει μια παρένθεση «)» που κλείνει χωρίς να έχει ανοίξει.');
      }
      throw new Error(`Αναπάντεχο σύμβολο «${this.peek().value}» στην εξίσωση.`);
    }
    return result;
  }

  private parseAddSub(): Poly {
    let left = this.parseMulDiv();
    while (this.peek().type === 'PLUS' || this.peek().type === 'MINUS') {
      const op = this.consume().type;
      const right = this.parseMulDiv();
      left = op === 'PLUS' ? addPoly(left, right) : subPoly(left, right);
    }
    return left;
  }

  private isImplicitMulStart(t: TokenType): boolean {
    return t === 'VAR' || t === 'LPAREN' || t === 'NUMBER';
  }

  private parseMulDiv(): Poly {
    let left = this.parseUnary();
    while (true) {
      const nextType = this.peek().type;
      if (nextType === 'STAR') {
        this.consume();
        const right = this.parseUnary();
        left = mulPoly(left, right);
      } else if (nextType === 'SLASH') {
        this.consume();
        const right = this.parseUnary();
        left = divPolyByConst(left, right);
      } else if (this.isImplicitMulStart(nextType)) {
        // Implicit multiplication: 2x, 3(x+1), (x+1)(x-2), (1/2)x^2, 1/2 x^2
        const right = this.parsePower();
        left = mulPoly(left, right);
      } else {
        break;
      }
    }
    return left;
  }

  private parseUnary(): Poly {
    if (this.peek().type === 'PLUS') {
      this.consume();
      return this.parseUnary();
    }
    if (this.peek().type === 'MINUS') {
      this.consume();
      return negPoly(this.parseUnary());
    }
    return this.parsePower();
  }

  private parsePower(): Poly {
    let base = this.parsePrimary();
    if (this.peek().type === 'CARET') {
      this.consume();
      const exponent = this.parseUnary();
      base = powPoly(base, exponent);
    }
    return base;
  }

  private parsePrimary(): Poly {
    const tok = this.peek();
    if (tok.type === 'NUMBER') {
      this.consume();
      return [parseNumberToFraction(tok.value)];
    }
    if (tok.type === 'VAR') {
      this.consume();
      return [ZERO, ONE];
    }
    if (tok.type === 'LPAREN') {
      this.consume();
      if (this.peek().type === 'RPAREN') {
        throw new Error('Βρέθηκαν κενές παρενθέσεις «()». Γράψε μια παράσταση μέσα στις παρενθέσεις.');
      }
      const inner = this.parseAddSub();
      if (this.peek().type !== 'RPAREN') {
        throw new Error('Λείπει η παρένθεση που κλείνει «)».');
      }
      this.consume();
      return inner;
    }
    if (tok.type === 'EOF') {
      throw new Error('Η εξίσωση φαίνεται ανολοκλήρωτη — λείπει ένας αριθμός ή το x στο τέλος.');
    }
    throw new Error(`Αναμενόταν αριθμός, μεταβλητή x ή παρένθεση, αλλά βρέθηκε «${tok.value}».`);
  }
}

export interface ParsedEquation {
  normalizedInput: string;
  lhsText: string;
  rhsText: string;
  lhsPoly: Poly;
  rhsPoly: Poly;
  combinedPoly: Poly; // lhs - rhs = 0
  degree: number;
  hasParentheses: boolean;
  hasFractions: boolean;
  hasNonZeroRhs: boolean;
}

export function parseEquationString(rawInput: string): ParsedEquation {
  const normalized = normalizeEquationText(rawInput);
  if (!normalized) {
    throw new Error('Γράψε πρώτα μια δευτεροβάθμια εξίσωση, π.χ. x² - 5x + 6 = 0.');
  }

  const eqParts = normalized.split('=');
  if (eqParts.length > 2) {
    throw new Error('Η εξίσωση πρέπει να περιέχει μόνο ένα σύμβολο ισότητας «=».');
  }

  const lhsText = eqParts[0].trim();
  const rhsText = eqParts.length === 2 ? eqParts[1].trim() : '0';

  if (!lhsText) {
    throw new Error('Λείπει το αριστερό μέλος πριν από το «=».');
  }
  if (eqParts.length === 2 && !rhsText) {
    throw new Error('Λείπει το δεξί μέλος μετά από το «=» (π.χ. γράψε = 0).');
  }

  const lhsTokens = tokenize(lhsText);
  const rhsTokens = tokenize(rhsText);

  const lhsPoly = new ExprParser(lhsTokens).parse();
  const rhsPoly = new ExprParser(rhsTokens).parse();
  const combinedPoly = subPoly(lhsPoly, rhsPoly);
  const degree = polyDegree(combinedPoly);

  const hasParentheses = /[()[\]{}]/.test(normalized);
  const hasFractions =
    normalized.includes('/') ||
    combinedPoly.some((c) => c.d !== 1n) ||
    lhsPoly.some((c) => c.d !== 1n) ||
    rhsPoly.some((c) => c.d !== 1n);

  const hasNonZeroRhs = !(rhsPoly.length === 1 && isZero(rhsPoly[0]));

  return {
    normalizedInput: eqParts.length === 2 ? `${lhsText} = ${rhsText}` : `${lhsText} = 0`,
    lhsText,
    rhsText,
    lhsPoly,
    rhsPoly,
    combinedPoly,
    degree,
    hasParentheses,
    hasFractions,
    hasNonZeroRhs,
  };
}
