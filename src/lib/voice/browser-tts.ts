import { VoiceStyle } from "@/types/practice";
import {
  getPrimaryLanguageForStyle,
  inferVoiceStyle,
  languageMatchesVoiceStyle,
} from "@/lib/voice/voice-style";

type SpeakNumbersOptions = {
  sequence: string[];
  startIndex?: number;
  rate?: number;
  pitch?: number;
  voiceName?: string;
  language?: string;
  pauseMs?: number;
  onChunkEnd?: (part: string, index: number) => void;
  onChunkStart?: (part: string, index: number) => void;
  onComplete?: () => void;
};

const noveltyVoicePattern =
  /Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Grandma|Grandpa|Jester|Junior|Organ|Rocko|Superstar|Trinoids|Whisper|Wobble|Zarvox/i;

const preferredVoices: Record<VoiceStyle, string[]> = {
  india: ["Rishi", "Lekha", "Veena", "Aashi", "Aarav"],
  us: ["Samantha", "Ava", "Allison", "Eddy", "Nathan", "Nicky"],
  uk: ["Daniel", "Serena", "Martha", "Arthur", "Kate", "Oliver"],
} as const;

let activeSpeechRunId = 0;

function delay(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function scoreVoice(voice: SpeechSynthesisVoice, voiceStyle: VoiceStyle) {
  let score = 0;
  if (!noveltyVoicePattern.test(voice.name)) {
    score += 4;
  }
  if (languageMatchesVoiceStyle(voice.lang, voiceStyle)) {
    score += 8;
  } else if (voice.lang.startsWith("en")) {
    score += 2;
  }
  if (voice.localService) {
    score += 2;
  }

  const preferredIndex = preferredVoices[voiceStyle].findIndex((name) =>
    voice.name.toLowerCase().includes(name.toLowerCase()),
  );
  if (preferredIndex >= 0) {
    score += 12 - preferredIndex;
  }

  return score;
}

export function getNaturalVoices(voices: SpeechSynthesisVoice[]) {
  const filtered = voices.filter((voice) => !noveltyVoicePattern.test(voice.name));
  return filtered.length > 0 ? filtered : voices;
}

export function getVoicesForStyle(voices: SpeechSynthesisVoice[], voiceStyle: VoiceStyle) {
  const naturalVoices = getNaturalVoices(voices);
  const supportedVoices = naturalVoices.filter(
    (voice) =>
      languageMatchesVoiceStyle(voice.lang, "india") ||
      languageMatchesVoiceStyle(voice.lang, "us") ||
      languageMatchesVoiceStyle(voice.lang, "uk"),
  );
  const matchingVoices = supportedVoices.filter((voice) =>
    languageMatchesVoiceStyle(voice.lang, voiceStyle),
  );
  const voicesToSort = matchingVoices.length > 0 ? matchingVoices : supportedVoices;

  return [...voicesToSort].sort(
    (left, right) => scoreVoice(right, voiceStyle) - scoreVoice(left, voiceStyle),
  );
}

export function getSupportedVoices(voices: SpeechSynthesisVoice[], preferredStyle: VoiceStyle) {
  const naturalVoices = getNaturalVoices(voices);
  const supportedVoices = naturalVoices.filter((voice) => inferVoiceStyle(voice.lang) !== null);

  return [...supportedVoices].sort(
    (left, right) => scoreVoice(right, preferredStyle) - scoreVoice(left, preferredStyle),
  );
}

export function getRecommendedVoice(
  voices: SpeechSynthesisVoice[],
  voiceStyle: VoiceStyle,
) {
  return getVoicesForStyle(voices, voiceStyle)[0];
}

export function cancelSpokenSequence() {
  activeSpeechRunId += 1;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export async function speakSequence({
  sequence,
  startIndex = 0,
  rate = 1,
  pitch = 1,
  voiceName,
  language,
  pauseMs = 900,
  onChunkEnd,
  onChunkStart,
  onComplete,
}: SpeakNumbersOptions) {
  if (typeof window === "undefined") {
    return;
  }

  const runId = activeSpeechRunId + 1;
  activeSpeechRunId = runId;
  const safeStartIndex = Math.max(0, Math.min(startIndex, Math.max(sequence.length - 1, 0)));
  if (!("speechSynthesis" in window)) {
    for (let index = safeStartIndex; index < sequence.length; index += 1) {
      const part = sequence[index];
      if (runId !== activeSpeechRunId) {
        return;
      }

      onChunkStart?.(part, index);
      await delay(Math.max(480, pauseMs * 0.85));
      if (runId !== activeSpeechRunId) {
        return;
      }
      onChunkEnd?.(part, index);
      if (index < sequence.length - 1) {
        await delay(pauseMs);
      }
    }

    if (runId === activeSpeechRunId) {
      onComplete?.();
    }
    return;
  }

  const voices = window.speechSynthesis.getVoices();
  const selectedVoice = voiceName ? voices.find((voice) => voice.name === voiceName) : undefined;
  window.speechSynthesis.cancel();

  for (let index = safeStartIndex; index < sequence.length; index += 1) {
    const part = sequence[index];
    if (runId !== activeSpeechRunId) {
      return;
    }

    onChunkStart?.(part, index);
    await new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) {
          return;
        }

        settled = true;
        resolve();
      };
      const utterance = new SpeechSynthesisUtterance(part.trim().endsWith(".") ? part.trim() : `${part.trim()}.`);
      utterance.rate = Math.min(1.25, Math.max(0.7, rate));
      utterance.pitch = Math.min(1.1, Math.max(0.9, pitch));
      utterance.volume = 1;
      if (selectedVoice) {
        utterance.voice = selectedVoice;
        utterance.lang = selectedVoice.lang;
      } else {
        utterance.lang = language ?? getPrimaryLanguageForStyle("india");
      }
      utterance.onend = finish;
      utterance.onerror = finish;
      window.speechSynthesis.speak(utterance);
    });
    if (runId !== activeSpeechRunId) {
      return;
    }
    onChunkEnd?.(part, index);
    if (index < sequence.length - 1) {
      await delay(pauseMs);
      if (runId !== activeSpeechRunId) {
        return;
      }
    }
  }

  if (runId === activeSpeechRunId) {
    onComplete?.();
  }
}
