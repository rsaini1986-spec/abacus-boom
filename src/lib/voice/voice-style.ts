import { VoiceStyle } from "@/types/practice";

export const voiceStyleOptions: Array<{ label: string; value: VoiceStyle }> = [
  { label: "Indian", value: "india" },
  { label: "US", value: "us" },
  { label: "UK", value: "uk" },
];

const voiceStyleLabels: Record<VoiceStyle, string> = {
  india: "Indian",
  us: "US",
  uk: "UK",
};

const legacyVoiceStyleMap: Record<string, VoiceStyle> = {
  female: "india",
  male: "india",
  india: "india",
  "en-in": "india",
  us: "us",
  "en-us": "us",
  uk: "uk",
  "en-gb": "uk",
};

export const voiceStyleLanguages: Record<VoiceStyle, string[]> = {
  india: ["en-IN", "hi-IN"],
  us: ["en-US"],
  uk: ["en-GB"],
};

export function normalizeVoiceStyle(value: string | null | undefined): VoiceStyle {
  if (!value) {
    return "india";
  }

  return legacyVoiceStyleMap[value.trim().toLowerCase()] ?? "india";
}

export function getVoiceStyleLabel(style: VoiceStyle | string | null | undefined) {
  return voiceStyleLabels[normalizeVoiceStyle(style)];
}

export function getPrimaryLanguageForStyle(style: VoiceStyle | string | null | undefined) {
  return voiceStyleLanguages[normalizeVoiceStyle(style)][0];
}

export function languageMatchesVoiceStyle(
  language: string,
  style: VoiceStyle | string | null | undefined,
) {
  const normalizedLanguage = language.toLowerCase();
  const normalizedStyle = normalizeVoiceStyle(style);
  return voiceStyleLanguages[normalizedStyle].some((candidate) =>
    normalizedLanguage.startsWith(candidate.toLowerCase()),
  );
}

export function inferVoiceStyle(language: string | null | undefined): VoiceStyle | null {
  if (!language) {
    return null;
  }

  for (const style of Object.keys(voiceStyleLanguages) as VoiceStyle[]) {
    if (languageMatchesVoiceStyle(language, style)) {
      return style;
    }
  }

  return null;
}
