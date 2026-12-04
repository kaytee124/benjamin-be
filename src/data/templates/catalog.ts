/**
 * GED Mathematical Reasoning scope only (HSE): arithmetic, basic algebra,
 * formula-sheet geometry, tables/graphs, simple probability.
 * No Algebra II / college topics (no compound interest, quadratic formula,
 * logs, or trig beyond right triangles).
 */
import {
  fingerprintOf,
  gcd,
  pick,
  randInt,
  resolveDomain,
  shuffleInPlace,
  simplifyFraction,
  uniqueOptions,
  type GeneratedQuestion,
  type QuestionTemplate,
} from "./types";
import {
  boxPlotSvg,
  compositeLShapeSvg,
  coordPlaneLineSvg,
  hourlyChargeGraphSvg,
  numberLineInequalitySvg,
  pieChartSvg,
  rightTriangleSvg,
  scatterSvg,
  similarTrianglesSvg,
  spinnerSvg,
  transversalSvg,
} from "./figures";

/** Format a linear expression like "3x + 5" / "x − 4" / "−2x + 1". */
function linExpr(a: number, b: number): string {
  const coef = a === 1 ? "x" : a === -1 ? "−x" : `${a < 0 ? "−" : ""}${Math.abs(a)}x`;
  if (b === 0) return coef;
  return `${coef} ${b < 0 ? "−" : "+"} ${Math.abs(b)}`;
}

/** Format a quadratic like "x² + 3x − 10". */
function quadExpr(b: number, c: number): string {
  const bx =
    b === 0 ? "" : b === 1 ? " + x" : b === -1 ? " − x" : ` ${b < 0 ? "−" : "+"} ${Math.abs(b)}x`;
  const cc = c === 0 ? "" : ` ${c < 0 ? "−" : "+"} ${Math.abs(c)}`;
  return `x²${bx}${cc}`;
}

function clockLabel(hour24: number): string {
  const suffix = hour24 >= 12 ? "p.m." : "a.m.";
  const h = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${h} ${suffix}`;
}

function money(n: number): string {
  return `$${n.toFixed(2)}`;
}

/** Signed integer with a true minus sign for display. */
function sInt(n: number): string {
  return n < 0 ? `−${Math.abs(n)}` : String(n);
}

/** Dollar amount: "$45" for whole dollars, "$2.50" otherwise. */
function dollars(v: number): string {
  const r = Math.round(v * 100) / 100;
  return Number.isInteger(r) ? `$${r}` : `$${r.toFixed(2)}`;
}

function plural(n: number, singular: string, pluralForm: string): string {
  return n === 1 ? singular : pluralForm;
}

/* -------------------------------------------------------------------------- */
/* Real-world linear model scenarios (y = mx + b in context)                   */
/* -------------------------------------------------------------------------- */

interface LinearScenario {
  key: string;
  /** Scenario-appropriate rate (m) and starting value (b). */
  setup: (rng: () => number) => { m: number; b: number };
  /** Typical input value for "evaluate" / "solve for input" asks. */
  pickInput: (rng: () => number, m: number, b: number) => number;
  /** "per gigabyte", "per mile", "per hour" */
  rateLabel: string;
  /** "monthly fee", "base fare", "service-call fee" */
  startLabel: string;
  inputSingular: string;
  inputPlural: string;
  inputVar: string;
  /** "total monthly cost", "height of the candle" */
  outputNoun: string;
  outputVar: string;
  /** true when the quantity goes down: y = b − mx */
  decreasing: boolean;
  /** Output is money (formatted with $) vs. a measured quantity with `unit`. */
  money: boolean;
  unit?: string;
  /** Two-plan comparison makes sense in this context (integer rates only). */
  comparable?: boolean;
  /** Full-sentence setup, e.g. "A plumber charges a $45 service-call fee plus $30 per hour." */
  describe: (m: number, b: number) => string;
  /** "What is the total cost for 6 hours of work?" */
  askOutput: (n: number) => string;
  /** "How many hours of work would cost $225?" (total is pre-formatted) */
  askInput: (total: string) => string;
  /** Context meanings for m, b, x and y, used by the interpretation template. */
  meanings: {
    rate: string;
    start: string;
    input: string;
    output: string;
  };
}

const WHOLE = (lo: number, hi: number) => (rng: () => number) => randInt(rng, lo, hi);

const linearScenarios: LinearScenario[] = [
  {
    key: "cell-plan",
    setup: (rng) => ({ m: pick(rng, [4, 5, 6, 8, 10]), b: pick(rng, [15, 20, 25, 30, 40]) }),
    pickInput: WHOLE(3, 12),
    rateLabel: "per gigabyte of data",
    startLabel: "monthly fee",
    inputSingular: "gigabyte",
    inputPlural: "gigabytes",
    inputVar: "g",
    outputNoun: "total monthly cost",
    outputVar: "C",
    decreasing: false,
    money: true,
    comparable: true,
    describe: (m, b) =>
      `A cell phone plan charges a monthly fee of ${dollars(b)} plus ${dollars(m)} for each gigabyte of data used.`,
    askOutput: (n) => `What is the total monthly cost if ${n} gigabytes are used?`,
    askInput: (total) => `How many gigabytes were used in a month when the bill was ${total}?`,
    meanings: {
      rate: "the cost for each gigabyte of data",
      start: "the fixed monthly fee",
      input: "the number of gigabytes used",
      output: "the total monthly cost",
    },
  },
  {
    key: "taxi",
    setup: (rng) => ({ m: pick(rng, [2, 2.5, 3, 1.5]), b: pick(rng, [3, 4, 5]) }),
    pickInput: WHOLE(4, 15),
    rateLabel: "per mile",
    startLabel: "base fare",
    inputSingular: "mile",
    inputPlural: "miles",
    inputVar: "d",
    outputNoun: "total fare",
    outputVar: "F",
    decreasing: false,
    money: true,
    describe: (m, b) =>
      `A taxi company charges a base fare of ${dollars(b)} plus ${dollars(m)} per mile.`,
    askOutput: (n) => `What is the total fare for a ${n}-mile ride?`,
    askInput: (total) => `How many miles long was a ride that cost ${total}?`,
    meanings: {
      rate: "the charge for each mile traveled",
      start: "the base fare charged before any miles are driven",
      input: "the number of miles traveled",
      output: "the total fare for the ride",
    },
  },
  {
    key: "plumber",
    setup: (rng) => ({
      m: pick(rng, [30, 35, 40, 45, 50, 60]),
      b: pick(rng, [40, 45, 50, 60, 75]),
    }),
    pickInput: WHOLE(2, 8),
    rateLabel: "per hour",
    startLabel: "service-call fee",
    inputSingular: "hour",
    inputPlural: "hours",
    inputVar: "h",
    outputNoun: "total cost",
    outputVar: "C",
    decreasing: false,
    money: true,
    comparable: true,
    describe: (m, b) =>
      `A plumber charges a ${dollars(b)} service-call fee plus ${dollars(m)} per hour of work.`,
    askOutput: (n) => `What is the total cost for a job that takes ${n} ${plural(n, "hour", "hours")}?`,
    askInput: (total) => `How many hours did a job take if the total cost was ${total}?`,
    meanings: {
      rate: "the charge for each hour of work",
      start: "the one-time service-call fee",
      input: "the number of hours worked",
      output: "the total cost of the job",
    },
  },
  {
    key: "gym",
    setup: (rng) => ({
      m: pick(rng, [20, 25, 30, 35, 40]),
      b: pick(rng, [25, 50, 60, 75, 100]),
    }),
    pickInput: WHOLE(3, 12),
    rateLabel: "per month",
    startLabel: "sign-up fee",
    inputSingular: "month",
    inputPlural: "months",
    inputVar: "n",
    outputNoun: "total cost",
    outputVar: "C",
    decreasing: false,
    money: true,
    comparable: true,
    describe: (m, b) =>
      `A gym charges a one-time sign-up fee of ${dollars(b)} and ${dollars(m)} per month.`,
    askOutput: (n) => `What is the total cost of a membership for ${n} months?`,
    askInput: (total) => `For how many months was a member charged if the total cost was ${total}?`,
    meanings: {
      rate: "the cost of each month of membership",
      start: "the one-time sign-up fee",
      input: "the number of months of membership",
      output: "the total cost of the membership",
    },
  },
  {
    key: "car-rental",
    setup: (rng) => ({ m: pick(rng, [0.2, 0.25, 0.5]), b: pick(rng, [30, 40, 45, 50]) }),
    pickInput: (rng) => 20 * randInt(rng, 2, 10),
    rateLabel: "per mile",
    startLabel: "daily rate",
    inputSingular: "mile",
    inputPlural: "miles",
    inputVar: "d",
    outputNoun: "total cost for one day",
    outputVar: "C",
    decreasing: false,
    money: true,
    describe: (m, b) =>
      `A car rental company charges ${dollars(b)} per day plus ${dollars(m)} for each mile driven.`,
    askOutput: (n) => `What is the total cost for one day if the car is driven ${n} miles?`,
    askInput: (total) => `How many miles was the car driven if the one-day cost was ${total}?`,
    meanings: {
      rate: "the charge for each mile driven",
      start: "the daily rental rate before any miles are driven",
      input: "the number of miles driven",
      output: "the total cost for the day",
    },
  },
  {
    key: "savings",
    setup: (rng) => ({
      m: pick(rng, [10, 15, 20, 25, 30]),
      b: pick(rng, [50, 80, 100, 120, 150]),
    }),
    pickInput: WHOLE(4, 16),
    rateLabel: "per week",
    startLabel: "starting balance",
    inputSingular: "week",
    inputPlural: "weeks",
    inputVar: "w",
    outputNoun: "account balance",
    outputVar: "B",
    decreasing: false,
    money: true,
    describe: (m, b) =>
      `Maria opens a savings account with ${dollars(b)} and deposits ${dollars(m)} every week.`,
    askOutput: (n) => `What is the balance after ${n} weeks?`,
    askInput: (total) => `After how many weeks will the balance be ${total}?`,
    meanings: {
      rate: "the amount deposited each week",
      start: "the amount the account was opened with",
      input: "the number of weeks",
      output: "the balance in the account",
    },
  },
  {
    key: "fundraiser",
    setup: (rng) => ({
      m: pick(rng, [5, 8, 10, 12, 15]),
      b: pick(rng, [100, 150, 200, 250]),
    }),
    pickInput: WHOLE(10, 60),
    rateLabel: "per ticket",
    startLabel: "donation",
    inputSingular: "ticket",
    inputPlural: "tickets",
    inputVar: "t",
    outputNoun: "total amount raised",
    outputVar: "R",
    decreasing: false,
    money: true,
    describe: (m, b) =>
      `A school club receives a ${dollars(b)} donation and sells raffle tickets for ${dollars(m)} each.`,
    askOutput: (n) => `How much money will the club have raised after selling ${n} tickets?`,
    askInput: (total) => `How many tickets must the club sell to raise a total of ${total}?`,
    meanings: {
      rate: "the price of each ticket",
      start: "the donation received before any tickets were sold",
      input: "the number of tickets sold",
      output: "the total amount raised",
    },
  },
  {
    key: "commission",
    setup: (rng) => ({
      m: pick(rng, [20, 25, 40, 50]),
      b: pick(rng, [300, 350, 400, 500]),
    }),
    pickInput: WHOLE(3, 15),
    rateLabel: "per sale",
    startLabel: "weekly salary",
    inputSingular: "sale",
    inputPlural: "sales",
    inputVar: "s",
    outputNoun: "weekly pay",
    outputVar: "P",
    decreasing: false,
    money: true,
    comparable: true,
    describe: (m, b) =>
      `A salesperson earns a weekly salary of ${dollars(b)} plus a commission of ${dollars(m)} for each sale.`,
    askOutput: (n) => `What is the weekly pay in a week with ${n} sales?`,
    askInput: (total) => `How many sales were made in a week when the pay was ${total}?`,
    meanings: {
      rate: "the commission earned on each sale",
      start: "the weekly salary earned even with no sales",
      input: "the number of sales made",
      output: "the total weekly pay",
    },
  },
  {
    key: "fuel-efficiency",
    setup: (rng) => ({ m: pick(rng, [20, 24, 25, 28, 30, 32, 35]), b: 0 }),
    pickInput: WHOLE(4, 12),
    rateLabel: "per gallon",
    startLabel: "starting distance",
    inputSingular: "gallon",
    inputPlural: "gallons",
    inputVar: "g",
    outputNoun: "distance traveled",
    outputVar: "M",
    decreasing: false,
    money: false,
    unit: "miles",
    describe: (m) => `A car travels ${m} miles on each gallon of gas.`,
    askOutput: (n) => `How far can the car travel on ${n} gallons?`,
    askInput: (total) => `How many gallons are needed to travel ${total}?`,
    meanings: {
      rate: "the number of miles the car travels per gallon",
      start: "the distance traveled before using any gas",
      input: "the number of gallons of gas used",
      output: "the total distance traveled",
    },
  },
  {
    key: "fuel-remaining",
    setup: (rng) => ({ m: pick(rng, [2, 2.5, 3]), b: randInt(rng, 12, 18) }),
    pickInput: WHOLE(1, 4),
    rateLabel: "per hour",
    startLabel: "starting amount of fuel",
    inputSingular: "hour",
    inputPlural: "hours",
    inputVar: "h",
    outputNoun: "fuel remaining",
    outputVar: "f",
    decreasing: true,
    money: false,
    unit: "gallons",
    describe: (m, b) => `A truck starts with ${b} gallons of fuel and uses ${m} gallons per hour.`,
    askOutput: (n) => `How many gallons remain after ${n} ${plural(n, "hour", "hours")}?`,
    askInput: (total) => `After how many hours will ${total} of fuel remain?`,
    meanings: {
      rate: "the number of gallons used each hour",
      start: "the amount of fuel the truck started with",
      input: "the number of hours driven",
      output: "the amount of fuel remaining",
    },
  },
  {
    key: "candle",
    setup: (rng) => ({ m: pick(rng, [2, 3, 4]), b: pick(rng, [20, 24, 25, 30, 36]) }),
    pickInput: WHOLE(2, 5),
    rateLabel: "per hour",
    startLabel: "starting height",
    inputSingular: "hour",
    inputPlural: "hours",
    inputVar: "h",
    outputNoun: "height of the candle",
    outputVar: "H",
    decreasing: true,
    money: false,
    unit: "cm",
    describe: (m, b) => `A candle is ${b} cm tall and burns down ${m} cm each hour.`,
    askOutput: (n) => `How tall is the candle after ${n} ${plural(n, "hour", "hours")}?`,
    askInput: (total) => `After how many hours will the candle be ${total} tall?`,
    meanings: {
      rate: "the number of centimeters the candle burns each hour",
      start: "the height of the candle before it is lit",
      input: "the number of hours the candle has burned",
      output: "the height of the candle",
    },
  },
  {
    key: "water-tank",
    setup: (rng) => ({
      m: pick(rng, [10, 15, 20, 25, 30]),
      b: pick(rng, [200, 240, 300, 360, 400]),
    }),
    pickInput: WHOLE(2, 7),
    rateLabel: "per minute",
    startLabel: "starting volume",
    inputSingular: "minute",
    inputPlural: "minutes",
    inputVar: "t",
    outputNoun: "water remaining",
    outputVar: "W",
    decreasing: true,
    money: false,
    unit: "gallons",
    describe: (m, b) => `A tank holds ${b} gallons of water and drains at ${m} gallons per minute.`,
    askOutput: (n) => `How much water is left after ${n} ${plural(n, "minute", "minutes")}?`,
    askInput: (total) => `After how many minutes will ${total} of water remain?`,
    meanings: {
      rate: "the number of gallons drained each minute",
      start: "the amount of water in the tank before it starts draining",
      input: "the number of minutes the tank has been draining",
      output: "the amount of water left in the tank",
    },
  },
  {
    key: "gift-card",
    setup: (rng) => ({ m: pick(rng, [4, 5, 6, 8, 10]), b: pick(rng, [50, 60, 75, 80, 100]) }),
    pickInput: WHOLE(2, 6),
    rateLabel: "per visit",
    startLabel: "starting balance",
    inputSingular: "visit",
    inputPlural: "visits",
    inputVar: "v",
    outputNoun: "balance on the card",
    outputVar: "B",
    decreasing: true,
    money: true,
    describe: (m, b) =>
      `A coffee shop gift card starts with ${dollars(b)}. Each visit, ${dollars(m)} is spent from the card.`,
    askOutput: (n) => `What is the balance on the card after ${n} ${plural(n, "visit", "visits")}?`,
    askInput: (total) => `After how many visits will the balance be ${total}?`,
    meanings: {
      rate: "the amount spent on each visit",
      start: "the amount the gift card started with",
      input: "the number of visits",
      output: "the balance left on the card",
    },
  },
];

function linearValue(s: LinearScenario, m: number, b: number, n: number): number {
  const v = s.decreasing ? b - m * n : m * n + b;
  return Math.round(v * 100) / 100;
}

/** Pick an input that keeps decreasing scenarios non-negative. */
function linearInput(rng: () => number, s: LinearScenario, m: number, b: number): number {
  let n = s.pickInput(rng, m, b);
  if (s.decreasing && m * n >= b) n = Math.max(1, Math.floor((b - 1) / m));
  return n;
}

function fmtOutput(s: LinearScenario, v: number): string {
  if (s.money) return dollars(v);
  return `${Math.round(v * 100) / 100} ${s.unit ?? ""}`.trim();
}

function fmtCoef(m: number): string {
  return Number.isInteger(m) ? String(m) : String(Math.round(m * 100) / 100);
}

/** "C = 30h + 45", "H = 24 − 3h", or "M = 30g" when b = 0. */
function linearEquation(s: LinearScenario, m: number, b: number): string {
  const mx = `${fmtCoef(m)}${s.inputVar}`;
  if (b === 0) return `${s.outputVar} = ${mx}`;
  if (s.decreasing) return `${s.outputVar} = ${fmtCoef(b)} − ${mx}`;
  return `${s.outputVar} = ${mx} + ${fmtCoef(b)}`;
}

/** Three distinct formatted distractors that differ from the correct value. */
function numericDistractors(
  correct: number,
  candidates: number[],
  fmt: (v: number) => string
): string[] {
  const out: string[] = [];
  const seen = new Set<string>([fmt(correct)]);
  for (const c of candidates) {
    const f = fmt(Math.round(c * 100) / 100);
    if (c < 0 || seen.has(f)) continue;
    seen.add(f);
    out.push(f);
    if (out.length === 3) break;
  }
  return out;
}

function finish(
  template: QuestionTemplate,
  rng: () => number,
  params: Record<string, string | number>,
  partial: ReturnType<QuestionTemplate["generate"]>,
  calculatorAllowed: boolean,
  position: number
): GeneratedQuestion {
  const fingerprint = fingerprintOf(template.id, params);
  return {
    id: `gen-${template.id}-${fingerprint.slice(0, 10)}-${position}`,
    subjectId: "math",
    templateId: template.id,
    fingerprint,
    calculatorAllowed,
    type: partial.type,
    prompt: partial.prompt,
    options: partial.options,
    correctAnswer: partial.correctAnswer,
    explanation: partial.explanation,
    topic: partial.topic ?? template.topic,
    figureSvg: partial.figureSvg,
  };
}

const templates: QuestionTemplate[] = [
  {
    id: "frac-subtract",
    topic: "fractions",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const den1 = pick(rng, [4, 5, 6, 8, 10, 12]);
      const den2 = pick(rng, [3, 4, 5, 6, 8].filter((d) => d !== den1));
      const num1 = randInt(rng, Math.ceil(den1 / 2), den1 - 1);
      const num2 = randInt(rng, 1, Math.floor(den2 / 2) || 1);
      const common = (den1 * den2) / gcd(den1, den2);
      const resN = (num1 * common) / den1 - (num2 * common) / den2;
      const [sn, sd] = simplifyFraction(Math.max(resN, 1), common);
      const correct = `${sn}/${sd}`;
      return {
        type: "multiple_choice",
        topic: "fractions",
        prompt: `What is ${num1}/${den1} − ${num2}/${den2}?`,
        options: uniqueOptions(rng, correct, [
          `${sn + 1}/${sd}`,
          `${sn}/${sd + 1}`,
          `${Math.max(1, sn - 1)}/${sd}`,
        ]),
        correctAnswer: correct,
        explanation: `Common denominator ${common}: result ${correct}.`,
      };
    },
  },
  {
    id: "integer-chain",
    topic: "integers",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const a = randInt(rng, -12, -2);
      const b = randInt(rng, 5, 20);
      const c = randInt(rng, 1, 8);
      const correct = String(a + b - c);
      return {
        type: "short_answer",
        topic: "integers",
        prompt: `Evaluate: (${a}) + ${b} − ${c}.`,
        correctAnswer: correct,
        explanation: `${a} + ${b} = ${a + b}; ${a + b} − ${c} = ${correct}.`,
      };
    },
  },
  {
    id: "distribute-combine",
    topic: "algebra",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const k = randInt(rng, 2, 5);
      const m = randInt(rng, 2, 6);
      const n = randInt(rng, 1, 8);
      const p = randInt(rng, 2, 7);
      const coef = k * m + p;
      const constTerm = -k * n;
      const correct = `${coef}x ${constTerm < 0 ? "−" : "+"} ${Math.abs(constTerm)}`;
      const wrong1 = `${k * m}x ${constTerm < 0 ? "−" : "+"} ${Math.abs(constTerm)}`;
      const wrong2 = `${coef}x ${constTerm < 0 ? "−" : "+"} ${n}`;
      const wrong3 = `${k + m + p}x − ${k * n}`;
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt: `Which expression is equivalent to ${k}(${m}x − ${n}) + ${p}x?`,
        options: uniqueOptions(rng, correct, [wrong1, wrong2, wrong3]),
        correctAnswer: correct,
        explanation: `Distribute: ${k * m}x − ${k * n} + ${p}x = ${correct}.`,
      };
    },
  },
  {
    id: "fraction-of-recipe",
    topic: "fractions",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const needN = randInt(rng, 1, 3);
      const needD = pick(rng, [2, 3, 4, 5]);
      const halfN = 1;
      const halfD = pick(rng, [2, 3, 4]);
      const resN = needN * halfN;
      const resD = needD * halfD;
      const [sn, sd] = simplifyFraction(resN, resD);
      const correct = `${sn}/${sd} cup`;
      return {
        type: "multiple_choice",
        topic: "fractions",
        prompt: `A recipe needs ${needN}/${needD} cup of oil. You make ${halfN}/${halfD} of the recipe. How much oil do you need?`,
        options: uniqueOptions(rng, correct, [
          `${sn}/${sd + 1} cup`,
          `${sn + 1}/${sd} cup`,
          `${needN}/${needD * 2} cup`,
        ]),
        correctAnswer: correct,
        explanation: `(${halfN}/${halfD})×(${needN}/${needD}) = ${correct}.`,
      };
    },
  },
  {
    id: "diff-of-squares-arith",
    topic: "exponents",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const a = randInt(rng, 4, 12);
      const b = randInt(rng, 2, a - 1);
      const correct = String(a * a - b * b);
      return {
        type: "short_answer",
        topic: "exponents",
        prompt: `What is the value of ${a}² − ${b}²?`,
        correctAnswer: correct,
        explanation: `${a * a} − ${b * b} = ${correct}.`,
      };
    },
  },
  {
    id: "solve-linear",
    topic: "algebra",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const a = randInt(rng, 2, 9);
      const x = randInt(rng, 2, 15);
      const b = randInt(rng, 1, 20);
      const c = a * x + b;
      const correct = String(x);
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt: `Solve for x: ${a}x + ${b} = ${c}.`,
        options: uniqueOptions(rng, correct, [
          String(x + 2),
          String(c - b),
          String(a),
        ]),
        correctAnswer: correct,
        explanation: `${a}x = ${c - b}; x = ${x}.`,
      };
    },
  },
  {
    id: "rect-area",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const l = randInt(rng, 6, 24);
      const w = randInt(rng, 4, 18);
      const correct = String(l * w);
      return {
        type: "short_answer",
        topic: "geometry",
        prompt: `A rectangular garden is ${l} feet long and ${w} feet wide. What is its area in square feet?`,
        correctAnswer: correct,
        explanation: `Area = ${l} × ${w} = ${correct}.`,
      };
    },
  },
  {
    id: "percent-of",
    topic: "percent",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const pct = pick(rng, [10, 15, 20, 25, 30, 40, 50]);
      const base = randInt(rng, 40, 400);
      const rounded = Math.round((base * pct) / 5) * 5; // nicer bases sometimes
      const useBase = pct === 15 || pct === 25 ? base : rounded || base;
      const correct = String((useBase * pct) / 100);
      return {
        type: "multiple_choice",
        topic: "percent",
        prompt: `What is ${pct}% of ${useBase}?`,
        options: uniqueOptions(rng, correct, [
          String(Number(correct) + 4),
          String(useBase * (pct / 10)),
          String(Math.round(useBase * 0.1)),
        ]),
        correctAnswer: correct,
        explanation: `${pct / 100} × ${useBase} = ${correct}.`,
      };
    },
  },
  {
    id: "mean-missing",
    topic: "data",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const a = randInt(rng, 2, 10);
      const b = randInt(rng, 2, 12);
      const c = randInt(rng, 4, 16);
      const mean = randInt(rng, 6, 14);
      const x = mean * 4 - (a + b + c);
      const correct = String(x);
      return {
        type: "multiple_choice",
        topic: "data",
        prompt: `The mean of ${a}, ${b}, ${c}, and x is ${mean}. What is x?`,
        options: uniqueOptions(rng, correct, [
          String(mean),
          String(x + 2),
          String(a + b + c),
        ]),
        correctAnswer: correct,
        explanation: `(${a}+${b}+${c}+x)/4 = ${mean} → x = ${x}.`,
      };
    },
  },
  {
    id: "circle-circ",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const r = randInt(rng, 3, 12);
      const circ = Math.round(2 * 3.14 * r * 10) / 10;
      const correct = String(circ);
      return {
        type: "short_answer",
        topic: "geometry",
        prompt: `A circle has radius ${r} cm. What is its circumference? Use π = 3.14 and round to the nearest tenth.`,
        correctAnswer: correct,
        explanation: `C = 2πr = 2 × 3.14 × ${r} = ${correct}.`,
      };
    },
  },
  {
    id: "discount-price",
    topic: "percent",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const price = pick(rng, [20, 40, 48, 60, 80, 100, 120]);
      const pct = pick(rng, [10, 15, 20, 25, 30]);
      const sale = price - (price * pct) / 100;
      const correct = `$${sale}`;
      return {
        type: "multiple_choice",
        topic: "percent",
        prompt: `A shirt costs $${price} and is discounted ${pct}%. What is the sale price?`,
        options: uniqueOptions(rng, correct, [
          `$${price - pct}`,
          `$${(price * pct) / 100}`,
          `$${price}`,
        ]),
        correctAnswer: correct,
        explanation: `${pct}% of ${price} is ${(price * pct) / 100}; sale = ${correct}.`,
      };
    },
  },
  {
    id: "solve-two-step",
    topic: "algebra",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const x = randInt(rng, 4, 20);
      const inner = randInt(rng, 1, 8);
      const factor = pick(rng, [2, 3, 4, 5]);
      const right = factor * (x - inner);
      // factor(x - inner) = right
      const correct = String(x);
      return {
        type: "short_answer",
        topic: "algebra",
        prompt: `Solve: ${factor}(x − ${inner}) = ${right}. Enter the value of x.`,
        correctAnswer: correct,
        explanation: `x − ${inner} = ${right / factor}; x = ${x}.`,
      };
    },
  },
  {
    id: "pythagorean",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      // Prefer common GED triples; larger triples appear less often.
      const common = [
        [3, 4, 5],
        [5, 12, 13],
        [6, 8, 10],
      ];
      const rare = [
        [7, 24, 25],
        [8, 15, 17],
        [9, 12, 15],
      ];
      const [a, b, c] = pick(rng, rng() < 0.75 ? common : rare);
      const scale = rng() < 0.8 ? 1 : randInt(rng, 2, 3);
      const A = a * scale;
      const B = b * scale;
      const C = c * scale;
      const correct = String(C);
      return {
        type: "multiple_choice",
        topic: "geometry",
        prompt: `A right triangle has legs ${A} and ${B} as shown. Use the Pythagorean theorem (a² + b² = c²). What is the length of the hypotenuse?`,
        options: uniqueOptions(rng, correct, [
          String(A + B),
          String(C + 2),
          String(Math.abs(B - A)),
        ]),
        correctAnswer: correct,
        explanation: `√(${A}²+${B}²) = ${C}.`,
        figureSvg: rightTriangleSvg({ a: A, b: B }),
      };
    },
  },
  {
    id: "ratio-parts",
    topic: "ratios",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const boys = randInt(rng, 2, 5);
      const girls = randInt(rng, 3, 7);
      const part = randInt(rng, 2, 6);
      const total = (boys + girls) * part;
      const girlCount = girls * part;
      const correct = String(girlCount);
      return {
        type: "multiple_choice",
        topic: "ratios",
        prompt: `The ratio of boys to girls in a class is ${boys}:${girls}. If there are ${total} students total, how many are girls?`,
        options: uniqueOptions(rng, correct, [
          String(boys * part),
          String(total / 2),
          String(girls),
        ]),
        correctAnswer: correct,
        explanation: `${boys}+${girls}=${boys + girls} parts; girls = ${girls}×${part} = ${girlCount}.`,
      };
    },
  },
  {
    id: "slope",
    topic: "algebra",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const x1 = randInt(rng, -3, 4);
      const y1 = randInt(rng, -5, 8);
      const run = pick(rng, [2, 3, 4, 5]);
      const rise = randInt(rng, -6, 8) || 2;
      const x2 = x1 + run;
      const y2 = y1 + rise;
      const [sn, sd] = simplifyFraction(rise, run);
      const correct = sd === 1 ? String(sn) : `${sn}/${sd}`;
      return {
        type: "short_answer",
        topic: "algebra",
        prompt: `Find the slope of the line through (${x1}, ${y1}) and (${x2}, ${y2}).`,
        correctAnswer: correct,
        explanation: `m = (${y2}−${y1})/(${x2}−${x1}) = ${correct}.`,
      };
    },
  },
  {
    id: "prism-height",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const l = randInt(rng, 3, 10);
      const w = randInt(rng, 2, 8);
      const h = randInt(rng, 2, 12);
      const v = l * w * h;
      const correct = String(h);
      return {
        type: "multiple_choice",
        topic: "geometry",
        prompt: `The volume of a rectangular prism is V = lwh. If l=${l}, w=${w}, and V=${v}, what is h?`,
        options: uniqueOptions(rng, correct, [
          String(l),
          String(w),
          String(v / l),
        ]),
        correctAnswer: correct,
        explanation: `${v} = ${l}×${w}×h → h = ${h}.`,
      };
    },
  },
  {
    id: "median",
    topic: "data",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const vals = [
        randInt(rng, 1, 5),
        randInt(rng, 6, 10),
        randInt(rng, 11, 15),
        randInt(rng, 16, 20),
        randInt(rng, 21, 30),
      ].sort((a, b) => a - b);
      const correct = String(vals[2]);
      return {
        type: "multiple_choice",
        topic: "data",
        prompt: `Which is the median of the data set: ${vals.join(", ")}?`,
        options: uniqueOptions(rng, correct, [
          String(vals[0]),
          String(vals[1]),
          String(vals[4]),
        ]),
        correctAnswer: correct,
        explanation: `The middle value is ${correct}.`,
      };
    },
  },
  {
    id: "speed",
    topic: "rates",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const hours = pick(rng, [2, 2.5, 3, 3.5, 4, 5]);
      const speed = pick(rng, [40, 45, 50, 55, 60, 65]);
      const miles = speed * hours;
      const correct = String(speed);
      return {
        type: "short_answer",
        topic: "rates",
        prompt: `A car travels ${miles} miles in ${hours} hours at constant speed. What is the speed in miles per hour?`,
        correctAnswer: correct,
        explanation: `${miles} ÷ ${hours} = ${speed}.`,
      };
    },
  },
  {
    id: "square-perimeter-area",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const side = randInt(rng, 5, 20);
      const peri = side * 4;
      const area = side * side;
      const correct = `${area} cm²`;
      return {
        type: "multiple_choice",
        topic: "geometry",
        prompt: `A square has perimeter ${peri} cm. What is the area?`,
        options: uniqueOptions(rng, correct, [
          `${peri} cm²`,
          `${side} cm²`,
          `${peri * side} cm²`,
        ]),
        correctAnswer: correct,
        explanation: `Side = ${peri}/4 = ${side}; area = ${area}.`,
      };
    },
  },
  {
    id: "function-eval",
    topic: "functions",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const m = randInt(rng, 2, 8);
      const b = randInt(rng, -5, 9);
      const x = randInt(rng, 2, 10);
      const y = m * x + b;
      const correct = String(y);
      const bStr = b < 0 ? `− ${Math.abs(b)}` : `+ ${b}`;
      return {
        type: "multiple_choice",
        topic: "functions",
        prompt: `The function f(x) = ${m}x ${bStr}. What is f(${x})?`,
        options: uniqueOptions(rng, correct, [
          String(m + x + b),
          String(m * x),
          String(y + 2),
        ]),
        correctAnswer: correct,
        explanation: `f(${x}) = ${m}(${x}) ${bStr} = ${y}.`,
      };
    },
  },
  {
    id: "simple-interest",
    topic: "finance",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const p = pick(rng, [200, 400, 500, 800, 1000]);
      const r = pick(rng, [2, 3, 4, 5, 6]);
      const t = randInt(rng, 2, 5);
      const i = (p * r * t) / 100;
      const correct = String(i);
      return {
        type: "short_answer",
        topic: "finance",
        prompt: `What is the simple interest on $${p} at ${r}% per year for ${t} years? I = Prt. Enter the interest in dollars (no $ sign).`,
        correctAnswer: correct,
        explanation: `I = ${p} × ${r / 100} × ${t} = ${i}.`,
      };
    },
  },
  {
    id: "system-add",
    topic: "algebra",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const x = randInt(rng, 3, 12);
      const y = randInt(rng, 1, 10);
      const s = x + y;
      const d = x - y;
      const correct = `(${x}, ${y})`;
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt: `Which is a solution to the system: x + y = ${s} and x − y = ${d}?`,
        options: uniqueOptions(rng, correct, [
          `(${y}, ${x})`,
          `(${s}, ${d})`,
          `(${x + 1}, ${y - 1})`,
        ]),
        correctAnswer: correct,
        explanation: `Adding: 2x = ${s + d} → x = ${x}; y = ${y}.`,
      };
    },
  },
  {
    id: "map-scale",
    topic: "ratios",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const scale = pick(rng, [10, 15, 20, 25, 50]);
      const inches = pick(rng, [2, 2.5, 3, 3.5, 4, 5]);
      const miles = inches * scale;
      const correct = String(miles);
      return {
        type: "multiple_choice",
        topic: "ratios",
        prompt: `A map scale is 1 inch : ${scale} miles. Two towns are ${inches} inches apart on the map. How many miles apart are they?`,
        options: uniqueOptions(rng, correct, [
          String(inches + scale),
          String(scale),
          String(inches * 10),
        ]),
        correctAnswer: correct,
        explanation: `${inches} × ${scale} = ${miles}.`,
      };
    },
  },
  {
    id: "triangle-area",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const base = randInt(rng, 6, 24);
      const height = randInt(rng, 4, 18);
      const area = (base * height) / 2;
      const correct = String(area);
      return {
        type: "short_answer",
        topic: "geometry",
        prompt: `A triangle has base ${base} and height ${height}. What is its area?`,
        correctAnswer: correct,
        explanation: `A = (1/2)×${base}×${height} = ${area}.`,
      };
    },
  },
  {
    id: "sqrt-between",
    topic: "roots",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const n = randInt(rng, 6, 14);
      const low = n * n + 1;
      const high = (n + 2) * (n + 2) - 1;
      const correct = String(n + 1);
      return {
        type: "multiple_choice",
        topic: "roots",
        prompt: `Which integer is between √${low} and √${high}?`,
        options: uniqueOptions(rng, correct, [
          String(n),
          String(n + 2),
          String(n + 3),
        ]),
        correctAnswer: correct,
        explanation: `√${n * n}=${n} and √${(n + 1) * (n + 1)}=${n + 1}; ${n + 1} lies between √${low} and √${high}.`,
      };
    },
  },
  {
    id: "worker-days",
    topic: "rates",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const w1 = randInt(rng, 3, 8);
      const d1 = randInt(rng, 6, 16);
      const w2 = w1 + randInt(rng, 1, 4);
      const total = w1 * d1;
      const d2 = total / w2;
      // ensure integer days
      if (!Number.isInteger(d2)) {
        const fixed = total; // regenerate-like adjustment
        const days = Math.round(fixed / w2);
        const correct = String(days);
        return {
          type: "multiple_choice",
          topic: "rates",
          prompt: `If ${w1} workers finish a job in ${d1} days, about how many days would ${w2} workers take at the same rate? (Use whole worker-days; round to nearest day.)`,
          options: uniqueOptions(rng, correct, [
            String(d1),
            String(days + 2),
            String(w1),
          ]),
          correctAnswer: correct,
          explanation: `Worker-days ≈ ${w1 * d1}; ${w1 * d1}/${w2} ≈ ${days}.`,
        };
      }
      const correct = String(d2);
      return {
        type: "multiple_choice",
        topic: "rates",
        prompt: `If ${w1} workers finish a job in ${d1} days, how many days would ${w2} workers take at the same rate? (Assume inverse proportion.)`,
        options: uniqueOptions(rng, correct, [
          String(d1),
          String(d2 + 2),
          String(w1),
        ]),
        correctAnswer: correct,
        explanation: `Total worker-days = ${total}; ${total}/${w2} = ${d2}.`,
      };
    },
  },
  {
    id: "linear-cost",
    topic: "functions",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const per = randInt(rng, 10, 40);
      const fee = randInt(rng, 15, 60);
      const n = randInt(rng, 4, 12);
      const cost = per * n + fee;
      const correct = `$${cost}`;
      return {
        type: "multiple_choice",
        topic: "functions",
        prompt: `A linear model predicts cost C = ${per}n + ${fee} for n items. What is the cost for ${n} items?`,
        options: uniqueOptions(rng, correct, [
          `$${per * n}`,
          `$${cost + fee}`,
          `$${per + fee}`,
        ]),
        correctAnswer: correct,
        explanation: `C = ${per}(${n}) + ${fee} = ${cost}.`,
      };
    },
  },
  {
    id: "carpet-cost",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const l = randInt(rng, 10, 24);
      const w = randInt(rng, 8, 16);
      const rate = pick(rng, [2.5, 3, 3.5, 4, 4.5]);
      const total = l * w * rate;
      const correct = String(total);
      return {
        type: "short_answer",
        topic: "geometry",
        prompt: `A rectangular floor is ${l} ft by ${w} ft. Carpet costs $${rate} per square foot. What is the total cost in dollars? (Enter a number; decimals OK.)`,
        correctAnswer: correct,
        explanation: `Area = ${l * w}; cost = ${l * w} × ${rate} = ${total}.`,
      };
    },
  },
  {
    id: "prob-die",
    topic: "probability",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const faces = [1, 2, 3, 4, 5, 6];
      const a = pick(rng, faces);
      let b = pick(rng, faces);
      while (b === a) b = pick(rng, faces);
      const correct = "1/3";
      return {
        type: "multiple_choice",
        topic: "probability",
        prompt: `Which expression equals the probability of rolling a ${a} or a ${b} on a fair six-sided die?`,
        options: uniqueOptions(rng, correct, ["1/6", "1/2", "2/3"]),
        correctAnswer: correct,
        explanation: `2 favorable outcomes out of 6 → 2/6 = 1/3.`,
      };
    },
  },
  {
    id: "sqrt-perfect",
    topic: "roots",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const n = randInt(rng, 5, 20);
      const correct = String(n);
      return {
        type: "short_answer",
        topic: "roots",
        prompt: `Evaluate √${n * n}.`,
        correctAnswer: correct,
        explanation: `${n} × ${n} = ${n * n}.`,
      };
    },
  },
  {
    id: "sci-notation",
    topic: "scientific-notation",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const coef = pick(rng, [1.5, 2.5, 3.2, 4.5, 6.0]);
      const exp = randInt(rng, 2, 4);
      const value = coef * 10 ** exp;
      const correct = String(value);
      return {
        type: "short_answer",
        topic: "scientific-notation",
        prompt: `Write ${coef} × 10${toSuperscript(exp)} as a whole number.`,
        correctAnswer: correct,
        explanation: `${coef} × ${10 ** exp} = ${value}.`,
      };
    },
  },

  // —— Additional GED coverage: angles, surface area, graphs, inequalities, etc. ——
  {
    id: "triangle-angle-sum",
    topic: "angles",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const a = randInt(rng, 30, 80);
      const b = randInt(rng, 30, 80);
      const c = 180 - a - b;
      if (c <= 0 || c >= 180) {
        return {
          type: "short_answer",
          topic: "angles",
          prompt: "In a triangle, two angles measure 40° and 65°. What is the third angle in degrees?",
          correctAnswer: "75",
          explanation: "180 − 40 − 65 = 75.",
        };
      }
      const correct = String(c);
      return {
        type: "short_answer",
        topic: "angles",
        prompt: `In a triangle, two angles measure ${a}° and ${b}°. What is the third angle in degrees?`,
        correctAnswer: correct,
        explanation: `Angles in a triangle sum to 180°: 180 − ${a} − ${b} = ${c}.`,
      };
    },
  },
  {
    id: "supplementary-angles",
    topic: "angles",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const a = randInt(rng, 20, 160);
      const correct = String(180 - a);
      return {
        type: "multiple_choice",
        topic: "angles",
        prompt: `Two angles are supplementary. One measures ${a}°. What is the other angle?`,
        options: uniqueOptions(rng, correct, [
          String(90 - (a % 90)),
          String(360 - a),
          String(a),
        ]),
        correctAnswer: correct,
        explanation: `Supplementary angles sum to 180°: 180 − ${a} = ${180 - a}.`,
      };
    },
  },
  {
    id: "complementary-angles",
    topic: "angles",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const a = randInt(rng, 15, 75);
      const correct = String(90 - a);
      return {
        type: "multiple_choice",
        topic: "angles",
        prompt: `Two angles are complementary. One measures ${a}°. What is the other angle?`,
        options: uniqueOptions(rng, correct, [
          String(180 - a),
          String(a),
          String(90 + a),
        ]),
        correctAnswer: correct,
        explanation: `Complementary angles sum to 90°: 90 − ${a} = ${90 - a}.`,
      };
    },
  },
  {
    id: "rect-perimeter",
    topic: "geometry",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const l = randInt(rng, 5, 20);
      const w = randInt(rng, 3, 15);
      const correct = String(2 * (l + w));
      return {
        type: "short_answer",
        topic: "geometry",
        prompt: `A rectangle is ${l} units long and ${w} units wide. What is its perimeter?`,
        correctAnswer: correct,
        explanation: `P = 2(${l}+${w}) = ${correct}.`,
      };
    },
  },
  {
    id: "circle-area",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const r = randInt(rng, 2, 12);
      const area = Math.round(3.14 * r * r * 10) / 10;
      const correct = String(area);
      return {
        type: "short_answer",
        topic: "geometry",
        prompt: `A circle has radius ${r}. Using π = 3.14, what is its area? Round to the nearest tenth if needed.`,
        correctAnswer: correct,
        explanation: `A = πr² = 3.14 × ${r}² = ${correct}.`,
      };
    },
  },
  {
    id: "cube-surface-area",
    topic: "surface-area",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const edge = randInt(rng, 2, 12);
      const correct = String(6 * edge * edge);
      return {
        type: "multiple_choice",
        topic: "surface-area",
        prompt: `What is the surface area of a cube with edge length ${edge}? Use SA = 6e².`,
        options: uniqueOptions(rng, correct, [
          String(edge * edge),
          String(edge * edge * edge),
          String(4 * edge * edge),
        ]),
        correctAnswer: correct,
        explanation: `SA = 6e² = 6×${edge}² = ${correct}.`,
      };
    },
  },
  {
    id: "prism-surface-area",
    topic: "surface-area",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const l = randInt(rng, 3, 10);
      const w = randInt(rng, 2, 8);
      const h = randInt(rng, 2, 9);
      const sa = 2 * (l * w + l * h + w * h);
      const correct = String(sa);
      return {
        type: "short_answer",
        topic: "surface-area",
        prompt: `A rectangular prism has length ${l}, width ${w}, and height ${h}. What is its surface area? Use SA = 2(lw + lh + wh).`,
        correctAnswer: correct,
        explanation: `SA = 2(lw+lh+wh) = 2(${l * w}+${l * h}+${w * h}) = ${sa}.`,
      };
    },
  },
  {
    id: "cylinder-volume",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const r = randInt(rng, 2, 6);
      const h = randInt(rng, 4, 10);
      const v = Math.round(3.14 * r * r * h);
      const correct = String(v);
      return {
        type: "multiple_choice",
        topic: "geometry",
        prompt: `A cylinder has radius ${r} and height ${h}. Approximate the volume using V = πr²h and π = 3.14. Round to the nearest whole number.`,
        options: uniqueOptions(rng, correct, [
          String(Math.round(2 * 3.14 * r * h)),
          String(r * r * h),
          String(v + 10),
        ]),
        correctAnswer: correct,
        explanation: `V = πr²h ≈ 3.14×${r}²×${h} ≈ ${v}.`,
      };
    },
  },
  {
    id: "cylinder-surface-area",
    topic: "surface-area",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const r = randInt(rng, 2, 5);
      const h = randInt(rng, 3, 10);
      // SA = 2πr² + 2πrh
      const sa = Math.round(2 * 3.14 * r * r + 2 * 3.14 * r * h);
      const correct = String(sa);
      return {
        type: "short_answer",
        topic: "surface-area",
        prompt: `A cylinder has radius ${r} and height ${h}. Approximate the total surface area using SA = 2πr² + 2πrh and π = 3.14. Round to the nearest whole number.`,
        correctAnswer: correct,
        explanation: `SA ≈ 2πr² + 2πrh ≈ ${sa}.`,
      };
    },
  },
  {
    id: "inequality-solve",
    topic: "inequalities",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const a = randInt(rng, 2, 8);
      const xBound = randInt(rng, 3, 12);
      const b = randInt(rng, 1, 10);
      const right = a * xBound + b;
      // a x + b > right - a  => roughly x > xBound - 1; keep exact: ax + b ≥ right where right = a*xBound+b so x ≥ xBound
      const correct = `x ≥ ${xBound}`;
      return {
        type: "multiple_choice",
        topic: "inequalities",
        prompt: `Which inequality is equivalent to ${a}x + ${b} ≥ ${right}?`,
        options: uniqueOptions(rng, correct, [
          `x ≤ ${xBound}`,
          `x ≥ ${right}`,
          `x > ${b}`,
        ]),
        correctAnswer: correct,
        explanation: `${a}x ≥ ${right - b}; x ≥ ${xBound}.`,
      };
    },
  },
  {
    id: "quadratic-roots-simple",
    topic: "roots",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const r = randInt(rng, 2, 12);
      const correct = String(r);
      return {
        type: "short_answer",
        topic: "roots",
        prompt: `Solve for the positive value of x: x² = ${r * r}.`,
        correctAnswer: correct,
        explanation: `x = ±${r}; the positive solution is ${r}.`,
      };
    },
  },
  {
    id: "mode-range",
    topic: "data",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const mode = randInt(rng, 3, 15);
      const other1 = mode + randInt(rng, 1, 5);
      const other2 = mode - randInt(rng, 1, 3);
      const vals = [mode, mode, mode, other1, other2].sort((a, b) => a - b);
      const range = Math.max(...vals) - Math.min(...vals);
      const askMode = rng() < 0.5;
      if (askMode) {
        const correct = String(mode);
        return {
          type: "multiple_choice",
          topic: "data",
          prompt: `What is the mode of the data set: ${vals.join(", ")}?`,
          options: uniqueOptions(rng, correct, [
            String(other1),
            String(other2),
            String(range),
          ]),
          correctAnswer: correct,
          explanation: `${mode} appears most often.`,
        };
      }
      const correct = String(range);
      return {
        type: "short_answer",
        topic: "data",
        prompt: `What is the range of the data set: ${vals.join(", ")}?`,
        correctAnswer: correct,
        explanation: `Range = max − min = ${Math.max(...vals)} − ${Math.min(...vals)} = ${range}.`,
      };
    },
  },
  {
    id: "table-to-slope",
    topic: "graphs",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const m = pick(rng, [2, 3, -2, 4, -3, 5]);
      const b = randInt(rng, -4, 8);
      const x1 = 1;
      const x2 = 3;
      const y1 = m * x1 + b;
      const y2 = m * x2 + b;
      const correct = String(m);
      return {
        type: "multiple_choice",
        topic: "graphs",
        prompt: `A linear relationship is shown in this table: x=${x1} → y=${y1}; x=${x2} → y=${y2}. What is the slope?`,
        options: uniqueOptions(rng, correct, [
          String(b),
          String(y2 - y1),
          String(m + 1),
        ]),
        correctAnswer: correct,
        explanation: `m = (${y2}−${y1})/(${x2}−${x1}) = ${m}.`,
      };
    },
  },
  {
    id: "table-to-equation",
    topic: "graphs",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const m = pick(rng, [2, 3, -1, 4]);
      const b = randInt(rng, -3, 6);
      const xs = [0, 1, 2];
      const rows = xs.map((x) => `x=${x}, y=${m * x + b}`).join("; ");
      const bStr = b < 0 ? `− ${Math.abs(b)}` : `+ ${b}`;
      const correct = `y = ${m}x ${bStr}`;
      return {
        type: "multiple_choice",
        topic: "graphs",
        prompt: `Which equation matches this table? ${rows}`,
        options: uniqueOptions(rng, correct, [
          `y = ${m}x ${b < 0 ? "+ " + Math.abs(b) : "− " + b}`,
          `y = ${-m}x ${bStr}`,
          `y = ${b}x + ${m}`,
        ]),
        correctAnswer: correct,
        explanation: `When x=0, y=${b}; slope between points is ${m}.`,
      };
    },
  },
  {
    id: "point-on-line",
    topic: "graphs",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const m = randInt(rng, 1, 5);
      const b = randInt(rng, -4, 6);
      const x = randInt(rng, 1, 6);
      const y = m * x + b;
      const bStr = b < 0 ? `− ${Math.abs(b)}` : `+ ${b}`;
      const correct = `(${x}, ${y})`;
      const wrongY = y + pick(rng, [-2, -1, 1, 2]);
      return {
        type: "multiple_choice",
        topic: "graphs",
        prompt: `Which point lies on the line y = ${m}x ${bStr}?`,
        options: uniqueOptions(rng, correct, [
          `(${x}, ${wrongY})`,
          `(${y}, ${x})`,
          `(0, ${m})`,
        ]),
        correctAnswer: correct,
        explanation: `When x=${x}, y=${m}(${x})${bStr.replace("− ", " − ").replace("+ ", " + ")} = ${y}.`,
      };
    },
  },
  {
    id: "parallel-slopes",
    topic: "graphs",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const m = pick(rng, [2, 3, -4, 5, -2]);
      const correct = String(m);
      return {
        type: "multiple_choice",
        topic: "graphs",
        prompt: `A line has slope ${m}. Which slope would a parallel line have?`,
        options: uniqueOptions(rng, correct, [
          String(-m),
          "0",
          String(m + 1),
        ]),
        correctAnswer: correct,
        explanation: "Parallel lines have equal slopes.",
      };
    },
  },
  {
    id: "order-of-operations",
    topic: "integers",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      // GED often mixes parentheses and exponents: a − b(c − d)²
      if (rng() < 0.55) {
        const a = randInt(rng, 12, 24);
        const b = randInt(rng, 2, 4);
        const c = randInt(rng, 3, 6);
        const d = randInt(rng, 1, c - 1);
        const inner = c - d;
        const value = a - b * inner * inner;
        const correct = String(value);
        return {
          type: "multiple_choice",
          topic: "integers",
          prompt: `Simplify using the order of operations: ${a} − ${b}(${c} − ${d})².`,
          options: uniqueOptions(rng, correct, [
            String(a - b * inner), // forgot to square
            String((a - b * inner) * (a - b * inner)), // squared whole leftover
            String(a - b * c - d), // ignored parentheses
            String(b * inner * inner - a), // sign flip
          ]),
          correctAnswer: correct,
          explanation: `Parentheses first: ${c} − ${d} = ${inner}. Then square: ${inner}² = ${inner * inner}. Then multiply: ${b}×${inner * inner} = ${b * inner * inner}. Then subtract: ${a} − ${b * inner * inner} = ${value}.`,
        };
      }
      const a = randInt(rng, 2, 8);
      const b = randInt(rng, 2, 6);
      const c = randInt(rng, 1, 5);
      const d = randInt(rng, 2, 4);
      const correct = String(a + b * c - d);
      return {
        type: "short_answer",
        topic: "integers",
        prompt: `Evaluate: ${a} + ${b} × ${c} − ${d}.`,
        correctAnswer: correct,
        explanation: `Multiply first: ${b}×${c}=${b * c}; then ${a}+${b * c}−${d}=${correct}.`,
      };
    },
  },
  {
    id: "unit-rate",
    topic: "ratios",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const pack = randInt(rng, 2, 8);
      const price = pick(rng, [3.5, 4, 4.5, 5, 6, 7.5, 8]) * pack;
      const rate = price / pack;
      const correct = String(rate);
      return {
        type: "short_answer",
        topic: "ratios",
        prompt: `A pack of ${pack} notebooks costs $${price}. What is the unit price per notebook in dollars?`,
        correctAnswer: correct,
        explanation: `${price} ÷ ${pack} = ${rate}.`,
      };
    },
  },
  {
    id: "absolute-distance",
    topic: "integers",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const a = randInt(rng, -20, -1);
      const b = randInt(rng, 1, 20);
      const correct = String(Math.abs(b - a));
      return {
        type: "short_answer",
        topic: "integers",
        prompt: `On a number line, what is the distance between ${a} and ${b}?`,
        correctAnswer: correct,
        explanation: `|${b} − (${a})| = ${correct}.`,
      };
    },
  },
  {
    id: "percent-increase",
    topic: "percent",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const original = pick(rng, [40, 50, 80, 100, 120, 200]);
      const pct = pick(rng, [10, 15, 20, 25]);
      const result = original * (1 + pct / 100);
      const correct = String(result);
      return {
        type: "multiple_choice",
        topic: "percent",
        prompt: `A value of ${original} increases by ${pct}%. What is the new value?`,
        options: uniqueOptions(rng, correct, [
          String(original + pct),
          String(original * (pct / 100)),
          String(original),
        ]),
        correctAnswer: correct,
        explanation: `${original} × (1 + ${pct / 100}) = ${result}.`,
      };
    },
  },
  {
    id: "sphere-volume",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const r = pick(rng, [3, 4, 5]);
      // V = 4/3 π r^3 with π=3.14
      const v = Math.round((4 / 3) * 3.14 * r * r * r);
      const correct = String(v);
      return {
        type: "multiple_choice",
        topic: "geometry",
        prompt: `A sphere has radius ${r}. Approximate the volume using V = (4/3)πr³ and π = 3.14. Round to the nearest whole number.`,
        options: uniqueOptions(rng, correct, [
          String(Math.round(4 * 3.14 * r * r)),
          String(Math.round(3.14 * r * r * r)),
          String(v + 20),
        ]),
        correctAnswer: correct,
        explanation: `V ≈ (4/3)×3.14×${r}³ ≈ ${v}.`,
      };
    },
  },

  // —— Gap fill: visual graphs, richer fractions/decimals, probability, finance, data, angles, geometry ——
  {
    id: "line-from-graph",
    topic: "graphs",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const m = pick(rng, [1, 2, 3, -1, -2]);
      const b = randInt(rng, 0, 4);
      const correct = String(m);
      return {
        type: "multiple_choice",
        topic: "graphs",
        prompt: "What is the slope of the line shown on the graph?",
        options: uniqueOptions(rng, correct, [
          String(b),
          String(-m),
          String(m + 1),
        ]),
        correctAnswer: correct,
        explanation: `The line rises/runs with slope ${m} (y-intercept ${b}).`,
        figureSvg: coordPlaneLineSvg({ m, b }),
      };
    },
  },
  {
    id: "intercept-from-graph",
    topic: "graphs",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const m = pick(rng, [1, 2, -1, 3]);
      const b = randInt(rng, 1, 5);
      const correct = String(b);
      return {
        type: "multiple_choice",
        topic: "graphs",
        prompt: "What is the y-intercept of the line shown?",
        options: uniqueOptions(rng, correct, [
          String(m),
          String(b + 1),
          String(0),
        ]),
        correctAnswer: correct,
        explanation: `The line crosses the y-axis at (0, ${b}).`,
        figureSvg: coordPlaneLineSvg({ m, b }),
      };
    },
  },
  {
    id: "frac-add",
    topic: "fractions",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const d = pick(rng, [6, 8, 10, 12]);
      const n1 = randInt(rng, 1, Math.floor(d / 2));
      const n2 = randInt(rng, 1, Math.floor(d / 2));
      const [sn, sd] = simplifyFraction(n1 + n2, d);
      const correct = sd === 1 ? String(sn) : `${sn}/${sd}`;
      return {
        type: "multiple_choice",
        topic: "fractions",
        prompt: `What is ${n1}/${d} + ${n2}/${d}?`,
        options: uniqueOptions(rng, correct, [
          `${n1 + n2}/${d * 2}`,
          `${Math.abs(n1 - n2)}/${d}`,
          `${n1 + n2}/${d + d}`,
        ]),
        correctAnswer: correct,
        explanation: `Same denominator: (${n1}+${n2})/${d} = ${correct}.`,
      };
    },
  },
  {
    id: "frac-multiply",
    topic: "fractions",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const a = randInt(rng, 1, 4);
      const b = pick(rng, [3, 4, 5, 6]);
      const c = randInt(rng, 1, 4);
      const d = pick(rng, [3, 4, 5, 6].filter((x) => x !== b));
      const [sn, sd] = simplifyFraction(a * c, b * d);
      const correct = sd === 1 ? String(sn) : `${sn}/${sd}`;
      return {
        type: "multiple_choice",
        topic: "fractions",
        prompt: `What is ${a}/${b} × ${c}/${d}?`,
        options: uniqueOptions(rng, correct, [
          `${a + c}/${b + d}`,
          `${a * c}/${b}`,
          `${a}/${b * d}`,
        ]),
        correctAnswer: correct,
        explanation: `Multiply numerators and denominators: ${a * c}/${b * d} = ${correct}.`,
      };
    },
  },
  {
    id: "mixed-number-simplify",
    topic: "fractions",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const whole = randInt(rng, 1, 4);
      const den = pick(rng, [3, 4, 5, 6, 8]);
      const num = randInt(rng, 1, den - 1);
      const improper = whole * den + num;
      const [sn, sd] = simplifyFraction(improper, den);
      const correct = sd === 1 ? String(sn) : `${sn}/${sd}`;
      return {
        type: "multiple_choice",
        topic: "fractions",
        prompt: `Write ${whole} ${num}/${den} as an improper fraction in simplest form.`,
        options: uniqueOptions(rng, correct, [
          `${improper}/${den * 2}`,
          `${whole * num}/${den}`,
          `${improper + 1}/${den}`,
        ]),
        correctAnswer: correct,
        explanation: `${whole}×${den}+${num} = ${improper}, so ${improper}/${den} = ${correct}.`,
      };
    },
  },
  {
    id: "decimal-place-value",
    topic: "decimals",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const tenths = randInt(rng, 1, 9);
      const hundredths = randInt(rng, 0, 9);
      const thousandths = randInt(rng, 1, 9);
      const value = (tenths / 10 + hundredths / 100 + thousandths / 1000).toFixed(3);
      const place = pick(rng, [
        { name: "tenths", digit: tenths },
        { name: "hundredths", digit: hundredths },
        { name: "thousandths", digit: thousandths },
      ] as const);
      const correct = String(place.digit);
      return {
        type: "multiple_choice",
        topic: "decimals",
        prompt: `In the number ${value}, what digit is in the ${place.name} place?`,
        options: uniqueOptions(rng, correct, [
          String(tenths === place.digit ? hundredths : tenths),
          String(thousandths === place.digit ? hundredths : thousandths),
          String((place.digit + 1) % 10),
        ]),
        correctAnswer: correct,
        explanation: `In ${value}, the ${place.name} digit is ${place.digit}.`,
      };
    },
  },
  {
    id: "decimal-compare-ops",
    topic: "decimals",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const a = (randInt(rng, 15, 85) / 10).toFixed(1);
      const b = (randInt(rng, 15, 85) / 10).toFixed(1);
      const op = Number(a) >= Number(b) ? "−" : "+";
      const result =
        op === "−"
          ? (Number(a) - Number(b)).toFixed(1)
          : (Number(a) + Number(b)).toFixed(1);
      const correct = result;
      return {
        type: "multiple_choice",
        topic: "decimals",
        prompt: `Compute ${a} ${op} ${b}.`,
        options: uniqueOptions(rng, correct, [
          (Number(result) + 0.1).toFixed(1),
          (Number(result) - 0.1).toFixed(1),
          (Number(a) + Number(b)).toFixed(1) === correct
            ? (Number(a) - Number(b)).toFixed(1)
            : (Number(a) + Number(b)).toFixed(1),
        ]),
        correctAnswer: correct,
        explanation: `${a} ${op} ${b} = ${correct}.`,
      };
    },
  },
  {
    id: "two-event-and",
    topic: "probability",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const red = randInt(rng, 2, 5);
      const blue = randInt(rng, 2, 5);
      const total = red + blue;
      // with replacement: P(red then blue)
      const [sn, sd] = simplifyFraction(red * blue, total * total);
      const correct = `${sn}/${sd}`;
      return {
        type: "multiple_choice",
        topic: "probability",
        prompt: `A bag has ${red} red and ${blue} blue marbles. A marble is drawn, replaced, then another is drawn. What is P(red then blue)?`,
        options: uniqueOptions(rng, correct, [
          `${red}/${total}`,
          `${blue}/${total}`,
          `${red + blue}/${total * total}`,
        ]),
        correctAnswer: correct,
        explanation: `(${red}/${total})×(${blue}/${total}) = ${correct}.`,
      };
    },
  },
  {
    id: "spinner-prob",
    topic: "probability",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const colors = [
        { label: "R", color: "#f5a3a3" },
        { label: "B", color: "#a3c4f5" },
        { label: "G", color: "#a8e0b7" },
        { label: "Y", color: "#f5e6a3" },
      ];
      const n = pick(rng, [3, 4]);
      const slices = colors.slice(0, n);
      const target = slices[0].label;
      const [sn, sd] = simplifyFraction(1, n);
      const correct = sd === 1 ? String(sn) : `${sn}/${sd}`;
      return {
        type: "multiple_choice",
        topic: "probability",
        prompt: `The spinner is divided into ${n} equal sections. What is P(landing on ${target})?`,
        options: uniqueOptions(rng, correct, [
          `${n - 1}/${n}`,
          "1",
          `1/${n + 1}`,
        ]),
        correctAnswer: correct,
        explanation: `Equal sections → 1/${n} = ${correct}.`,
        figureSvg: spinnerSvg({ slices }),
      };
    },
  },
  {
    id: "two-way-table",
    topic: "data",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const boysYes = randInt(rng, 4, 12);
      const boysNo = randInt(rng, 3, 10);
      const girlsYes = randInt(rng, 4, 12);
      const girlsNo = randInt(rng, 3, 10);
      const totalYes = boysYes + girlsYes;
      const total = boysYes + boysNo + girlsYes + girlsNo;
      const ask = pick(rng, ["yes", "boys"] as const);
      const correct =
        ask === "yes" ? String(totalYes) : String(boysYes + boysNo);
      return {
        type: "multiple_choice",
        topic: "data",
        prompt:
          ask === "yes"
            ? `A survey of students:\nBoys — Yes: ${boysYes}, No: ${boysNo}\nGirls — Yes: ${girlsYes}, No: ${girlsNo}\nHow many students said Yes?`
            : `A survey of students:\nBoys — Yes: ${boysYes}, No: ${boysNo}\nGirls — Yes: ${girlsYes}, No: ${girlsNo}\nHow many boys were surveyed?`,
        options: uniqueOptions(rng, correct, [
          String(total),
          String(girlsYes + girlsNo),
          String(boysYes + girlsYes === Number(correct) ? boysNo + girlsNo : boysYes + girlsYes),
        ]),
        correctAnswer: correct,
        explanation:
          ask === "yes"
            ? `${boysYes}+${girlsYes} = ${totalYes}.`
            : `${boysYes}+${boysNo} = ${boysYes + boysNo}.`,
      };
    },
  },
  {
    id: "box-plot-read",
    topic: "data",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const min = randInt(rng, 2, 8);
      const q1 = min + randInt(rng, 2, 4);
      const median = q1 + randInt(rng, 2, 5);
      const q3 = median + randInt(rng, 2, 5);
      const max = q3 + randInt(rng, 2, 6);
      const ask = rng() < 0.7 ? ("median" as const) : ("iqr" as const);
      const correct =
        ask === "median" ? String(median) : String(q3 - q1);
      return {
        type: "multiple_choice",
        topic: "data",
        prompt:
          ask === "median"
            ? "According to the box plot, what is the median?"
            : "The interquartile range (IQR) is Q3 − Q1. According to the box plot, what is the IQR?",
        options: uniqueOptions(rng, correct, [
          String(ask === "median" ? q1 : median),
          String(ask === "median" ? q3 : max - min),
          String(ask === "median" ? max : q1),
        ]),
        correctAnswer: correct,
        explanation:
          ask === "median"
            ? `The middle line of the box is at ${median}.`
            : `IQR = Q3 − Q1 = ${q3} − ${q1} = ${q3 - q1}.`,
        figureSvg: boxPlotSvg({ min, q1, median, q3, max }),
      };
    },
  },
  {
    id: "scatter-trend",
    topic: "data",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const up = rng() < 0.5;
      const points = [1, 2, 3, 4, 5].map((x) => ({
        x,
        y: up
          ? x + randInt(rng, 0, 1)
          : 8 - x + randInt(rng, 0, 1),
      }));
      const correct = up ? "positive" : "negative";
      return {
        type: "multiple_choice",
        topic: "data",
        prompt: "Which best describes the association in the scatter plot?",
        options: uniqueOptions(rng, correct, [
          up ? "negative" : "positive",
          "none",
          "circular",
        ]),
        correctAnswer: correct,
        explanation: `The points trend ${correct}ly as x increases.`,
        figureSvg: scatterSvg({ points }),
      };
    },
  },
  {
    id: "transversal-parallel",
    topic: "angles",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const marked = pick(rng, [55, 60, 65, 70, 75, 110, 115, 120]);
      // corresponding / alternate interior equal when parallels
      const alternate = rng() < 0.5;
      const relation = alternate ? "alternate interior angle" : "corresponding angle";
      const correct = String(marked);
      return {
        type: "multiple_choice",
        topic: "angles",
        prompt:
          `Lines ℓ₁ and ℓ₂ are parallel, cut by a transversal. The marked angle is shown. What is the measure of the angle marked “?” (${relation})?`,
        options: uniqueOptions(rng, correct, [
          String(180 - marked),
          String(90),
          String(marked + 10),
        ]),
        correctAnswer: correct,
        explanation: alternate
          ? `Alternate interior angles formed by a transversal of parallel lines are congruent (${marked}°).`
          : `Corresponding angles formed by a transversal of parallel lines are congruent (${marked}°).`,
        figureSvg: transversalSvg({ markedAngle: marked }),
      };
    },
  },
  {
    id: "similar-triangles",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const a = pick(rng, [3, 4, 5, 6]);
      const b = pick(rng, [4, 5, 6, 8].filter((x) => x !== a));
      const scale = pick(rng, [2, 3]);
      const a2 = a * scale;
      const correct = String(b * scale);
      return {
        type: "multiple_choice",
        topic: "geometry",
        prompt: `The triangles are similar. Corresponding sides ${a} and ${a2} match. If another side on the smaller triangle is ${b}, what is the corresponding side on the larger triangle?`,
        options: uniqueOptions(rng, correct, [
          String(b + scale),
          String(a2),
          String(b * scale + 1),
        ]),
        correctAnswer: correct,
        explanation: `Scale factor ${a2}/${a} = ${scale}, so ${b}×${scale} = ${correct}.`,
        figureSvg: similarTrianglesSvg({ a, b, a2 }),
      };
    },
  },
  {
    id: "trapezoid-area",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const b1 = randInt(rng, 6, 14);
      const b2 = randInt(rng, 4, 12);
      const h = randInt(rng, 3, 9);
      const area = Math.round(((b1 + b2) / 2) * h);
      const correct = String(area);
      return {
        type: "multiple_choice",
        topic: "geometry",
        prompt: `A trapezoid has bases ${b1} and ${b2} and height ${h}. What is its area? Use A = ½(b₁ + b₂)h.`,
        options: uniqueOptions(rng, correct, [
          String(b1 + b2 + h),
          String(b1 * b2 * h),
          String(((b1 + b2) / 2) * h + 2),
        ]),
        correctAnswer: correct,
        explanation: `A = ½(${b1}+${b2})×${h} = ${area}.`,
      };
    },
  },
  {
    id: "cone-volume",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const r = randInt(rng, 3, 5);
      const h = randInt(rng, 4, 9);
      const v = Math.round((1 / 3) * 3.14 * r * r * h);
      const correct = String(v);
      return {
        type: "multiple_choice",
        topic: "geometry",
        prompt: `A cone has radius ${r} and height ${h}. Using V = (1/3)πr²h and π ≈ 3.14, what is its volume to the nearest whole number?`,
        options: uniqueOptions(rng, correct, [
          String(Math.round(3.14 * r * r * h)),
          String(Math.round(3.14 * r * r)),
          String(v + 10),
        ]),
        correctAnswer: correct,
        explanation: `V = (1/3)πr²h ≈ (1/3)×3.14×${r}²×${h} ≈ ${v}.`,
      };
    },
  },

  // —— GED curriculum fill: algebra, equations, expressions ——
  {
    // Real-world linear model: evaluate y = mx + b for a given input.
    id: "linear-model-evaluate",
    topic: "algebra",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const s = pick(rng, linearScenarios);
      const { m, b } = s.setup(rng);
      const n = linearInput(rng, s, m, b);
      const value = linearValue(s, m, b, n);
      const fmt = (v: number) => fmtOutput(s, v);
      const correct = fmt(value);
      const withEquation = rng() < 0.5;
      const eq = linearEquation(s, m, b);
      const prompt = withEquation
        ? `${s.describe(m, b)} The ${s.outputNoun} ${s.outputVar} for ${s.inputVar} ${s.inputPlural} is given by ${eq}. ${s.askOutput(n)}`
        : `${s.describe(m, b)} ${s.askOutput(n)}`;
      const distractors = numericDistractors(
        value,
        s.decreasing
          ? [b + m * n, m * n, b - m, b - n, linearValue(s, m, b, n - 1)]
          : [m * n, b + n, m + b, linearValue(s, m, b, n + 1), m * n + 2 * b],
        fmt
      );
      const work = s.decreasing
        ? `${s.outputVar} = ${fmtCoef(b)} − ${fmtCoef(m)}(${n}) = ${correct}`
        : b === 0
          ? `${s.outputVar} = ${fmtCoef(m)}(${n}) = ${correct}`
          : `${s.outputVar} = ${fmtCoef(m)}(${n}) + ${fmtCoef(b)} = ${correct}`;
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt,
        options: uniqueOptions(rng, correct, distractors),
        correctAnswer: correct,
        explanation: `Substitute ${s.inputVar} = ${n}: ${work}.`,
      };
    },
  },
  {
    // Real-world linear model: given the output, solve for the input.
    id: "linear-model-solve-input",
    topic: "algebra",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const s = pick(rng, linearScenarios);
      const { m, b } = s.setup(rng);
      const n = linearInput(rng, s, m, b);
      const total = linearValue(s, m, b, n);
      const totalStr = fmtOutput(s, total);
      const correct = String(n);
      const prompt = `${s.describe(m, b)} ${s.askInput(totalStr)}`;
      const steps = s.decreasing
        ? `${fmtCoef(b)} − ${fmtCoef(m)}${s.inputVar} = ${fmtCoef(total)}, so ${fmtCoef(m)}${s.inputVar} = ${fmtCoef(b - total)} and ${s.inputVar} = ${n}`
        : b === 0
          ? `${fmtCoef(m)}${s.inputVar} = ${fmtCoef(total)}, so ${s.inputVar} = ${fmtCoef(total)} ÷ ${fmtCoef(m)} = ${n}`
          : `${fmtCoef(m)}${s.inputVar} + ${fmtCoef(b)} = ${fmtCoef(total)}, so ${fmtCoef(m)}${s.inputVar} = ${fmtCoef(total - b)} and ${s.inputVar} = ${n}`;
      if (rng() < 0.4) {
        return {
          type: "short_answer",
          topic: "algebra",
          prompt: `${prompt} Enter the number of ${s.inputPlural}.`,
          correctAnswer: correct,
          explanation: `${steps}.`,
        };
      }
      const distractors = numericDistractors(
        n,
        [
          Math.round(total / m),
          Math.round(Math.abs(total - b)),
          n + 1,
          n - 1,
          n + 2,
          Math.round((total + b) / m),
        ],
        (v) => String(v)
      );
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt,
        options: uniqueOptions(rng, correct, distractors),
        correctAnswer: correct,
        explanation: `${steps}.`,
      };
    },
  },
  {
    // Real-world linear model: choose the equation that represents the situation.
    id: "linear-model-write-equation",
    topic: "algebra",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const s = pick(rng, linearScenarios);
      let { m, b } = s.setup(rng);
      // Equal rate and constant would make the "swapped" distractor identical to the answer.
      for (let i = 0; i < 5 && m === b; i += 1) ({ m, b } = s.setup(rng));
      if (m === b) b += 5;
      const x = s.inputVar;
      const y = s.outputVar;
      const M = fmtCoef(m);
      const B = fmtCoef(b);
      const correct = linearEquation(s, m, b);
      let distractors: string[];
      if (b === 0) {
        distractors = [`${y} = ${x} ÷ ${M}`, `${y} = ${M} + ${x}`, `${y} = ${x} − ${M}`];
      } else if (s.decreasing) {
        distractors = [
          `${y} = ${M}${x} − ${B}`,
          `${y} = ${B} + ${M}${x}`,
          `${y} = (${B} − ${M})${x}`,
        ];
      } else {
        distractors = [
          `${y} = ${B}${x} + ${M}`,
          `${y} = (${M} + ${B})${x}`,
          `${y} = ${M}${x} − ${B}`,
        ];
      }
      const why = s.decreasing
        ? `The starting value ${B} is the constant, and ${M} is subtracted for each ${s.inputSingular}, so ${y} = ${B} − ${M}${x}.`
        : b === 0
          ? `There is no starting amount, so ${y} is just the rate ${M} times the number of ${s.inputPlural}: ${y} = ${M}${x}.`
          : `The ${s.startLabel} ${B} is the constant (y-intercept) and ${M} ${s.rateLabel} is the rate (slope), so ${y} = ${M}${x} + ${B}.`;
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt: `${s.describe(m, b)} Which equation gives the ${s.outputNoun} ${y} for ${x} ${s.inputPlural}?`,
        options: uniqueOptions(rng, correct, distractors),
        correctAnswer: correct,
        explanation: why,
      };
    },
  },
  {
    // Real-world linear model: interpret slope / y-intercept in context.
    id: "linear-model-interpret",
    topic: "functions",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const s = pick(rng, linearScenarios);
      const { m, b } = s.setup(rng);
      const eq = linearEquation(s, m, b);
      // Can only ask about the constant when there is one.
      const askRate = b === 0 || rng() < 0.5;
      const target = askRate ? fmtCoef(m) : fmtCoef(b);
      const correct = askRate ? s.meanings.rate : s.meanings.start;
      const others = askRate
        ? [s.meanings.start, s.meanings.input, s.meanings.output]
        : [s.meanings.rate, s.meanings.input, s.meanings.output];
      const unitWord = s.money ? "in dollars, " : s.unit ? `in ${s.unit}, ` : "";
      const explanation = askRate
        ? `In a linear model the number multiplied by ${s.inputVar} is the rate of change (slope): ${target} is ${s.meanings.rate}.`
        : `In a linear model the constant is the starting value when ${s.inputVar} = 0 (the y-intercept): ${target} is ${s.meanings.start}.`;
      return {
        type: "multiple_choice",
        topic: "functions",
        prompt: `The ${s.outputNoun} ${s.outputVar}, ${unitWord}for ${s.inputVar} ${s.inputPlural} is modeled by ${eq}. In this situation, what does the number ${target} represent?`,
        options: uniqueOptions(rng, correct, others),
        correctAnswer: correct,
        explanation,
      };
    },
  },
  {
    // Compare two linear plans: which is cheaper for n units / when are they equal?
    id: "linear-model-compare-plans",
    topic: "algebra",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const s = pick(rng, linearScenarios.filter((x) => x.comparable));
      // Plan A: lower start, higher rate. Plan B: higher start, lower rate.
      // Choose an integer break-even point first so the answer is clean.
      const breakEven = randInt(rng, 3, 12);
      const rateB = pick(rng, [2, 3, 4, 5, 6, 8, 10, 15, 20, 25, 30]);
      const diff = pick(rng, [1, 2, 3, 4, 5]);
      const rateA = rateB + diff;
      const startA = pick(rng, [0, 0, 5, 10, 15, 20, 25]);
      const startB = startA + diff * breakEven;
      const planLine = (name: string, start: number, rate: number) =>
        start === 0
          ? `Plan ${name}: no ${s.startLabel}, ${dollars(rate)} ${s.rateLabel}.`
          : `Plan ${name}: ${s.startLabel} of ${dollars(start)} plus ${dollars(rate)} ${s.rateLabel}.`;
      const isPay = s.key === "commission";
      const setup = `Two ${isPay ? "pay plans" : "plans"} are available. ${planLine("A", startA, rateA)} ${planLine("B", startB, rateB)}`;
      const eqA = `${rateA}${s.inputVar}${startA ? ` + ${startA}` : ""}`;
      const eqB = `${rateB}${s.inputVar} + ${startB}`;
      const sameWord = isPay ? "pay the same" : "cost the same";
      if (rng() < 0.5) {
        const correct = String(breakEven);
        return {
          type: "multiple_choice",
          topic: "algebra",
          prompt: `${setup} For how many ${s.inputPlural} do the two plans ${sameWord}?`,
          options: uniqueOptions(
            rng,
            correct,
            numericDistractors(
              breakEven,
              [breakEven + 1, breakEven - 1, startB - startA, diff * 2, breakEven + 3],
              (v) => String(v)
            )
          ),
          correctAnswer: correct,
          explanation: `Set the plans equal: ${eqA} = ${eqB}. Then ${diff}${s.inputVar} = ${startB - startA}, so ${s.inputVar} = ${breakEven}.`,
        };
      }
      // Ask which plan is cheaper for a specific n away from the break-even point.
      const below = rng() < 0.5;
      const n = below
        ? Math.max(1, breakEven - randInt(rng, 1, 3))
        : breakEven + randInt(rng, 1, 4);
      const costA = rateA * n + startA;
      const costB = rateB * n + startB;
      const cheaperWord = isPay ? "pays more" : "costs less";
      const better = isPay
        ? costA > costB
          ? "Plan A"
          : "Plan B"
        : costA < costB
          ? "Plan A"
          : "Plan B";
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt: `${setup} Which plan ${cheaperWord} for ${n} ${plural(n, s.inputSingular, s.inputPlural)}?`,
        options: shuffleInPlace(rng, [
          "Plan A",
          "Plan B",
          `They ${sameWord}`,
          "It cannot be determined",
        ]),
        correctAnswer: better,
        explanation: `Plan A: ${eqA} = ${dollars(costA)} when ${s.inputVar} = ${n}. Plan B: ${eqB} = ${dollars(costB)}. So ${better} ${cheaperWord}.`,
      };
    },
  },
  {
    id: "inequality-number-line",
    topic: "inequalities",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const a = randInt(rng, 2, 5);
      const bound = randInt(rng, -3, 4);
      const b = randInt(rng, -6, 6);
      const right = a * bound + b;
      const sym = pick(rng, [">", "≥", "<", "≤"] as const);
      const direction = sym === ">" || sym === "≥" ? "right" : "left";
      const closed = sym === "≥" || sym === "≤";
      const word = closed ? "closed (filled)" : "open";
      const correct = `${word} circle at ${sInt(bound)}, shaded to the ${direction}`;
      const opposite = direction === "right" ? "left" : "right";
      const otherWord = closed ? "open" : "closed (filled)";
      return {
        type: "multiple_choice",
        topic: "inequalities",
        prompt: `The number line shows the solution to ${a}x ${b < 0 ? "−" : "+"} ${Math.abs(b)} ${sym} ${sInt(right)}. Which description matches the graph?`,
        options: uniqueOptions(rng, correct, [
          `${otherWord} circle at ${sInt(bound)}, shaded to the ${direction}`,
          `${word} circle at ${sInt(bound)}, shaded to the ${opposite}`,
          `${word} circle at ${sInt(bound + 1)}, shaded to the ${direction}`,
        ]),
        correctAnswer: correct,
        explanation: `${a}x ${sym} ${sInt(right - b)}, so x ${sym} ${sInt(bound)}. Use ${closed ? "a filled" : "an open"} circle at ${sInt(bound)} and shade ${direction}.`,
        figureSvg: numberLineInequalitySvg({ value: bound, direction, closed }),
      };
    },
  },
  {
    id: "quadratic-factor-simple",
    topic: "algebra",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      // (x − r1)(x − r2) = 0 with small integer roots
      const r1 = pick(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
      // Avoid r2 = ±r1 so the roots are not symmetric (keeps sign-flip distractors distinct).
      const r2 = pick(
        rng,
        [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].filter(
          (v) => v !== r1 && v !== -r1
        )
      );
      const b = -(r1 + r2);
      const c = r1 * r2;
      const lo = Math.min(r1, r2);
      const hi = Math.max(r1, r2);
      const correct = `x = ${sInt(lo)} or x = ${sInt(hi)}`;
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt: `Solve by factoring: ${quadExpr(b, c)} = 0.`,
        options: uniqueOptions(rng, correct, [
          `x = ${sInt(-hi)} or x = ${sInt(-lo)}`,
          `x = ${sInt(lo)} or x = ${sInt(-hi)}`,
          `x = ${sInt(b)} or x = ${sInt(c)}`,
        ]),
        correctAnswer: correct,
        explanation: `Factor: (x ${lo < 0 ? "+" : "−"} ${Math.abs(lo)})(x ${hi < 0 ? "+" : "−"} ${Math.abs(hi)}) = 0, so x = ${sInt(lo)} or x = ${sInt(hi)}.`,
      };
    },
  },
  {
    id: "linear-expr-combine",
    topic: "algebra",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const a1 = randInt(rng, 2, 7);
      const b1 = pick(rng, [-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8]);
      const a2 = randInt(rng, 1, 6);
      const b2 = pick(rng, [-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8]);
      const subtract = rng() < 0.5;
      const a = subtract ? a1 - a2 : a1 + a2;
      const b = subtract ? b1 - b2 : b1 + b2;
      if (a === 0) {
        return {
          type: "multiple_choice",
          topic: "algebra",
          prompt: "Simplify: (3x + 4) + (2x − 1).",
          options: uniqueOptions(rng, "5x + 3", ["5x + 5", "6x + 3", "x + 3"]),
          correctAnswer: "5x + 3",
          explanation: "Combine like terms: 3x + 2x = 5x and 4 − 1 = 3.",
        };
      }
      const correct = linExpr(a, b);
      const wrongCoef = subtract ? a1 + a2 : a1 - a2;
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt: `Simplify: (${linExpr(a1, b1)}) ${subtract ? "−" : "+"} (${linExpr(a2, b2)}).`,
        options: uniqueOptions(rng, correct, [
          linExpr(wrongCoef === 0 ? a + 2 : wrongCoef, b),
          linExpr(a, subtract ? b1 + b2 : b1 - b2),
          linExpr(a + 1, b),
        ]),
        correctAnswer: correct,
        explanation: `Combine like terms: ${a1}x ${subtract ? "−" : "+"} ${a2}x = ${a}x and ${b1} ${subtract ? "−" : "+"} (${b2}) = ${b}.`,
      };
    },
  },
  {
    id: "factor-gcf",
    topic: "algebra",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const g = pick(rng, [2, 3, 4, 5, 6]);
      const p = randInt(rng, 1, 6);
      let q = randInt(rng, 1, 7);
      if (gcd(p, q) !== 1) q = p + 1;
      const withX = rng() < 0.4;
      if (withX) {
        // g x (p x + q)
        const correct = `${g}x(${linExpr(p, q)})`;
        return {
          type: "multiple_choice",
          topic: "algebra",
          prompt: `Factor completely: ${g * p}x² + ${g * q}x.`,
          options: uniqueOptions(rng, correct, [
            `${g}(${linExpr(p, q)})`,
            `x(${linExpr(g * p, g * q)})`,
            `${g}x(${linExpr(p, q + 1)})`,
          ]),
          correctAnswer: correct,
          explanation: `The greatest common factor is ${g}x: ${g}x(${linExpr(p, q)}).`,
        };
      }
      const correct = `${g}(${linExpr(p, q)})`;
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt: `Factor: ${g * p}x + ${g * q}.`,
        options: uniqueOptions(rng, correct, [
          `${g}(${linExpr(p, q + 1)})`,
          p === 1 ? `${g}(${linExpr(p, q - 1)})` : `${g * p}(${linExpr(1, q)})`,
          `${g}(${linExpr(p + 1, q)})`,
        ]),
        correctAnswer: correct,
        explanation: `The greatest common factor is ${g}: ${g}(${linExpr(p, q)}).`,
      };
    },
  },
  {
    id: "binom-multiply",
    topic: "algebra",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const expandOnly = rng() < 0.35;
      if (expandOnly) {
        const k = randInt(rng, 2, 7);
        const a = randInt(rng, 2, 8);
        const b = randInt(rng, -7, 7) || 3;
        const correct = linExpr(k * a, k * b);
        return {
          type: "multiple_choice",
          topic: "algebra",
          prompt: `Expand: ${k}(${linExpr(a, b)}).`,
          options: uniqueOptions(rng, correct, [
            linExpr(k * a, b),
            linExpr(a, k * b),
            linExpr(k + a, k * b),
          ]),
          correctAnswer: correct,
          explanation: `Distribute ${k}: ${k}×${a}x = ${k * a}x and ${k}×(${b}) = ${k * b}.`,
        };
      }
      const a = randInt(rng, -6, 8) || 2;
      let b = randInt(rng, -6, 8) || -3;
      if (b === a) b = -a;
      const correct = quadExpr(a + b, a * b);
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt: `Multiply: (x ${a < 0 ? "−" : "+"} ${Math.abs(a)})(x ${b < 0 ? "−" : "+"} ${Math.abs(b)}).`,
        options: uniqueOptions(rng, correct, [
          quadExpr(a * b, a + b),
          quadExpr(a + b, a + b),
          quadExpr(a - b, a * b),
        ]),
        correctAnswer: correct,
        explanation: `FOIL: x² + ${b}x + ${a}x + (${a})(${b}) = ${correct}.`,
      };
    },
  },

  // —— GED curriculum fill: graphs, functions, counting ——
  {
    id: "is-a-function",
    topic: "functions",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const xs = [1, 2, 3, 4];
      const ys = xs.map((x) => x * randInt(rng, 2, 4) + randInt(rng, 0, 3));
      const isFunction = rng() < 0.5;
      let pairs: [number, number][] = xs.map((x, i) => [x, ys[i]]);
      if (!isFunction) {
        // Repeat an input with a guaranteed-different output
        const idx = randInt(rng, 0, xs.length - 1);
        pairs = [...pairs, [xs[idx], ys[idx] + 7]];
      }
      const table = pairs.map(([x, y]) => `(${x}, ${y})`).join(", ");
      const correct = isFunction
        ? "Yes, each input has exactly one output."
        : "No, one input has two different outputs.";
      return {
        type: "multiple_choice",
        topic: "functions",
        prompt: `A relation is given by the ordered pairs ${table}. Is this relation a function?`,
        options: uniqueOptions(rng, correct, [
          isFunction
            ? "No, one input has two different outputs."
            : "Yes, each input has exactly one output.",
          "Yes, because the outputs are all different.",
          "No, because the inputs are not in order.",
        ]),
        correctAnswer: correct,
        explanation: isFunction
          ? "No input repeats, so each input maps to exactly one output."
          : "An input appears twice with different outputs, so it is not a function.",
      };
    },
  },
  {
    id: "perpendicular-slopes",
    topic: "graphs",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const num = pick(rng, [1, 2, 3, 4]);
      const den = pick(rng, [1, 2, 3, 5].filter((d) => d !== num));
      const sign = rng() < 0.5 ? 1 : -1;
      const slopeStr = den === 1 ? `${sign * num}` : `${sign < 0 ? "−" : ""}${num}/${den}`;
      const perpStr =
        num === 1 ? `${-sign * den}` : `${-sign < 0 ? "−" : ""}${den}/${num}`;
      const parallel = slopeStr;
      const reciprocal =
        num === 1 ? `${sign * den}` : `${sign < 0 ? "−" : ""}${den}/${num}`;
      const negated = den === 1 ? `${-sign * num}` : `${-sign < 0 ? "−" : ""}${num}/${den}`;
      return {
        type: "multiple_choice",
        topic: "graphs",
        prompt: `A line has slope ${slopeStr}. What is the slope of a line perpendicular to it?`,
        options: uniqueOptions(rng, perpStr, [parallel, reciprocal, negated]),
        correctAnswer: perpStr,
        explanation: `Perpendicular slopes are negative reciprocals: flip ${slopeStr} and change the sign to get ${perpStr}.`,
      };
    },
  },
  {
    id: "situation-slope",
    topic: "graphs",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const rate = pick(rng, [1, 2, 3]);
      const start = randInt(rng, 0, 3);
      const context = pick(rng, [
        { x: "hours worked", y: "dollars earned (tens)", unit: "ten dollars per hour" },
        { x: "minutes", y: "gallons in the tank", unit: "gallons per minute" },
        { x: "weeks", y: "plant height (inches)", unit: "inches per week" },
      ]);
      const correct = String(rate);
      return {
        type: "multiple_choice",
        topic: "graphs",
        prompt: `The graph shows ${context.y} (y) versus ${context.x} (x). What is the slope of the line? (Give the slope value, in ${context.unit}.)`,
        options: uniqueOptions(rng, correct, [
          String(rate + 1),
          String(rate + 2),
          String(start === rate ? rate + 3 : start),
        ]),
        correctAnswer: correct,
        explanation: `Rise over run: y increases ${rate} for each 1 increase in x, so the slope is ${rate} ${context.unit}.`,
        figureSvg: coordPlaneLineSvg({ m: rate, b: start }),
      };
    },
  },
  {
    id: "counting-principle",
    topic: "probability",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const scenario = pick(rng, ["outfit", "menu", "pin"] as const);
      if (scenario === "pin") {
        const digits = pick(rng, [3, 4]);
        const total = 10 ** digits;
        const correct = String(total);
        return {
          type: "multiple_choice",
          topic: "probability",
          prompt: `A lock code has ${digits} digits, each from 0 to 9, and digits may repeat. How many different codes are possible?`,
          options: uniqueOptions(rng, correct, [
            String(10 * digits),
            String(10 ** (digits - 1)),
            String(9 ** digits),
          ]),
          correctAnswer: correct,
          explanation: `Each digit has 10 choices: ${Array(digits).fill("10").join(" × ")} = ${total}.`,
        };
      }
      const a = randInt(rng, 2, 5);
      const b = randInt(rng, 2, 5);
      const c = randInt(rng, 2, 4);
      const total = a * b * c;
      const correct = String(total);
      const prompt =
        scenario === "outfit"
          ? `Ana has ${a} shirts, ${b} pairs of pants, and ${c} pairs of shoes. How many different outfits (one of each) can she make?`
          : `A lunch special offers ${a} sandwiches, ${b} sides, and ${c} drinks. How many different meals (one of each) are possible?`;
      return {
        type: "multiple_choice",
        topic: "probability",
        prompt,
        options: uniqueOptions(rng, correct, [
          String(a + b + c),
          String(a * b),
          String(total + a),
        ]),
        correctAnswer: correct,
        explanation: `Multiply the choices: ${a} × ${b} × ${c} = ${total}.`,
      };
    },
  },

  // —— GED curriculum fill: geometry, rational numbers, rates, percent ——
  {
    id: "composite-area",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const width = randInt(rng, 8, 14);
      const height = randInt(rng, 6, 12);
      const innerWidth = randInt(rng, 3, width - 3);
      const innerHeight = randInt(rng, 2, height - 2);
      // L-shape = full rect minus notch (top-right)
      const notch = (width - innerWidth) * (height - innerHeight);
      const area = width * height - notch;
      const askPerimeter = rng() < 0.3;
      if (askPerimeter) {
        const perimeter = 2 * (width + height);
        const correct = String(perimeter);
        return {
          type: "multiple_choice",
          topic: "geometry",
          prompt: `The L-shaped figure has outer width ${width} and outer height ${height}; the notch leaves a ${innerWidth}-wide top piece and a ${innerHeight}-tall right piece. What is the perimeter of the figure?`,
          options: uniqueOptions(rng, correct, [
            String(perimeter - 2),
            String(width + height),
            String(area),
          ]),
          correctAnswer: correct,
          explanation: `An L-shape has the same perimeter as its bounding rectangle: 2(${width} + ${height}) = ${perimeter}.`,
          figureSvg: compositeLShapeSvg({ width, height, innerWidth, innerHeight }),
        };
      }
      const correct = String(area);
      return {
        type: "multiple_choice",
        topic: "geometry",
        prompt: `Find the area of the L-shaped figure. The outer width is ${width} and the outer height is ${height}; the top piece is ${innerWidth} wide and the right piece is ${innerHeight} tall.`,
        options: uniqueOptions(rng, correct, [
          String(width * height),
          String(Math.round(area + notch / 2)),
          String(innerWidth * height + innerHeight * width),
        ]),
        correctAnswer: correct,
        explanation: `Whole rectangle ${width}×${height} = ${width * height}; subtract the notch ${width - innerWidth}×${height - innerHeight} = ${notch}; area = ${area}.`,
        figureSvg: compositeLShapeSvg({ width, height, innerWidth, innerHeight }),
      };
    },
  },
  {
    id: "rect-side-from-area",
    topic: "geometry",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const w = randInt(rng, 3, 12);
      const l = randInt(rng, w + 1, 20);
      const fromArea = rng() < 0.6;
      if (fromArea) {
        const area = l * w;
        const correct = String(l);
        return {
          type: "short_answer",
          topic: "geometry",
          prompt: `A rectangle has an area of ${area} square feet and a width of ${w} feet. What is its length in feet?`,
          correctAnswer: correct,
          explanation: `A = lw, so l = ${area} ÷ ${w} = ${l}.`,
        };
      }
      const perimeter = 2 * (l + w);
      const correct = String(l);
      return {
        type: "short_answer",
        topic: "geometry",
        prompt: `A rectangle has a perimeter of ${perimeter} meters and a width of ${w} meters. What is its length in meters?`,
        correctAnswer: correct,
        explanation: `P = 2(l + w): ${perimeter} ÷ 2 = ${l + w}, so l = ${l + w} − ${w} = ${l}.`,
      };
    },
  },
  {
    id: "pyramid-volume",
    topic: "geometry",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const s = pick(rng, [3, 4, 5, 6]);
      const h = pick(rng, [3, 4, 5, 6, 7, 8]);
      const B = s * s;
      const v = (B * h) / 3;
      const exact = Number.isInteger(v);
      const correct = exact ? String(v) : (Math.round(v * 10) / 10).toFixed(1);
      return {
        type: "multiple_choice",
        topic: "geometry",
        prompt: `A square pyramid has a base side of ${s} and a height of ${h}. Using V = (1/3)Bh, where B is the base area, what is its volume${exact ? "" : " to the nearest tenth"}?`,
        options: uniqueOptions(rng, correct, [
          String(B * h),
          exact ? String(v * 2) : (v * 2).toFixed(1),
          exact ? String(v + s) : (v + s).toFixed(1),
        ]),
        correctAnswer: correct,
        explanation: `B = ${s}² = ${B}; V = (1/3)×${B}×${h} = ${correct}.`,
      };
    },
  },
  {
    id: "edge-from-cube-sa",
    topic: "surface-area",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const e = randInt(rng, 2, 10);
      const sa = 6 * e * e;
      const correct = String(e);
      return {
        type: "multiple_choice",
        topic: "surface-area",
        prompt: `A cube has a surface area of ${sa} square inches. Using SA = 6e², what is the length of one edge in inches?`,
        options: uniqueOptions(rng, correct, [
          String(e * e),
          String(e + 1),
          String(Math.round(sa / 4)),
        ]),
        correctAnswer: correct,
        explanation: `6e² = ${sa}, so e² = ${sa / 6} and e = ${e}.`,
      };
    },
  },
  {
    id: "product-of-powers",
    topic: "exponents",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const base = pick(rng, [2, 3, 5, 7, 10]);
      const m = randInt(rng, 2, 6);
      const n = randInt(rng, 2, 6);
      const divide = rng() < 0.35 && m !== n;
      const hi = Math.max(m, n);
      const lo = Math.min(m, n);
      if (divide) {
        const correct = `${base}${toSuperscript(hi - lo)}`;
        return {
          type: "multiple_choice",
          topic: "exponents",
          prompt: `Simplify: ${base}${toSuperscript(hi)} ÷ ${base}${toSuperscript(lo)}.`,
          options: uniqueOptions(rng, correct, [
            `${base}${toSuperscript(hi + lo)}`,
            `${base}${toSuperscript(Math.round(hi / lo))}`,
            `1${toSuperscript(hi - lo)}`,
          ]),
          correctAnswer: correct,
          explanation: `Same base: subtract exponents. ${hi} − ${lo} = ${hi - lo}, so ${correct}.`,
        };
      }
      const correct = `${base}${toSuperscript(m + n)}`;
      return {
        type: "multiple_choice",
        topic: "exponents",
        prompt: `Simplify: ${base}${toSuperscript(m)} × ${base}${toSuperscript(n)}.`,
        options: uniqueOptions(rng, correct, [
          `${base}${toSuperscript(m * n === m + n ? m * n + 1 : m * n)}`,
          `${base * base}${toSuperscript(m + n)}`,
          `${base}${toSuperscript(Math.abs(m - n) || 1)}`,
        ]),
        correctAnswer: correct,
        explanation: `Same base: add exponents. ${m} + ${n} = ${m + n}, so ${correct}.`,
      };
    },
  },
  {
    id: "order-frac-decimal",
    topic: "decimals",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const pool: { label: string; value: number }[] = [
        { label: "1/4", value: 0.25 },
        { label: "1/3", value: 1 / 3 },
        { label: "2/5", value: 0.4 },
        { label: "1/2", value: 0.5 },
        { label: "3/5", value: 0.6 },
        { label: "2/3", value: 2 / 3 },
        { label: "3/4", value: 0.75 },
        { label: "4/5", value: 0.8 },
        { label: "0.3", value: 0.3 },
        { label: "0.45", value: 0.45 },
        { label: "0.55", value: 0.55 },
        { label: "0.7", value: 0.7 },
        { label: "0.85", value: 0.85 },
      ];
      const chosen: { label: string; value: number }[] = [];
      const shuffled = shuffleInPlace(rng, [...pool]);
      for (const item of shuffled) {
        if (chosen.every((c) => Math.abs(c.value - item.value) > 0.04)) {
          chosen.push(item);
        }
        if (chosen.length === 3) break;
      }
      const ascending = rng() < 0.5;
      const sorted = [...chosen].sort((a, b) =>
        ascending ? a.value - b.value : b.value - a.value
      );
      const correct = sorted.map((c) => c.label).join(", ");
      const rev = [...sorted].reverse().map((c) => c.label).join(", ");
      const swap1 = [sorted[1], sorted[0], sorted[2]].map((c) => c.label).join(", ");
      const swap2 = [sorted[0], sorted[2], sorted[1]].map((c) => c.label).join(", ");
      return {
        type: "multiple_choice",
        topic: "decimals",
        prompt: `Order from ${ascending ? "least to greatest" : "greatest to least"}: ${chosen.map((c) => c.label).join(", ")}.`,
        options: uniqueOptions(rng, correct, [rev, swap1, swap2]),
        correctAnswer: correct,
        explanation: `As decimals: ${chosen
          .map((c) => `${c.label} ≈ ${c.value.toFixed(2)}`)
          .join("; ")}. Order: ${correct}.`,
      };
    },
  },
  {
    id: "tip-commission",
    topic: "percent",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const kind = pick(rng, ["tip", "commission", "tax-tip"] as const);
      if (kind === "commission") {
        const sales = pick(rng, [1200, 1500, 2400, 3000, 4500, 6000]);
        const rate = pick(rng, [4, 5, 6, 8, 10]);
        const base = pick(rng, [200, 250, 300, 400]);
        const commission = (sales * rate) / 100;
        const total = base + commission;
        const correct = money(total);
        return {
          type: "multiple_choice",
          topic: "percent",
          prompt: `A salesperson earns a base pay of ${money(base)} per week plus a ${rate}% commission on sales. One week she sold ${money(sales)} of merchandise. What was her total pay that week?`,
          options: uniqueOptions(rng, correct, [
            money(commission),
            money(base + sales * rate),
            money(base + commission / 2),
          ]),
          correctAnswer: correct,
          explanation: `Commission: ${rate}% of ${money(sales)} = ${money(commission)}. Total: ${money(base)} + ${money(commission)} = ${correct}.`,
        };
      }
      const bill = pick(rng, [24, 32, 36, 40, 45, 48, 56, 60, 72, 80]);
      const tipRate = pick(rng, [15, 18, 20]);
      if (kind === "tip") {
        const tip = (bill * tipRate) / 100;
        const total = bill + tip;
        const correct = money(total);
        return {
          type: "multiple_choice",
          topic: "percent",
          prompt: `A restaurant bill is ${money(bill)}. A customer leaves a ${tipRate}% tip. What is the total amount paid, including the tip?`,
          options: uniqueOptions(rng, correct, [
            money(tip),
            money(bill + tipRate),
            money(bill * (1 - tipRate / 100)),
          ]),
          correctAnswer: correct,
          explanation: `Tip: ${tipRate}% of ${money(bill)} = ${money(tip)}. Total: ${money(bill)} + ${money(tip)} = ${correct}.`,
        };
      }
      const taxRate = pick(rng, [5, 6, 8]);
      const tax = (bill * taxRate) / 100;
      const tip = (bill * tipRate) / 100;
      const total = bill + tax + tip;
      const correct = money(total);
      return {
        type: "multiple_choice",
        topic: "percent",
        prompt: `A meal costs ${money(bill)} before tax. Sales tax is ${taxRate}% and the customer tips ${tipRate}% of the pre-tax cost. What is the total paid?`,
        options: uniqueOptions(rng, correct, [
          money(bill + tax),
          money(bill + tip),
          money(bill * (1 + (taxRate + tipRate) / 100) + 1),
        ]),
        correctAnswer: correct,
        explanation: `Tax ${money(tax)} + tip ${money(tip)} = ${money(tax + tip)}; total ${money(bill)} + ${money(tax + tip)} = ${correct}.`,
      };
    },
  },
  {
    id: "rental-unit-rate",
    topic: "rates",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const item = pick(rng, [
        "wallpaper steamer",
        "carpet cleaner",
        "pressure washer",
        "floor sander",
        "tile saw",
      ]);
      const person = pick(rng, ["A painter", "A homeowner", "A contractor", "A decorator"]);
      const startHour = randInt(rng, 7, 11);
      const hours = randInt(rng, 3, 8);
      const endHour = startHour + hours;
      const rateCents = pick(rng, [312, 361, 412, 425, 475, 538, 577, 649]);
      const totalCents = rateCents * hours;
      const total = totalCents / 100;
      const correct = money(rateCents / 100);
      const wrongHours = hours + (rng() < 0.5 ? 1 : -1);
      return {
        type: "multiple_choice",
        topic: "rates",
        prompt: `${person} rented a ${item} at ${clockLabel(startHour)} and returned it at ${clockLabel(endHour)} the same day, paying a total of ${money(total)}. What was the rental cost per hour?`,
        options: uniqueOptions(rng, correct, [
          money(totalCents / 100 / wrongHours),
          money((rateCents + 100) / 100),
          money(total / 12),
        ]),
        correctAnswer: correct,
        explanation: `From ${clockLabel(startHour)} to ${clockLabel(endHour)} is ${hours} hours. ${money(total)} ÷ ${hours} = ${correct} per hour.`,
      };
    },
  },

  // —— GED screenshot gap fill ——
  {
    id: "rational-undefined",
    topic: "algebra",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const a = pick(rng, [2, 3, 4, 5, 6]); // numerator zero at −a
      const root = pick(rng, [2, 3, 4, 5, 6].filter((v) => v !== a));
      const factored = rng() < 0.6;
      const num = `x + ${a}`;
      const den = factored ? `x(x − ${root})` : `x² − ${root}x`;
      const expr = `(${num}) / (${den})`;
      const correct = `0 and ${root}`;
      const context = pick(rng, [
        "The charge between particles is given by the expression",
        "A rational expression is shown",
        "An expression for a rate is given by",
      ]);
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt: `${context}: ${expr}, where x is a real number. What value(s) of x make the expression undefined?`,
        options: uniqueOptions(rng, correct, [
          `${root} and −${a}`, // includes numerator zero
          `0 and −${a}`,
          `−${a}`,
          String(root),
        ]),
        correctAnswer: correct,
        explanation: `A fraction is undefined when the denominator is 0. Set ${den} = 0 → x = 0 or x = ${root}. The numerator zero (x = −${a}) makes the value 0, not undefined.`,
      };
    },
  },
  {
    id: "sphere-surface-area",
    topic: "surface-area",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const fromDiameter = rng() < 0.55;
      const rTenths = pick(rng, [25, 30, 35, 40, 41, 45, 50]); // 2.5–5.0
      const r = rTenths / 10;
      const diameter = Math.round(r * 2 * 10) / 10;
      const sa = 4 * 3.14 * r * r;
      const rounded = Math.round(sa * 10) / 10; // nearest tenth (GED screenshot used whole; we allow tenth or whole)
      const toWhole = rng() < 0.5;
      const correctNum = toWhole ? Math.round(sa) : rounded;
      const correct = String(correctNum);
      const volume = Math.round((4 / 3) * 3.14 * r * r * r * 10) / 10;
      const given = fromDiameter
        ? `diameter of ${diameter}`
        : `radius of ${r}`;
      const roundWord = toWhole ? "nearest whole number" : "nearest tenth";
      return {
        type: "multiple_choice",
        topic: "surface-area",
        prompt: `A ball has a ${given} inches. Using SA = 4πr² and π = 3.14, what is the surface area to the ${roundWord}?`,
        options: uniqueOptions(rng, correct, [
          String(toWhole ? Math.round(volume) : Math.round(volume * 10) / 10),
          String(toWhole ? Math.round(3.14 * r * r) : Math.round(3.14 * r * r * 10) / 10),
          String(toWhole ? Math.round(2 * 3.14 * r) : Math.round(2 * 3.14 * r * 10) / 10),
          String(
            toWhole
              ? Math.round(4 * 3.14 * diameter * diameter)
              : Math.round(4 * 3.14 * diameter * diameter * 10) / 10
          ),
        ]),
        correctAnswer: correct,
        explanation: fromDiameter
          ? `Radius = ${diameter} ÷ 2 = ${r}. SA = 4 × 3.14 × ${r}² ≈ ${sa.toFixed(2)} → ${correct}.`
          : `SA = 4 × 3.14 × ${r}² ≈ ${sa.toFixed(2)} → ${correct}.`,
      };
    },
  },
  {
    id: "pie-percent-total",
    topic: "percent",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const names = shuffleInPlace(rng, [
        "Jones",
        "Davis",
        "Johnson",
        "Nguyen",
        "Smith",
        "Lee",
        "Garcia",
        "Patel",
      ]).slice(0, 5);
      // Build percents that sum to 100 with nice integers
      const raw = [randInt(rng, 8, 18), randInt(rng, 10, 22), randInt(rng, 15, 28), randInt(rng, 12, 24)];
      const sum4 = raw.reduce((s, x) => s + x, 0);
      const percents = [...raw, 100 - sum4];
      if (percents[4] < 8 || percents[4] > 40) {
        // fallback fixed pie like the screenshot
        percents.splice(0, 5, 23, 8, 24, 11, 34);
      }
      const colors = ["#3b6fd8", "#1e3a6e", "#e07a2f", "#7a8490", "#e0b92f"];
      const slices = names.map((label, i) => ({
        label,
        percent: percents[i],
        color: colors[i],
      }));
      const idx = randInt(rng, 0, 4);
      const pct = percents[idx];
      // totals divisible by 100 → vote counts stay integers for any integer %
      const total = pick(rng, [10000, 12000, 15000, 20000, 25000, 27300]);
      const votes = (total * pct) / 100;
      const correct = String(total);
      const askOther = rng() < 0.35 && names.length > 1;
      if (askOther) {
        const other = (idx + 1) % 5;
        const otherVotes = (total * percents[other]) / 100;
        return {
          type: "multiple_choice",
          topic: "percent",
          prompt: `In a local election, five candidates received the percentages of votes shown. If ${names[idx]} received ${votes} votes, how many votes did ${names[other]} receive?`,
          options: uniqueOptions(rng, String(otherVotes), [
            String(total),
            String(votes),
            String(Math.round(votes * (percents[other] / pct))),
            String(Math.round(total * (percents[other] / 100) * 0.1)),
          ]),
          correctAnswer: String(otherVotes),
          explanation: `Total votes = ${votes} ÷ (${pct}/100) = ${total}. ${names[other]}: ${percents[other]}% of ${total} = ${otherVotes}.`,
          figureSvg: pieChartSvg({
            slices,
            title: "Election results",
          }),
        };
      }
      return {
        type: "multiple_choice",
        topic: "percent",
        prompt: `In a local election, five candidates received the percentages of votes shown. If ${names[idx]} received ${votes} votes, how many total votes were there?`,
        options: uniqueOptions(rng, correct, [
          String(Math.round(votes * (pct / 100))),
          String(Math.round(votes / pct)),
          String(total + 200),
          String(Math.round(votes * 100)),
        ]),
        correctAnswer: correct,
        explanation: `${pct}% of the total is ${votes}, so total = ${votes} ÷ (${pct}/100) = ${votes} × 100 ÷ ${pct} = ${total}.`,
        figureSvg: pieChartSvg({
          slices,
          title: "Election results",
        }),
      };
    },
  },
  {
    id: "verbal-to-expression",
    topic: "algebra",
    allowNoCalc: true,
    allowCalc: true,
    generate: (rng) => {
      const n = pick(rng, [3, 4, 5, 6, 7, 8]);
      const k = pick(rng, [2, 3, 4]);
      // Pattern matching the screenshot: quotient of twice (n less than a number) and product of k and a number
      const pattern = pick(rng, ["quotient-twice-less", "product-sum", "twice-difference"] as const);
      if (pattern === "quotient-twice-less") {
        const phrase = `The quotient of twice the quantity of ${n === 6 ? "six" : String(n)} less than a number, and the product of ${k === 3 ? "three" : String(k)} and a number`;
        const correct = `2(x − ${n})/(${k}x)`;
        return {
          type: "multiple_choice",
          topic: "algebra",
          prompt: `A phrase is shown: "${phrase}." Which expression is equivalent to this phrase?`,
          options: uniqueOptions(rng, correct, [
            `2(${n} − x)/(${k}x)`, // reversed "less than"
            `2(x − ${n})/${k} · x`, // multiplied by x instead of dividing by kx
            `2(${n} − x)/${k} · x`,
          ]),
          correctAnswer: correct,
          explanation: `"${n} less than a number" is x − ${n}. Twice that quantity is 2(x − ${n}). The product of ${k} and a number is ${k}x. Quotient means divide: ${correct}.`,
        };
      }
      if (pattern === "product-sum") {
        const phrase = `The product of ${k} and the quantity of a number increased by ${n}`;
        const correct = `${k}(x + ${n})`;
        return {
          type: "multiple_choice",
          topic: "algebra",
          prompt: `Which expression is equivalent to: "${phrase}"?`,
          options: uniqueOptions(rng, correct, [
            `${k}x + ${n}`,
            `${k}(x − ${n})`,
            `${k}x + ${k + n}`,
          ]),
          correctAnswer: correct,
          explanation: `"A number increased by ${n}" is x + ${n}. The product with ${k} is ${k}(x + ${n}).`,
        };
      }
      const phrase = `Twice the difference of a number and ${n}`;
      const correct = `2(x − ${n})`;
      return {
        type: "multiple_choice",
        topic: "algebra",
        prompt: `Which expression is equivalent to: "${phrase}"?`,
        options: uniqueOptions(rng, correct, [
          `2(${n} − x)`,
          `2x − ${n}`,
          `2x + ${n}`,
        ]),
        correctAnswer: correct,
        explanation: `Difference of a number and ${n} is x − ${n}. Twice that is 2(x − ${n}).`,
      };
    },
  },
  {
    id: "mean-hours-table",
    topic: "data",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const weeks = 5;
      const target = pick(rng, [30, 32, 35, 36, 40]);
      const known = [
        randInt(rng, target - 8, target + 4),
        randInt(rng, target - 6, target + 5),
        randInt(rng, target - 10, target + 2),
        randInt(rng, target - 5, target + 3),
      ];
      const missingIndex = randInt(rng, 0, weeks - 1);
      // Place known hours around the missing week
      const hours: (number | null)[] = [];
      let ki = 0;
      for (let i = 0; i < weeks; i++) {
        if (i === missingIndex) hours.push(null);
        else hours.push(known[ki++]);
      }
      const knownSum = known.reduce((s, x) => s + x, 0);
      const need = target * weeks - knownSum;
      // Ensure a sensible positive answer
      if (need < 1 || need > 60) {
        const fallbackNeed = 43;
        const fallbackKnown = [28, 33, 26, 30];
        const correct = String(fallbackNeed);
        return {
          type: "multiple_choice",
          topic: "data",
          prompt: `To remain full-time, you have to average at least 32 hours per week. Hours worked: Week 1: 28; Week 2: 33; Week 3: 26; Week 4: ?; Week 5: 30. How many hours must you work in week 4 to be considered full-time?`,
          options: uniqueOptions(rng, correct, ["32", "35", "41", "28"]),
          correctAnswer: correct,
          explanation: `Need 32 × 5 = 160 total hours. 28+33+26+30 = 117, so week 4 needs 160 − 117 = 43.`,
        };
      }
      const rows = hours
        .map((h, i) => `Week ${i + 1}: ${h === null ? "?" : h}`)
        .join("; ");
      const correct = String(need);
      return {
        type: "multiple_choice",
        topic: "data",
        prompt: `To remain full-time, you have to average at least ${target} hours per week. Hours worked: ${rows}. How many hours must you work in week ${missingIndex + 1} to be considered full-time?`,
        options: uniqueOptions(rng, correct, [
          String(target),
          String(need - 2),
          String(need + 2),
          String(Math.round(knownSum / (weeks - 1))),
        ]),
        correctAnswer: correct,
        explanation: `Need ${target} × ${weeks} = ${target * weeks} total hours. Known sum = ${knownSum}, so week ${missingIndex + 1} needs ${target * weeks} − ${knownSum} = ${need}.`,
      };
    },
  },
  {
    id: "compare-table-graph-rate",
    topic: "graphs",
    allowNoCalc: false,
    allowCalc: true,
    generate: (rng) => {
      const names = shuffleInPlace(rng, ["Maria", "David", "Aisha", "Luis", "Priya", "Jordan"]);
      const nameA = names[0];
      const nameB = names[1];
      const rateA = pick(rng, [25, 30, 35, 40, 45]);
      let rateB = pick(rng, [20, 25, 30, 35, 40, 50]);
      if (rateB === rateA) rateB = rateA + 5;
      const askH = pick(rng, [4, 5, 6]);
      const chargeA = rateA * askH;
      const chargeB = rateB * askH;
      const diff = Math.abs(chargeA - chargeB);
      const correct = String(diff);
      // Table for A at even hours
      const tableHours = [2, 4, 6, 8].filter((h) => h !== askH || true);
      const tableRows = tableHours
        .map((h) => `${h} hrs → $${rateA * h}`)
        .join("; ");
      return {
        type: "multiple_choice",
        topic: "graphs",
        prompt: `${nameA} and ${nameB} each own a house-cleaning business. The amount ${nameA} charges by the hour is shown in the table: ${tableRows}. The amount ${nameB} charges by the hour is shown in the graph. What is the difference between the amounts they charge for ${askH} hours of work?`,
        options: uniqueOptions(rng, correct, [
          String(Math.abs(rateA - rateB)),
          String(chargeA),
          String(chargeB),
          String(diff + rateA),
        ]),
        correctAnswer: correct,
        explanation: `${nameA}'s rate is $${rateA}/hr, so ${askH} hours = $${chargeA}. ${nameB}'s rate is $${rateB}/hr, so ${askH} hours = $${chargeB}. Difference = |${chargeA} − ${chargeB}| = $${diff}.`,
        figureSvg: hourlyChargeGraphSvg({
          rate: rateB,
          xMax: 6,
          xLabel: "Number of Hours Worked",
          yLabel: "Amount Charged ($)",
          title: `${nameB}'s cleaning charges`,
        }),
      };
    },
  },
];

function toSuperscript(n: number): string {
  const map: Record<string, string> = {
    "0": "⁰",
    "1": "¹",
    "2": "²",
    "3": "³",
    "4": "⁴",
    "5": "⁵",
    "6": "⁶",
    "7": "⁷",
    "8": "⁸",
    "9": "⁹",
  };
  return String(n)
    .split("")
    .map((c) => map[c] ?? c)
    .join("");
}

export function getTemplates(): QuestionTemplate[] {
  return templates.map((t) => ({
    ...t,
    domain: resolveDomain(t),
  }));
}

export function generateFromTemplate(
  template: QuestionTemplate,
  rng: () => number,
  calculatorAllowed: boolean,
  position: number
): GeneratedQuestion {
  // Retry a few times to get a stable instance
  let last: GeneratedQuestion | null = null;
  for (let i = 0; i < 8; i += 1) {
    const partial = template.generate(rng);
    // Derive params fingerprint from prompt+answer for uniqueness
    const params = {
      prompt: partial.prompt,
      answer: partial.correctAnswer,
    };
    last = finish(template, rng, params, partial, calculatorAllowed, position);
    if (last.correctAnswer && last.prompt) return last;
  }
  return last!;
}
