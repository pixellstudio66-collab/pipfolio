import { useCallback, useRef } from "react";

interface VoiceSettings {
  speed: number;
  pitch: number;
  voiceName: string;
  autoSpeak: boolean;
}

const DEFAULT_SETTINGS: VoiceSettings = {
  speed: 0.95,
  pitch: 1.1,
  voiceName: "",
  autoSpeak: false,
};

export const useVoiceSpeech = () => {
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const getSettings = (): VoiceSettings => {
    try {
      const saved = localStorage.getItem("voice-settings");
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  };

  const saveSettings = (settings: Partial<VoiceSettings>) => {
    const current = getSettings();
    localStorage.setItem("voice-settings", JSON.stringify({ ...current, ...settings }));
  };

  const speak = useCallback((text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();

    const cleanText = text.replace(/[#*_`~>\-|]/g, "").replace(/\n+/g, ". ").trim();
    const settings = getSettings();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = settings.speed;
    utterance.pitch = settings.pitch;

    const voices = window.speechSynthesis.getVoices();
    if (settings.voiceName) {
      const voice = voices.find(v => v.name === settings.voiceName);
      if (voice) utterance.voice = voice;
    } else {
      const deepMale = voices.find(v =>
        v.lang.startsWith("en") && (v.name.toLowerCase().includes("male") || v.name.includes("Daniel") || v.name.includes("David"))
      );
      if (deepMale) utterance.voice = deepMale;
    }

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, []);

  const stop = useCallback(() => {
    window.speechSynthesis?.cancel();
  }, []);

  const isSpeaking = () => window.speechSynthesis?.speaking ?? false;

  return { speak, stop, isSpeaking, getSettings, saveSettings };
};
