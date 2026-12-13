// Slumpade mattefrågor i fem nivåer – de fyra räknesätten och huvudräkning.
// Lgr22: MA.4-6.1.6, MA.4-6.1.7
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[rnd(0, arr.length - 1)];
const shuffle = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rnd(0, i);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

function options(answer, wrongs) {
  const set = new Set([answer]);
  for (const d of wrongs) {
    if (set.size >= 4) break;
    if (Number.isInteger(d) && d > 0 && d !== answer) set.add(d);
  }
  let guard = 0;
  while (set.size < 4 && guard++ < 60) {
    const d = answer + rnd(1, 12) * (Math.random() < 0.5 ? -1 : 1);
    if (d > 0) set.add(d);
  }
  return shuffle([...set]);
}

function add(d) {
  const big = d >= 2;
  const a = big ? rnd(105, 640) : rnd(12, 60);
  const b = big ? rnd(105, 350) : rnd(5, 39);
  return {
    text: `${a} + ${b} = ?`,
    answer: a + b,
    hint: 'Dela upp i tiotal och ental: lägg ihop tiotalen först, sen entalen.',
    wrongs: [a + b - 10, a + b + 10, a + b - 1],
  };
}

function sub(d) {
  const big = d >= 2;
  const a = big ? rnd(210, 890) : rnd(25, 99);
  const b = big ? rnd(105, a - 100) : rnd(4, a - 6);
  return {
    text: `${a} − ${b} = ?`,
    answer: a - b,
    hint: `Tänk uppåt: vad fattas från ${b} till ${a}?`,
    wrongs: [a - b + 10, a - b - 10, a - b + 1],
  };
}

function mul(d) {
  const a = d === 1 ? rnd(2, 5) : d <= 3 ? rnd(3, 10) : rnd(11, 19);
  const b = d === 4 ? rnd(3, 9) : rnd(2, d === 1 ? 5 : 10);
  return {
    text: `${a} × ${b} = ?`,
    answer: a * b,
    hint: b > 2 ? `Tänk: ${a} × ${b} = ${a} × ${b - 1} + ${a}.` : `${a} × 2 är dubbelt så mycket: ${a} + ${a}.`,
    wrongs: [a * (b + 1), a * (b - 1), (a + 1) * b, a * b + 10],
  };
}

function div(d) {
  const b = d >= 4 ? rnd(3, 12) : rnd(2, 9);
  const q = d >= 4 ? rnd(3, 12) : rnd(2, 9);
  return {
    text: `${b * q} ÷ ${b} = ?`,
    answer: q,
    hint: `Vilket tal gånger ${b} blir ${b * q}?`,
    wrongs: [q + 1, q - 1, q + 2, b],
  };
}

function missing(d) {
  if (Math.random() < 0.5) {
    const b = rnd(3, d >= 4 ? 12 : 9);
    const q = rnd(3, d >= 4 ? 12 : 9);
    return {
      text: `? × ${b} = ${b * q}`,
      answer: q,
      hint: `Räkna baklänges: ${b * q} ÷ ${b}.`,
      wrongs: [q + 1, q - 1, q + 3],
    };
  }
  const a = d >= 4 ? rnd(15, 80) : rnd(6, 40);
  const c = a + (d >= 4 ? rnd(20, 90) : rnd(5, 40));
  return {
    text: `${a} + ? = ${c}`,
    answer: c - a,
    hint: `Räkna baklänges: ${c} − ${a}.`,
    wrongs: [c - a + 10, c - a - 10, c - a + 1],
  };
}

function prio(d) {
  const a = rnd(2, 12), b = rnd(2, 9), c = rnd(2, 9);
  if (d >= 5 && Math.random() < 0.5) {
    return {
      text: `(${a} + ${b}) × ${c} = ?`,
      answer: (a + b) * c,
      hint: 'Parentesen först – räkna den, sen gånger.',
      wrongs: [a + b * c, (a + b) * c + c, (a + b) * c - a],
    };
  }
  return {
    text: `${a} + ${b} × ${c} = ?`,
    answer: a + b * c,
    hint: 'Gånger före plus: räkna ut produkten först.',
    wrongs: [(a + b) * c, a + b * c + c, a + b * c - b],
  };
}

const POOLS = {
  1: [add, sub, mul],
  2: [mul, add, sub],
  3: [div, missing, mul, sub],
  4: [mul, div, missing, prio],
  5: [prio, missing, div, mul],
};

export function makeQuestion(difficulty) {
  const d = Math.max(1, Math.min(5, difficulty));
  const q = pick(POOLS[d])(d);
  return { text: q.text, answer: q.answer, hint: q.hint, options: options(q.answer, q.wrongs) };
}
