"use client";

import { type CSSProperties, FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { fetchAnalytics, fetchHousehold, savePracticeSession } from "@/lib/data/browser-api";
import { generatePracticeSession } from "@/lib/practice/generator";
import {
  cancelSpokenSequence,
  getRecommendedVoice,
  getSupportedVoices,
  speakSequence,
} from "@/lib/voice/browser-tts";
import { HouseholdSnapshot, StoredPracticeAnswer } from "@/lib/data/contracts";
import {
  getPrimaryLanguageForStyle,
  getVoiceStyleLabel,
  inferVoiceStyle,
} from "@/lib/voice/voice-style";
import {
  DifficultyLevel,
  PracticeConfig,
  PracticeQuestion,
  PracticeSessionSummary,
  PracticeTopic,
} from "@/types/practice";

const fallbackTopicOptions: { label: string; value: PracticeTopic }[] = [
  { label: "Addition & Subtraction", value: "addition_subtraction" },
  { label: "Multiplication", value: "multiplication" },
  { label: "Division", value: "division" },
  { label: "Square Roots", value: "square_roots" },
  { label: "Cube Roots", value: "cube_roots" },
];

const difficultyOptions: DifficultyLevel[] = ["beginner", "intermediate", "advanced"];
const minimumPauseSeconds = 0.3;
const maximumPauseSeconds = 2;

type BalloonSpec = {
  bottom?: string;
  color: string;
  delay: string;
  driftX: string;
  duration: string;
  left: string;
  riseDistance: string;
  tilt: string;
};

type SparkSpec = {
  color: string;
  delay: string;
  driftX: string;
  driftY: string;
  duration: string;
  left: string;
  size: string;
  top: string;
};

type ConfettiSpec = {
  color: string;
  delay: string;
  driftX: string;
  duration: string;
  left: string;
  rotation: string;
};

const quickCelebrationBalloons: BalloonSpec[] = [
  {
    left: "10%",
    color: "#ff8b6a",
    delay: "0s",
    duration: "1.2s",
    driftX: "-22px",
    riseDistance: "200px",
    tilt: "-7deg",
  },
  {
    left: "28%",
    color: "#ffd166",
    delay: "0.08s",
    duration: "1.3s",
    driftX: "18px",
    riseDistance: "220px",
    tilt: "5deg",
  },
  {
    left: "50%",
    color: "#68c9a8",
    delay: "0.04s",
    duration: "1.18s",
    driftX: "-6px",
    riseDistance: "210px",
    tilt: "-3deg",
  },
  {
    left: "68%",
    color: "#7cb7ff",
    delay: "0.12s",
    duration: "1.32s",
    driftX: "16px",
    riseDistance: "225px",
    tilt: "6deg",
  },
  {
    left: "84%",
    color: "#ff99c8",
    delay: "0.02s",
    duration: "1.22s",
    driftX: "-14px",
    riseDistance: "205px",
    tilt: "-5deg",
  },
];

const quickCelebrationSparkles: SparkSpec[] = [
  {
    left: "18%",
    top: "68%",
    size: "10px",
    color: "#ffd166",
    delay: "0s",
    duration: "0.95s",
    driftX: "-34px",
    driftY: "-112px",
  },
  {
    left: "36%",
    top: "70%",
    size: "12px",
    color: "#ff8b6a",
    delay: "0.06s",
    duration: "1s",
    driftX: "18px",
    driftY: "-126px",
  },
  {
    left: "52%",
    top: "66%",
    size: "8px",
    color: "#68c9a8",
    delay: "0.02s",
    duration: "0.92s",
    driftX: "-8px",
    driftY: "-104px",
  },
  {
    left: "72%",
    top: "71%",
    size: "11px",
    color: "#7cb7ff",
    delay: "0.1s",
    duration: "1.04s",
    driftX: "28px",
    driftY: "-118px",
  },
  {
    left: "84%",
    top: "64%",
    size: "9px",
    color: "#ff99c8",
    delay: "0.04s",
    duration: "0.96s",
    driftX: "-18px",
    driftY: "-96px",
  },
];

const grandCelebrationBalloons: BalloonSpec[] = [
  {
    left: "6%",
    bottom: "-110px",
    color: "#ff8b6a",
    delay: "0s",
    duration: "2.3s",
    driftX: "-28px",
    riseDistance: "340px",
    tilt: "-8deg",
  },
  {
    left: "18%",
    bottom: "-128px",
    color: "#ffd166",
    delay: "0.08s",
    duration: "2.45s",
    driftX: "18px",
    riseDistance: "370px",
    tilt: "6deg",
  },
  {
    left: "31%",
    bottom: "-118px",
    color: "#68c9a8",
    delay: "0.04s",
    duration: "2.25s",
    driftX: "-12px",
    riseDistance: "350px",
    tilt: "-3deg",
  },
  {
    left: "45%",
    bottom: "-126px",
    color: "#7cb7ff",
    delay: "0.14s",
    duration: "2.5s",
    driftX: "12px",
    riseDistance: "365px",
    tilt: "5deg",
  },
  {
    left: "58%",
    bottom: "-122px",
    color: "#ff99c8",
    delay: "0.02s",
    duration: "2.38s",
    driftX: "-18px",
    riseDistance: "360px",
    tilt: "-5deg",
  },
  {
    left: "70%",
    bottom: "-116px",
    color: "#c3a6ff",
    delay: "0.12s",
    duration: "2.42s",
    driftX: "22px",
    riseDistance: "345px",
    tilt: "7deg",
  },
  {
    left: "82%",
    bottom: "-130px",
    color: "#86d7c7",
    delay: "0.06s",
    duration: "2.36s",
    driftX: "-14px",
    riseDistance: "372px",
    tilt: "-6deg",
  },
  {
    left: "92%",
    bottom: "-108px",
    color: "#ffca7a",
    delay: "0.18s",
    duration: "2.48s",
    driftX: "10px",
    riseDistance: "338px",
    tilt: "4deg",
  },
];

const grandCelebrationSparkles: SparkSpec[] = [
  {
    left: "14%",
    top: "62%",
    size: "12px",
    color: "#ffd166",
    delay: "0s",
    duration: "1.3s",
    driftX: "-44px",
    driftY: "-144px",
  },
  {
    left: "26%",
    top: "66%",
    size: "10px",
    color: "#ff8b6a",
    delay: "0.12s",
    duration: "1.24s",
    driftX: "24px",
    driftY: "-154px",
  },
  {
    left: "40%",
    top: "63%",
    size: "14px",
    color: "#68c9a8",
    delay: "0.06s",
    duration: "1.28s",
    driftX: "-16px",
    driftY: "-148px",
  },
  {
    left: "58%",
    top: "65%",
    size: "12px",
    color: "#7cb7ff",
    delay: "0.15s",
    duration: "1.32s",
    driftX: "38px",
    driftY: "-162px",
  },
  {
    left: "74%",
    top: "61%",
    size: "11px",
    color: "#ff99c8",
    delay: "0.08s",
    duration: "1.26s",
    driftX: "-28px",
    driftY: "-138px",
  },
  {
    left: "88%",
    top: "64%",
    size: "13px",
    color: "#c3a6ff",
    delay: "0.18s",
    duration: "1.34s",
    driftX: "18px",
    driftY: "-156px",
  },
];

const grandCelebrationConfetti: ConfettiSpec[] = [
  { left: "6%", color: "#ff8b6a", delay: "0s", duration: "1.9s", driftX: "28px", rotation: "12deg" },
  { left: "14%", color: "#ffd166", delay: "0.06s", duration: "2s", driftX: "-18px", rotation: "-10deg" },
  { left: "24%", color: "#68c9a8", delay: "0.1s", duration: "1.85s", driftX: "16px", rotation: "18deg" },
  { left: "34%", color: "#7cb7ff", delay: "0.02s", duration: "2.05s", driftX: "-12px", rotation: "-16deg" },
  { left: "46%", color: "#ff99c8", delay: "0.12s", duration: "1.92s", driftX: "24px", rotation: "14deg" },
  { left: "56%", color: "#c3a6ff", delay: "0.04s", duration: "2.1s", driftX: "-22px", rotation: "-12deg" },
  { left: "68%", color: "#86d7c7", delay: "0.16s", duration: "1.88s", driftX: "18px", rotation: "22deg" },
  { left: "78%", color: "#ffca7a", delay: "0.08s", duration: "2.04s", driftX: "-16px", rotation: "-18deg" },
  { left: "88%", color: "#ff8b6a", delay: "0.18s", duration: "1.94s", driftX: "20px", rotation: "16deg" },
  { left: "94%", color: "#68c9a8", delay: "0.14s", duration: "2.08s", driftX: "-20px", rotation: "-8deg" },
];

function formatPauseSeconds(pauseMs: number) {
  return Number((pauseMs / 1000).toFixed(1));
}

function parsePauseSeconds(value: string) {
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return Math.round(minimumPauseSeconds * 1000);
  }

  const clamped = Math.min(maximumPauseSeconds, Math.max(minimumPauseSeconds, parsed));
  return Math.round(clamped * 1000);
}

function formatVoiceOptionLabel(voice: SpeechSynthesisVoice) {
  const style = getVoiceStyleLabel(inferVoiceStyle(voice.lang) ?? "india");
  const shortName = voice.name.split(" (")[0].trim();
  return `${style} - ${shortName}`;
}

function wait(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function formatResponseTime(responseMs: number) {
  return `${(responseMs / 1000).toFixed(1)}s`;
}

function formatSequenceStep(step: string) {
  const normalized = step.trim();

  if (normalized.startsWith("plus ")) {
    return `+ ${normalized.slice(5)}`;
  }

  if (normalized.startsWith("minus ")) {
    return `- ${normalized.slice(6)}`;
  }

  if (normalized.startsWith("times ")) {
    return `× ${normalized.slice(6)}`;
  }

  if (normalized.startsWith("divided by ")) {
    return `÷ ${normalized.slice(11)}`;
  }

  if (normalized.startsWith("square root of ")) {
    return `√${normalized.slice(15)}`;
  }

  if (normalized.startsWith("cube root of ")) {
    return `∛${normalized.slice(13)}`;
  }

  return normalized;
}

function getSequenceStepParts(step: string) {
  const formatted = formatSequenceStep(step);

  if (/^[+\-×÷]\s/.test(formatted)) {
    return {
      operator: formatted.slice(0, 1),
      value: formatted.slice(2),
    };
  }

  return {
    operator: "",
    value: formatted,
  };
}

function formatAuditPrompt(answer: StoredPracticeAnswer) {
  return answer.spokenSequence.map(formatSequenceStep).join(" • ").replace(/\s+/g, " ").trim();
}

function CelebrationOverlay({
  variant,
  scope = "card",
}: {
  variant: "grand" | "quick";
  scope?: "card" | "screen";
}) {
  const isGrand = variant === "grand";
  const badgeTitle = isGrand ? "Perfect Round!" : "Correct!";
  const badgeSubtitle = isGrand ? "Amazing work" : "Nice job";
  const balloons = isGrand ? grandCelebrationBalloons : quickCelebrationBalloons;
  const sparkles = isGrand ? grandCelebrationSparkles : quickCelebrationSparkles;
  const confetti = isGrand ? grandCelebrationConfetti : [];

  return (
    <div
      aria-hidden="true"
      className={`practice-celebration-layer ${
        isGrand ? "practice-celebration-grand" : "practice-celebration-quick"
      } ${scope === "screen" ? "practice-celebration-screen" : "practice-celebration-card"}`}
    >
      <div className="practice-celebration-glow" />
      <div className="practice-celebration-badge">
        <span>{badgeTitle}</span>
        <small>{badgeSubtitle}</small>
      </div>

      {balloons.map((balloon, index) => (
        <div
          key={`${variant}-balloon-${index}`}
          className="practice-balloon"
          style={
            {
              left: balloon.left,
              bottom: balloon.bottom ?? "-84px",
              animationDelay: balloon.delay,
              animationDuration: balloon.duration,
              "--balloon-drift-x": balloon.driftX,
              "--balloon-rise-distance": balloon.riseDistance,
              "--balloon-tilt": balloon.tilt,
            } as CSSProperties
          }
        >
          <span className="practice-balloon-body" style={{ backgroundColor: balloon.color }} />
          <span className="practice-balloon-knot" style={{ borderTopColor: balloon.color }} />
          <span className="practice-balloon-string" />
        </div>
      ))}

      {sparkles.map((spark, index) => (
        <span
          key={`${variant}-spark-${index}`}
          className="practice-spark"
          style={
            {
              left: spark.left,
              top: spark.top,
              width: spark.size,
              height: spark.size,
              backgroundColor: spark.color,
              animationDelay: spark.delay,
              animationDuration: spark.duration,
              "--spark-drift-x": spark.driftX,
              "--spark-drift-y": spark.driftY,
            } as CSSProperties
          }
        />
      ))}

      {confetti.map((piece, index) => (
        <span
          key={`${variant}-confetti-${index}`}
          className="practice-confetti"
          style={
            {
              left: piece.left,
              backgroundColor: piece.color,
              animationDelay: piece.delay,
              animationDuration: piece.duration,
              "--confetti-drift-x": piece.driftX,
              "--confetti-rotation": piece.rotation,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function SessionAuditPanel({
  answers,
  title,
  subtitle,
}: {
  answers: StoredPracticeAnswer[];
  title: string;
  subtitle: string;
}) {
  if (answers.length === 0) {
    return null;
  }

  return (
    <section className="mt-6">
      <div className="mb-4">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
          {title}
        </p>
        <p className="mt-2 text-sm text-[var(--muted)]">{subtitle}</p>
      </div>
      <div className="grid gap-4 2xl:grid-cols-2">
        {answers.map((entry) => (
          <article
            key={`audit-${entry.questionIndex}`}
            className="rounded-[22px] border border-[var(--border)] bg-white/85 p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Question {entry.questionIndex + 1}
                </p>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  {formatAuditPrompt(entry)}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] ${
                  entry.isCorrect
                    ? "bg-[rgba(15,143,111,0.12)] text-[var(--primary-strong)]"
                    : "bg-[rgba(255,139,106,0.16)] text-[var(--accent)]"
                }`}
              >
                {entry.isCorrect ? "Correct" : "Retry"}
              </span>
            </div>
            <div className="mt-4 grid gap-3 min-[460px]:grid-cols-2 min-[720px]:grid-cols-3">
              <div className="min-w-0 rounded-[18px] bg-[rgba(15,143,111,0.06)] px-3 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
                  Answered
                </p>
                <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                  {entry.answerValue || "No answer"}
                </p>
              </div>
              <div className="min-w-0 rounded-[18px] bg-[rgba(255,204,112,0.2)] px-3 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
                  Correct
                </p>
                <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                  {entry.expectedAnswer}
                </p>
              </div>
              <div className="min-w-0 rounded-[18px] bg-[rgba(124,183,255,0.12)] px-3 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
                  Time
                </p>
                <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                  {formatResponseTime(entry.responseMs)}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function buildDefaultConfig(): PracticeConfig {
  return {
    topic: "addition_subtraction",
    difficulty: "beginner",
    totalQuestions: 10,
    numbersPerQuestion: 3,
    digitsPerNumber: 1,
    voiceStyle: "india",
    voiceSpeed: 1,
    pauseMs: 900,
    timerEnabled: false,
  };
}

function average(values: number[]) {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function createSummary(
  answers: { isCorrect: boolean; responseMs: number }[],
  startedAt: number,
): PracticeSessionSummary {
  const totalCorrect = answers.filter((answer) => answer.isCorrect).length;
  const totalIncorrect = answers.length - totalCorrect;
  const accuracy = answers.length === 0 ? 0 : (totalCorrect / answers.length) * 100;

  return {
    totalCorrect,
    totalIncorrect,
    accuracy: Number(accuracy.toFixed(1)),
    averageResponseMs: Math.round(average(answers.map((answer) => answer.responseMs))),
    durationMs: Date.now() - startedAt,
  };
}

export function PracticeExperience() {
  const [config, setConfig] = useState<PracticeConfig>(buildDefaultConfig);
  const [household, setHousehold] = useState<HouseholdSnapshot | null>(null);
  const [loadingHousehold, setLoadingHousehold] = useState(true);
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [answerStartedAt, setAnswerStartedAt] = useState<number | null>(null);
  const [sessionStartedAt, setSessionStartedAt] = useState<number | null>(null);
  const [results, setResults] = useState<StoredPracticeAnswer[]>([]);
  const [feedback, setFeedback] = useState<string>("");
  const [summary, setSummary] = useState<PracticeSessionSummary | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState("");
  const [historyCount, setHistoryCount] = useState(0);
  const [lastAccuracy, setLastAccuracy] = useState<number | null>(null);
  const [serverError, setServerError] = useState("");
  const [isCheckingAnswer, setIsCheckingAnswer] = useState(false);
  const [voiceControlState, setVoiceControlState] = useState<"idle" | "playing" | "paused">("idle");
  const [voiceResumeIndex, setVoiceResumeIndex] = useState(0);
  const [quickCelebrationKey, setQuickCelebrationKey] = useState(0);
  const [grandCelebrationKey, setGrandCelebrationKey] = useState(0);
  const voiceRunIdRef = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    const loadVoices = () => {
      const allVoices = window.speechSynthesis.getVoices();
      const voices = getSupportedVoices(allVoices, config.voiceStyle);
      setAvailableVoices(voices);

      const preferred = getRecommendedVoice(allVoices, config.voiceStyle);
      if (!preferred) {
        setSelectedVoiceName("");
        return;
      }

      const selectedStillExists = voices.some((voice) => voice.name === selectedVoiceName);
      if (!selectedVoiceName || !selectedStillExists) {
        setSelectedVoiceName(preferred.name);
      }
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [config.voiceStyle, selectedVoiceName]);

  useEffect(() => {
    let cancelled = false;

    async function loadHouseholdAndAnalytics() {
      setLoadingHousehold(true);
      setServerError("");

      try {
        const householdResponse = await fetchHousehold();
        if (!householdResponse.authenticated || !householdResponse.household) {
          if (!cancelled) {
            setHousehold(null);
            setHistoryCount(0);
            setLastAccuracy(null);
          }
          return;
        }

        const householdData = householdResponse.household;
        const analyticsResponse = await fetchAnalytics();
        if (cancelled) {
          return;
        }

        setHousehold(householdData);
        setHistoryCount(analyticsResponse.analytics.totalSessions);
        setLastAccuracy(analyticsResponse.analytics.latestSessions[0]?.summary.accuracy ?? null);
        if (householdData.child) {
          const childDefaults = householdData.child;
          setConfig((current) => ({
            ...current,
            voiceStyle: childDefaults.defaultVoice ?? current.voiceStyle,
            voiceSpeed: childDefaults.defaultVoiceSpeed ?? current.voiceSpeed,
            pauseMs: childDefaults.defaultPauseMs ?? current.pauseMs,
            difficulty: (childDefaults.defaultLevel as DifficultyLevel) ?? current.difficulty,
          }));
        }
      } catch (error) {
        if (!cancelled) {
          setServerError(error instanceof Error ? error.message : "Unable to load the household.");
        }
      } finally {
        if (!cancelled) {
          setLoadingHousehold(false);
        }
      }
    }

    void loadHouseholdAndAnalytics();

    return () => {
      cancelled = true;
    };
  }, [summary]);

  const currentQuestion = questions[currentIndex];
  const isVoicePlaying = voiceControlState === "playing";
  const isVoicePaused = voiceControlState === "paused";

  async function startQuestionAudio(question: PracticeQuestion, startIndex = 0) {
    const safeStartIndex =
      startIndex >= question.spokenSequence.length ? 0 : Math.max(0, startIndex);
    const runId = voiceRunIdRef.current + 1;
    voiceRunIdRef.current = runId;

    setVoiceResumeIndex(safeStartIndex);
    setVoiceControlState("playing");

    try {
      await speakSequence({
        sequence: question.spokenSequence,
        startIndex: safeStartIndex,
        rate: config.voiceSpeed,
        voiceName: selectedVoiceName || undefined,
        pauseMs: config.pauseMs,
        pitch: 1,
        language: getPrimaryLanguageForStyle(config.voiceStyle),
        onChunkStart: (_part, index) => {
          if (voiceRunIdRef.current !== runId) {
            return;
          }

          setVoiceResumeIndex(index);
        },
        onChunkEnd: (_part, index) => {
          if (voiceRunIdRef.current !== runId) {
            return;
          }

          setVoiceResumeIndex(Math.min(index + 1, question.spokenSequence.length));
        },
        onComplete: () => {
          if (voiceRunIdRef.current !== runId) {
            return;
          }

          setVoiceControlState("idle");
          setVoiceResumeIndex(question.spokenSequence.length);
          setFeedback("Voice finished. Enter your answer.");
        },
      });
    } finally {
      if (voiceRunIdRef.current === runId) {
        setVoiceControlState((current) => (current === "paused" ? current : "idle"));
      }
    }
  }

  useEffect(() => {
    cancelSpokenSequence();
    voiceRunIdRef.current += 1;
    setVoiceControlState("idle");
    setVoiceResumeIndex(0);

    if (currentQuestion) {
      setFeedback("Listening... Get ready to answer.");
      void startQuestionAudio(currentQuestion, 0);
    }

    return () => {
      cancelSpokenSequence();
      voiceRunIdRef.current += 1;
    };
  }, [currentIndex, questions]);

  useEffect(() => {
    return () => {
      cancelSpokenSequence();
    };
  }, []);

  function handlePauseResumeVoice() {
    if (!currentQuestion) {
      return;
    }

    if (voiceControlState === "playing") {
      setVoiceControlState("paused");
      cancelSpokenSequence();
      setFeedback("Voice paused. Tap the button to continue.");
      return;
    }

    setFeedback("Listening... Get ready to answer.");
    void startQuestionAudio(currentQuestion, voiceResumeIndex);
  }

  function stopVoicePlayback() {
    cancelSpokenSequence();
    voiceRunIdRef.current += 1;
    setVoiceControlState("idle");
  }

  function handleStartSession() {
    stopVoicePlayback();
    const generatedQuestions = generatePracticeSession(config);
    setQuestions(generatedQuestions);
    setCurrentIndex(0);
    setAnswer("");
    setResults([]);
    setSummary(null);
    setFeedback("Starting the first question...");
    setSessionStartedAt(Date.now());
    setAnswerStartedAt(Date.now());
    setServerError("");
    setVoiceResumeIndex(0);
  }

  async function handleSubmitAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentQuestion || answerStartedAt === null || sessionStartedAt === null || isCheckingAnswer) {
      return;
    }

    stopVoicePlayback();
    setIsCheckingAnswer(true);
    const numericAnswer = Number(answer);
    const isCorrect = numericAnswer === currentQuestion.answer;
    const responseMs = Date.now() - answerStartedAt;
    const nextResults = [
      ...results,
      {
        questionIndex: currentIndex,
        prompt: currentQuestion.prompt,
        spokenSequence: currentQuestion.spokenSequence,
        expectedAnswer: currentQuestion.answer,
        answerValue: answer,
        isCorrect,
        responseMs,
      },
    ];

    setResults(nextResults);
    setFeedback(
      isCorrect
        ? "Nice work. That answer is correct."
        : `Not quite. The correct answer was ${currentQuestion.answer}.`,
    );
    setAnswer("");

    if (isCorrect) {
      setQuickCelebrationKey((value) => value + 1);
    }

    const isLastQuestion = currentIndex === questions.length - 1;
    if (isLastQuestion) {
      if (isCorrect) {
        await wait(1100);
      }

      const finalSummary = createSummary(nextResults, sessionStartedAt);
      const isPerfectSession = finalSummary.totalIncorrect === 0;
      if (isPerfectSession) {
        setGrandCelebrationKey((value) => value + 1);
      }
      setSummary(finalSummary);
      try {
        await savePracticeSession({
          config,
          summary: finalSummary,
          answers: nextResults,
          startedAt: new Date(sessionStartedAt).toISOString(),
          completedAt: new Date().toISOString(),
        });
      } catch (error) {
        setServerError(error instanceof Error ? error.message : "Unable to save the session.");
      }
      setIsCheckingAnswer(false);
      return;
    }

    if (isCorrect) {
      await wait(950);
    }

    setCurrentIndex((value) => value + 1);
    setAnswerStartedAt(Date.now());
    setIsCheckingAnswer(false);
  }

  function handleReset() {
    stopVoicePlayback();
    setQuestions([]);
    setCurrentIndex(0);
    setAnswer("");
    setResults([]);
    setFeedback("");
    setSummary(null);
    setSessionStartedAt(null);
    setAnswerStartedAt(null);
    setIsCheckingAnswer(false);
    setVoiceResumeIndex(0);
  }

  const topicOptions =
    household?.subjects.map((topic) => ({
      label: topic.name,
      value: topic.code,
    })) ?? fallbackTopicOptions;
  const answeredCount = results.length;
  const correctCount = results.filter((entry) => entry.isCorrect).length;
  const totalQuestions = questions.length;

  if (loadingHousehold) {
    return (
      <section className="glass-card rounded-[24px] p-6 text-sm text-[var(--muted)]">
        Loading the local household profile and practice analytics...
      </section>
    );
  }

  if (!household?.child) {
    return (
      <section className="glass-card rounded-[24px] p-6">
        <h1 className="text-3xl font-semibold tracking-tight">Set up the household first</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted)]">
          Practice sessions now save into the local SQLite database, so this page needs a parent
          and child profile before it can start storing progress.
        </p>
        <Link
          href="/parent"
          className="mt-6 inline-flex rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-white"
        >
          Create parent profile
        </Link>
      </section>
    );
  }

  return (
    <>
      {summary?.totalIncorrect === 0 && grandCelebrationKey > 0 ? (
        <CelebrationOverlay key={`grand-screen-${grandCelebrationKey}`} variant="grand" scope="screen" />
      ) : null}

      <section className="grid gap-6 xl:grid-cols-[minmax(320px,360px)_minmax(0,1fr)]">
      <div className="glass-card rounded-[32px] p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
          Practice Setup
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Tune the session before it starts</h1>
        <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
          This screen now runs as a real client-side practice setup backed by the local SQLite
          server layer. Sessions save through API routes and persist across app restarts.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-1">
          <label className="grid min-w-0 gap-2 text-sm text-[var(--muted)]">
            Topic
            <select
              value={config.topic}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  topic: event.target.value as PracticeTopic,
                }))
              }
              className="w-full min-w-0 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 text-[var(--foreground)] outline-none"
            >
              {topicOptions.map((topic) => (
                <option key={topic.value} value={topic.value}>
                  {topic.label}
                </option>
              ))}
            </select>
          </label>

          <label className="grid min-w-0 gap-2 text-sm text-[var(--muted)]">
            Difficulty
            <select
              value={config.difficulty}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  difficulty: event.target.value as DifficultyLevel,
                }))
              }
              className="w-full min-w-0 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 text-[var(--foreground)] outline-none"
            >
              {difficultyOptions.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>

          <label className="grid min-w-0 gap-2 text-sm text-[var(--muted)]">
            Questions
            <input
              min={3}
              max={25}
              type="number"
              value={config.totalQuestions}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  totalQuestions: Number(event.target.value),
                }))
              }
              className="w-full min-w-0 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 outline-none"
            />
          </label>

          <label className="grid min-w-0 gap-2 text-sm text-[var(--muted)]">
            Numbers per question
            <input
              min={2}
              max={6}
              type="number"
              value={config.numbersPerQuestion}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  numbersPerQuestion: Number(event.target.value),
                }))
              }
              className="w-full min-w-0 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 outline-none"
            />
          </label>

          <label className="grid min-w-0 gap-2 text-sm text-[var(--muted)]">
            Digits per number
            <input
              min={1}
              max={4}
              type="number"
              value={config.digitsPerNumber}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  digitsPerNumber: Number(event.target.value),
                }))
              }
              className="w-full min-w-0 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 outline-none"
            />
          </label>

          <label className="grid min-w-0 gap-2 text-sm text-[var(--muted)]">
            Speech speed
            <input
              min={0.6}
              max={1.5}
              step={0.1}
              type="number"
              value={config.voiceSpeed}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  voiceSpeed: Number(event.target.value),
                }))
              }
              className="w-full min-w-0 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 outline-none"
            />
          </label>

          <label className="grid min-w-0 gap-2 text-sm text-[var(--muted)]">
            Pause between numbers (seconds)
            <input
              min={minimumPauseSeconds}
              max={maximumPauseSeconds}
              step={0.1}
              type="number"
              value={formatPauseSeconds(config.pauseMs)}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  pauseMs: parsePauseSeconds(event.target.value),
                }))
              }
              className="w-full min-w-0 rounded-[18px] border border-[var(--border)] bg-white/90 px-4 py-3 outline-none"
            />
          </label>

          <label className="grid min-w-0 gap-2 text-sm text-[var(--muted)]">
            Browser voice
            <select
              value={selectedVoiceName}
              onChange={(event) => {
                const nextVoiceName = event.target.value;
                setSelectedVoiceName(nextVoiceName);
                const nextVoice = availableVoices.find((voice) => voice.name === nextVoiceName);
                const inferredStyle = inferVoiceStyle(nextVoice?.lang);
                if (inferredStyle) {
                  setConfig((current) => ({
                    ...current,
                    voiceStyle: inferredStyle,
                  }));
                }
              }}
              className="w-full min-w-0 max-w-full rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 text-[var(--foreground)] outline-none"
              title={selectedVoiceName || "Recommended natural voice"}
            >
              <option value="">Recommended natural voice</option>
              {availableVoices.map((voice) => (
                <option key={`${voice.name}-${voice.lang}`} value={voice.name}>
                  {formatVoiceOptionLabel(voice)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <div className="rounded-[16px] border border-[var(--border)] bg-white px-4 py-4">
            <p className="text-sm text-[var(--muted)]">Saved practice sessions</p>
            <p className="mt-2 text-2xl font-semibold">{historyCount}</p>
          </div>
          <div className="rounded-[16px] border border-[var(--border)] bg-white px-4 py-4">
            <p className="text-sm text-[var(--muted)]">Latest accuracy</p>
            <p className="mt-2 text-2xl font-semibold">
              {lastAccuracy === null ? "No sessions yet" : `${lastAccuracy}%`}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={handleStartSession}
            disabled={isCheckingAnswer}
            className="rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            Generate Session
          </button>
          <button
            onClick={handleReset}
            disabled={isCheckingAnswer}
            className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-[var(--foreground)] disabled:opacity-60"
          >
            Reset
          </button>
        </div>

        {serverError ? (
          <div className="mt-6 rounded-[16px] border border-[rgba(217,48,37,0.18)] bg-white px-4 py-4 text-sm text-[var(--accent)]">
            {serverError}
          </div>
        ) : null}
      </div>

      <div className="glass-card rounded-[24px] p-6">
        <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
          Practice Player
        </p>

        {questions.length === 0 ? (
          <div className="mt-6 rounded-[20px] border border-[var(--border)] bg-white p-6">
            <h2 className="text-2xl font-semibold tracking-tight">No session generated yet</h2>
            <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
              Choose the topic, level, speed, and voice settings on the left, then generate a
              fresh practice set.
            </p>
            <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
              The browser voice list stays limited to natural Indian, US, and UK voices so the
              sound remains consistent while kids practice.
            </p>
          </div>
        ) : summary ? (
          <div className="relative mt-6 overflow-hidden rounded-[20px] border border-[var(--border)] bg-white p-6">
            <p className="text-sm text-[var(--muted)]">Session complete</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">
              {summary.totalCorrect} correct out of {summary.totalCorrect + summary.totalIncorrect}
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-[16px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm text-[var(--muted)]">Overall score</p>
                <p className="mt-2 text-2xl font-semibold">
                  {summary.totalCorrect} / {summary.totalCorrect + summary.totalIncorrect}
                </p>
              </div>
              <div className="rounded-[16px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm text-[var(--muted)]">Accuracy</p>
                <p className="mt-2 text-2xl font-semibold">{summary.accuracy}%</p>
              </div>
              <div className="rounded-[16px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm text-[var(--muted)]">Average response</p>
                <p className="mt-2 text-2xl font-semibold">
                  {(summary.averageResponseMs / 1000).toFixed(1)}s
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm text-[var(--muted)]">
              Topic completed: {topicOptions.find((item) => item.value === config.topic)?.label ?? config.topic}
            </p>
            {summary.totalIncorrect === 0 ? (
              <p className="mt-3 text-sm font-semibold text-[var(--primary-strong)]">
                Every answer was right. Enjoy the full celebration!
              </p>
            ) : null}
            <SessionAuditPanel
              answers={results}
              title="Question Audit"
              subtitle="Here is a full session review with each answer, the correct result, and the time taken."
            />
            <button
              onClick={handleReset}
              className="mt-6 rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-white"
            >
              Build another session
            </button>
          </div>
        ) : currentQuestion ? (
          <div className="relative mt-6 overflow-hidden rounded-[20px] border border-[var(--border)] bg-white p-6">
            {quickCelebrationKey > 0 ? (
              <CelebrationOverlay key={`quick-${quickCelebrationKey}`} variant="quick" />
            ) : null}
            <div className="mb-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-[16px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm text-[var(--muted)]">Score so far</p>
                <p className="mt-2 text-2xl font-semibold">
                  {correctCount} / {totalQuestions}
                </p>
              </div>
              <div className="rounded-[16px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm text-[var(--muted)]">Answered</p>
                <p className="mt-2 text-2xl font-semibold">
                  {answeredCount} / {totalQuestions}
                </p>
              </div>
              <div className="rounded-[16px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm text-[var(--muted)]">Current question</p>
                <p className="mt-2 text-2xl font-semibold">
                  {currentIndex + 1} / {totalQuestions}
                </p>
              </div>
            </div>
            <p className="text-sm text-[var(--muted)]">
              Question {currentIndex + 1} of {questions.length}
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_220px] md:grid-cols-[minmax(0,1fr)_250px] md:items-start">
              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
                  Question Sequence
                </p>
                <div className="mt-3 inline-flex min-w-[120px] flex-col items-end gap-1 rounded-[14px] border border-[var(--border)] bg-[var(--secondary)]/55 px-3 py-2">
                  {currentQuestion.spokenSequence.map((part, index) => {
                    const step = getSequenceStepParts(part);

                    return (
                      <div
                        key={`${currentIndex}-${index}-${part}`}
                        className="flex items-baseline justify-end gap-2 tabular-nums"
                      >
                        <span
                          aria-hidden="true"
                          className={`w-4 text-center text-[0.95rem] font-semibold leading-none text-[var(--muted)] ${
                            step.operator ? "" : "opacity-0"
                          }`}
                        >
                          {step.operator || "+"}
                        </span>
                        <span className="min-w-[72px] text-right text-[clamp(1.2rem,4vw,1.8rem)] font-semibold leading-none tracking-tight">
                          {step.value}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 border-t border-[var(--border)]" />
                <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
                  Top to bottom: {currentQuestion.displayText}
                </p>
              </div>

              <form
                onSubmit={handleSubmitAnswer}
                className="rounded-[20px] border border-[var(--border)] bg-white p-5"
              >
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
                  Your Answer
                </p>
                <label className="mt-4 block text-sm text-[var(--muted)]" htmlFor="answer">
                  Enter answer
                </label>
                <input
                  id="answer"
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  className="mt-3 w-full rounded-[16px] border border-[var(--border)] px-4 py-3 outline-none"
                  placeholder="Type here"
                  autoComplete="off"
                  inputMode="numeric"
                  disabled={isCheckingAnswer}
                />
                <div className="mt-4 grid gap-3">
                  <button
                    type="submit"
                    disabled={isCheckingAnswer}
                    className="w-full rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-medium text-white disabled:opacity-60"
                  >
                    {isCheckingAnswer ? "Checking..." : "Check Answer"}
                  </button>
                  <button
                    type="button"
                    onClick={handlePauseResumeVoice}
                    disabled={isCheckingAnswer}
                    className="w-full rounded-full border border-[var(--border)] bg-white px-5 py-3 text-sm font-medium text-[var(--foreground)] disabled:opacity-60"
                  >
                    {isVoicePlaying
                      ? "Pause Audio"
                      : isVoicePaused
                        ? "Continue Audio"
                        : "Hear Again"}
                  </button>
                </div>
              </form>
            </div>

            <div className="mt-4 rounded-[16px] border border-[var(--border)] bg-white px-4 py-4 text-sm text-[var(--muted)]">
              {feedback || "Start the voice and answer the current question."}
            </div>
            <SessionAuditPanel
              answers={results}
              title="Session Audit"
              subtitle="Answered questions show up here so the child can track progress through the round."
            />
          </div>
        ) : null}
      </div>
    </section>
    </>
  );
}
