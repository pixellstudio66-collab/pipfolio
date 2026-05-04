import { useCallback, useEffect, useRef } from "react";

declare global {
  interface Window {
    puter?: any;
  }
}

type VoiceConfig = {
  voice: string;
  provider: "openai" | "aws-polly";
  engine?: "neural";
};

export const VOICE_POOL: VoiceConfig[] = [
  { voice: "alloy", provider: "openai" },
  { voice: "nova", provider: "openai" },
  { voice: "echo", provider: "openai" },
  { voice: "shimmer", provider: "openai" },
  { voice: "onyx", provider: "openai" },
  { voice: "Joanna", provider: "aws-polly", engine: "neural" },
  { voice: "Matthew", provider: "aws-polly", engine: "neural" },
];

export type LockedVoiceId = "random" | string;

const PUTER_SRC = "https://js.puter.com/v2/";

const loadPuter = (): Promise<void> => {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.puter) return Promise.resolve();
  const existing = document.querySelector(`script[src="${PUTER_SRC}"]`) as HTMLScriptElement | null;
  if (existing) {
    return new Promise((resolve) => {
      if (window.puter) return resolve();
      existing.addEventListener("load", () => resolve(), { once: true });
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = PUTER_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Puter.js"));
    document.head.appendChild(script);
  });
};

export const usePuterSpeech = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speakingRef = useRef(false);

  useEffect(() => {
    loadPuter().catch((e) => console.warn("[puter] load failed", e));
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch { /* noop */ }
      audioRef.current = null;
    }
    speakingRef.current = false;
  }, []);

  const speak = useCallback(async (text: string, lockedVoiceId?: LockedVoiceId) => {
    if (!text?.trim()) return;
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
    const pick = locked ?? VOICE_POOL[Math.floor(Math.random() * VOICE_POOL.length)];

    try {
      await loadPuter();
      if (!window.puter?.ai?.txt2speech) throw new Error("Puter TTS unavailable");

      const audio: HTMLAudioElement = await window.puter.ai.txt2speech(cleaned, {
        provider: pick.provider,
        voice: pick.voice,
        model: pick.provider === "openai" ? "gpt-4o-mini-tts" : undefined,
        engine: pick.engine,
      });

      audioRef.current = audio;
      speakingRef.current = true;
      audio.addEventListener("ended", () => { speakingRef.current = false; });
      audio.addEventListener("pause", () => { speakingRef.current = false; });
      await audio.play();
    } catch (err) {
      console.warn("[puter] TTS failed, falling back to browser:", err);
      if (typeof window !== "undefined" && window.speechSynthesis) {
        const u = new SpeechSynthesisUtterance(cleaned);
        u.rate = 0.98;
        u.pitch = 1.05;
        window.speechSynthesis.speak(u);
      }
    }
  }, [stop]);

  const isSpeaking = () => speakingRef.current || !!window.speechSynthesis?.speaking;

  return { speak, stop, isSpeaking };
};
