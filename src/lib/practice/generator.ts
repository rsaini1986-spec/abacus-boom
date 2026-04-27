import {
  DifficultyLevel,
  PracticeBinaryOperator,
  PracticeConfig,
  PracticeQuestion,
  PracticeTopic,
} from "@/types/practice";

type QuestionFactory = (config: PracticeConfig) => PracticeQuestion;

const levelDigitBounds: Record<DifficultyLevel, [number, number]> = {
  beginner: [1, 2],
  intermediate: [2, 3],
  advanced: [3, 4],
};

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomNumberForDigits(digits: number) {
  if (digits <= 1) {
    return randomInt(1, 9);
  }

  const min = 10 ** (digits - 1);
  const max = 10 ** digits - 1;
  return randomInt(min, max);
}

function resolveDigits(config: PracticeConfig) {
  if (config.digitsPerNumber > 0) {
    return config.digitsPerNumber;
  }

  const [minDigits, maxDigits] = levelDigitBounds[config.difficulty];
  return randomInt(minDigits, maxDigits);
}

function buildExpression(numbers: number[], operations: PracticeBinaryOperator[]) {
  const symbolMap: Record<Exclude<PracticeBinaryOperator, "sqrt" | "cbrt">, string> = {
    "+": "+",
    "-": "-",
    x: "×",
    "/": "÷",
  };

  return numbers.reduce((expression, value, index) => {
    if (index === 0) {
      return `${value}`;
    }

    return `${expression} ${symbolMap[operations[index - 1]]} ${value}`;
  }, "");
}

function buildChunkedSpeech(numbers: number[], operations: PracticeBinaryOperator[]) {
  const wordMap: Record<PracticeBinaryOperator, string> = {
    "+": "plus",
    "-": "minus",
    x: "times",
    "/": "divided by",
  };

  return numbers.reduce<string[]>((chunks, value, index) => {
    if (index === 0) {
      return [`${value}`];
    }

    return [...chunks, `${wordMap[operations[index - 1]]} ${value}`];
  }, []);
}

function randomSubtractableNumber(maxValue: number, digits: number) {
  const cappedMax = Math.max(1, maxValue);
  const preferredMin = digits <= 1 ? 1 : 10 ** (digits - 1);
  const preferredMax = Math.min(cappedMax, 10 ** digits - 1);

  if (preferredMax >= preferredMin) {
    return randomInt(preferredMin, preferredMax);
  }

  return randomInt(1, cappedMax);
}

function makeAdditionSubtraction(config: PracticeConfig): PracticeQuestion {
  const digits = resolveDigits(config);
  const prompt = [randomNumberForDigits(digits)];
  const operations: Array<"+" | "-"> = [];
  let runningTotal = prompt[0];
  let hasMinus = false;

  for (let index = 1; index < config.numbersPerQuestion; index += 1) {
    const isLastTerm = index === config.numbersPerQuestion - 1;
    const canSubtract = runningTotal > 1;
    const shouldForceMinus = isLastTerm && !hasMinus && canSubtract;
    const shouldSubtract = canSubtract && (shouldForceMinus || Math.random() > 0.5);

    if (shouldSubtract) {
      const nextValue = randomSubtractableNumber(runningTotal, digits);
      prompt.push(nextValue);
      operations.push("-");
      runningTotal -= nextValue;
      hasMinus = true;
      continue;
    }

    const nextValue = randomNumberForDigits(digits);
    prompt.push(nextValue);
    operations.push("+");
    runningTotal += nextValue;
  }

  return {
    prompt,
    operator: "+",
    operations,
    answer: runningTotal,
    displayText: buildExpression(prompt, operations),
    spokenSequence: buildChunkedSpeech(prompt, operations),
  };
}

function makeMultiplication(config: PracticeConfig): PracticeQuestion {
  const digits = Math.min(resolveDigits(config), 2);
  const prompt = Array.from({ length: Math.max(2, config.numbersPerQuestion) }, () =>
    randomNumberForDigits(digits),
  );
  const answer = prompt.reduce((total, value) => total * value, 1);
  const operations = Array.from({ length: prompt.length - 1 }, () => "x" as const);

  return {
    prompt,
    operator: "x",
    answer,
    operations,
    displayText: buildExpression(prompt, operations),
    spokenSequence: buildChunkedSpeech(prompt, operations),
  };
}

function makeDivision(config: PracticeConfig): PracticeQuestion {
  const divisor = randomInt(2, 9);
  const quotient = randomInt(2, 25);
  const dividend = divisor * quotient;

  return {
    prompt: [dividend, divisor],
    operator: "/",
    operations: ["/"],
    answer: quotient,
    displayText: `${dividend} ÷ ${divisor}`,
    spokenSequence: [`${dividend}`, `divided by ${divisor}`],
  };
}

function makeRootQuestion(
  config: PracticeConfig,
  topic: Extract<PracticeTopic, "square_roots" | "cube_roots">,
): PracticeQuestion {
  const upperBound = config.difficulty === "advanced" ? 20 : config.difficulty === "intermediate" ? 15 : 10;
  const base = randomInt(2, upperBound);
  const power = topic === "square_roots" ? 2 : 3;
  const value = base ** power;

  return {
    prompt: [value],
    operator: topic === "square_roots" ? "sqrt" : "cbrt",
    answer: base,
    displayText: `${topic === "square_roots" ? "sqrt" : "cbrt"}(${value})`,
    spokenSequence: [`${topic === "square_roots" ? "square root of" : "cube root of"} ${value}`],
  };
}

const factories: Record<PracticeTopic, QuestionFactory> = {
  addition_subtraction: makeAdditionSubtraction,
  multiplication: makeMultiplication,
  division: makeDivision,
  square_roots: (config) => makeRootQuestion(config, "square_roots"),
  cube_roots: (config) => makeRootQuestion(config, "cube_roots"),
};

export function generatePracticeQuestion(config: PracticeConfig) {
  return factories[config.topic](config);
}

export function generatePracticeSession(config: PracticeConfig) {
  return Array.from({ length: config.totalQuestions }, () => generatePracticeQuestion(config));
}
