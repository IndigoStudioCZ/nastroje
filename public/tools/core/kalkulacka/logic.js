// Kalkulačka: úpravy displeje tlačítky a výpočet výrazu. Čisté funkce bez DOM; místo eval
// nebo Function() malý parser, který počítá stejně jako JavaScript (strict mode) pro výrazy
// z povolených znaků: číslice, desetinná tečka nebo čárka, + − × ÷ (i * / -), ** a závorky.
// Stejné výsledky na webu i v nativních implementacích hlídají příklady ve vectors.json.

// Povolené znaky po převodu symbolů (stejný seznam jako dřív před voláním Function())
const ALLOWED = /^[0-9+*/().\s-]+$/;

/** Symboly z tlačítek a česká desetinná čárka na zápis, kterému rozumí parser. */
export function normalize(expression) {
  return String(expression).replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-').replaceAll(',', '.');
}

// Rozdělení na čísla a operátory. Jako v JavaScriptu: ** je mocnina, ++ a -- jsou jeden
// (tady neplatný) token, // a /* by byly komentáře (tady neplatné), mezera odděluje tokeny.
function tokenize(text) {
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const char = text[i];
    if (/\s/.test(char)) { i++; continue; }
    const number = /^(\d+\.?\d*|\.\d+)/.exec(text.slice(i));
    if (number) {
      // úvodní nula před číslicí (08, 010) je ve strict mode chyba
      if (/^0\d/.test(number[0])) return null;
      tokens.push({ type: 'number', value: Number(number[0]) });
      i += number[0].length;
      continue;
    }
    const pair = text.slice(i, i + 2);
    if (pair === '**') { tokens.push({ type: '**' }); i += 2; continue; }
    if (pair === '++' || pair === '--' || pair === '//' || pair === '/*') return null;
    if ('+-*/()'.includes(char)) { tokens.push({ type: char }); i++; continue; }
    return null;
  }
  return tokens;
}

// Rekurzivní sestup podle gramatiky JavaScriptu:
//   součet    = součin (('+' | '-') součin)*
//   součin    = mocnina (('*' | '/') mocnina)*
//   mocnina   = unární | základ ['**' mocnina]   (−2 ** 2 je chyba, (−2) ** 2 ne)
//   unární    = ('+' | '-') unární | základ
//   základ    = číslo | '(' součet ')'
function parse(tokens) {
  let position = 0;
  const peek = () => tokens[position]?.type;
  const fail = () => { throw new SyntaxError(); };
  const expect = type => { if (peek() !== type) fail(); position++; };

  const primary = () => {
    const token = tokens[position];
    if (token?.type === 'number') { position++; return token.value; }
    expect('(');
    const value = sum();
    expect(')');
    return value;
  };
  const unary = () => {
    const type = peek();
    if (type === '+') { position++; return +unary(); }
    if (type === '-') { position++; return -unary(); }
    return primary();
  };
  const power = () => {
    if (peek() === '+' || peek() === '-') {
      const value = unary();
      if (peek() === '**') fail();
      return value;
    }
    const base = primary();
    if (peek() !== '**') return base;
    position++;
    return base ** power();
  };
  const product = () => {
    let value = power();
    while (peek() === '*' || peek() === '/') {
      const operator = tokens[position++].type;
      const right = power();
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  };
  const sum = () => {
    let value = product();
    while (peek() === '+' || peek() === '-') {
      const operator = tokens[position++].type;
      const right = product();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  };

  const value = sum();
  if (position !== tokens.length) fail();
  return value;
}

/**
 * Výsledek výrazu.
 * @param {string} expression výraz jako na displeji (×, ÷, −, desetinná čárka)
 * @returns {{ value: number | null, error: 'invalid' | 'failed' | null }}
 *   invalid = nepovolené znaky (nebo prázdný výraz), failed = chybný zápis, dělení nulou, přetečení
 */
export function evaluate(expression) {
  const text = normalize(expression);
  if (!ALLOWED.test(text)) return { value: null, error: 'invalid' };
  const tokens = tokenize(text);
  if (!tokens) return { value: null, error: 'failed' };
  try {
    const value = parse(tokens);
    return Number.isFinite(value) ? { value, error: null } : { value: null, error: 'failed' };
  } catch {
    return { value: null, error: 'failed' };
  }
}

/** Výsledek zpět na displej: nejvýš 12 platných číslic, desetinný oddělovač podle jazyka. */
export function formatResult(value, decimal = ',') {
  return String(Number(value.toPrecision(12))).replace('.', decimal);
}

/**
 * Tlačítko „=“: výraz z displeje → nový obsah displeje, nebo chyba (displej zůstane).
 * @returns {{ display: string, value: number | null, error: 'invalid' | 'failed' | null }}
 */
export function calculate({ expression, decimal = ',' }) {
  const { value, error } = evaluate(expression);
  return error ? { display: String(expression), value: null, error } : { display: formatResult(value, decimal), value, error: null };
}

/**
 * Ostatní tlačítka: C vymaže, ⌫ smaže poslední znak, jinak se znak připíše
 * (číslice místo samotné nuly ji nahradí).
 */
export function press(display, key) {
  if (key === 'C') return '0';
  if (key === '⌫') return display.slice(0, -1) || '0';
  return (display === '0' && /[0-9]/.test(key) ? '' : display) + key;
}
