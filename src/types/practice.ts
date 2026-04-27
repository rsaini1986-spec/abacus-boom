export type PracticeTopic =
  | "addition_subtraction"
  | "multiplication"
  | "division"
  | "square_roots"
  | "cube_roots";

export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export type PracticeBinaryOperator = "+" | "-" | "x" | "/";

export type VoiceStyle = "india" | "us" | "uk";

export type PracticeConfig = {
  topic: PracticeTopic;
  difficulty: DifficultyLevel;
  totalQuestions: number;
  numbersPerQuestion: number;
  digitsPerNumber: number;
  voiceStyle: VoiceStyle;
  voiceSpeed: number;
  pauseMs: number;
  timerEnabled: boolean;
};

export type PracticeQuestion = {
  prompt: number[];
  operations?: PracticeBinaryOperator[];
  operator: "+" | "-" | "x" | "/" | "sqrt" | "cbrt";
  answer: number;
  displayText: string;
  spokenSequence: string[];
};

export type PracticeSessionSummary = {
  totalCorrect: number;
  totalIncorrect: number;
  accuracy: number;
  averageResponseMs: number;
  durationMs: number;
};
