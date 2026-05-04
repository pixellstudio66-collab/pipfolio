import { useCallback, useEffect, useRef, useState } from "react";

type VoiceConfig = {
  /** Display id used in UI / localStorage */
  voice: string;
  provider: "browser";
  /** Hints used to pick a matching SpeechSynthesisVoice */
  match: { gender?: "male" | "female"; keywords: string[]; lang?: string };
  rate: number;
  pitch: number;
};

export type LockedVoiceId = "random" | string;

/**
 * Premium-feel voice presets mapped onto the browser's built-in
 * SpeechSynthesis voices. No external login, no network calls.
 */
export const VOICE_POOL: VoiceConfig[] = [
  { voice: "alloy",   provider: "browser", match: { gender: "male",   keywords: ["daniel", "alex", "google uk english male", "microsoft guy"] },     rate: 1.0,  pitch: 1.0 },
  { voice: "nova",    provider: "browser", match: { gender: "female", keywords: ["samantha", "jenny", "google us english", "microsoft aria"] },    rate: 1.05, pitch: 1.15 },
  { voice: "echo",    provider: "browser", match: { gender: "male",   keywords: ["fred", "microsoft david", "google uk english male"] },           rate: 0.95, pitch: 0.9 },
  { voice: "shimmer", provider: "browser", match: { gender: "female", keywords: ["victoria", "karen", "microsoft zira", "google uk english female"] }, rate: 1.0,  pitch: 1.2 },
  { voice: "onyx",    provider: "browser", match: { gender: "male",   keywords: ["alex", "microsoft mark", "daniel"] },                              rate: 0.92, pitch: 0.8 },
  { voice: "Joanna",  provider: "browser", match: { gender: "female", keywords: ["samantha", "microsoft aria", "google us english"], lang: "en-US" }, rate: 1.0, pitch: 1.05 },
  { voice: "Matthew", provider: "browser", match: { gender: "male",   keywords: ["alex", "microsoft guy", "daniel"], lang: "en-US" },                rate: 0.98, pitch: 0.95 },
];

const loadVoices = (): Promise<SpeechSynthesisVoice[]> =>
  new Promise((resolve) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return resolve([]);
    const existing = window.speechSynthesis.getVoices();
    if (existing && existing.length) return resolve(existing);
    const handler = () => {
      window.speechSynthesis.removeEventListener("voiceschanged", handler);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener("voiceschanged", handler);
    setTimeout(() => resolve(window.speechSynthesis.getVoices() ?? []), 1500);
  });

const pickBrowserVoice = (
  voices: SpeechSynthesisVoice[],
  cfg: VoiceConfig
): SpeechSynthesisVoice | undefined => {
  const en = voices.filter(v => v.lang?.toLowerCase().startsWith("en"));
  const pool = en.length ? en : voices;
  for (const kw of cfg.match.keywords) {
    const found = pool.find(v => v.name.toLowerCase().includes(kw.toLowerCase()));
    if (found) return found;
  }
  if (cfg.match.lang) {
    const langMatch = pool.find(v => v.lang === cfg.match.lang);
    if (langMatch) return langMatch;
  }
  return pool[0];
};

export const usePuterSpeech = () => {
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speakingRef = useRef(false);
  const [voicesReady, setVoicesReady] = useState(false);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    let mounted = true;
    loadVoices().then(v => {
      if (!mounted) return;
      voicesRef.current = v;
      setVoicesReady(true);
    });
    return () => { mounted = false; };
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    utterRef.current = null;
    speakingRef.current = false;
  }, []);

  const speak = useCallback(async (text: string, lockedVoiceId?: LockedVoiceId) => {
    if (!text?.trim() || typeof window === "undefined" || !window.speechSynthesis) return;
    stop();

    const cleaned = text
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/[#*_~>|]/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\n+/g, ". ")
      .trim();
    if (!cleaned) return;

    const locked = lockedVoiceId && lockedVoiceId !== "random"
      ? VOICE_POOL.find(v => v.voice === lockedVoiceId)
      : undefined;
    const cfg = locked ?? VOICE_POOL[Math.floor(Math.random() * VOICE_POOL.length)];

    if (!voicesRef.current.length) {
      voicesRef.current = await loadVoices();
    }
    const voice = pickBrowserVoice(voicesRef.current, cfg);

    const utter = new SpeechSynthesisUtterance(cleaned);
    if (voice) utter.voice = voice;
    utter.rate = cfg.rate;
    utter.pitch = cfg.pitch;
    utter.volume = 1;
    utter.onend = () => { speakingRef.current = false; };
    utter.onerror = () => { speakingRef.current = false; };

    utterRef.current = utter;
    speakingRef.current = true;
    window.speechSynthesis.speak(utter);
  }, [stop]);

  const isSpeaking = () => speakingRef.current || !!window.speechSynthesis?.speaking;

  return { speak, stop, isSpeaking, voicesReady };
};
