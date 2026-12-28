"use client";

import React, { useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";

interface AudioListenButtonProps {
  text: string;
  onDark?: boolean;
  label?: string;
}

export default function AudioListenButton({
  text,
  onDark = false,
  label = "استمع للخبر",
}: AudioListenButtonProps) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggle = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;

    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices();
    const arabicVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
    if (arabicVoice) utterance.voice = arabicVoice;
    utterance.lang = "ar-SA";
    utterance.rate = 0.96;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utterance);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={`audio-btn ${onDark ? "on-dark" : ""} ${speaking ? "speaking" : ""}`}
      aria-pressed={speaking}
      aria-label={speaking ? "إيقاف قراءة الخبر" : "الاستماع للخبر صوتياً"}
    >
      {speaking ? (
        <>
          <span className="eq-bars" aria-hidden="true">
            <span className="eq-bar" />
            <span className="eq-bar" />
            <span className="eq-bar" />
          </span>
          <Square size={12} fill="currentColor" aria-hidden="true" />
          <span>إيقاف الصوت</span>
        </>
      ) : (
        <>
          <Volume2 size={15} aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
