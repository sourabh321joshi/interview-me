"use client";

import { createQuestionPlayback } from "./play-question-clip";
import { useEffect, useState } from "react";

export default function LunaQuestion({ id, seq, text, onSpeaking }: {
  id: string; seq: number; text: string; onSpeaking: (value: boolean) => void;
}) {
  const [status, setStatus] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    async function play() {
      onSpeaking(true);
      try {
        const player = createQuestionPlayback(id, controller.signal);
        const question = text.trim();
        if (question.length <= 500) {
          if (question) player.enqueue({ seq, text: question });
        } else {
          const sentences = new Intl.Segmenter("en", { granularity: "sentence" }).segment(question);
          for (const { segment } of sentences) {
            const sentence = segment.trim();
            for (let i = 0; i < sentence.length; i += 500) player.enqueue({ seq, text: sentence.slice(i, i + 500) });
          }
        }
        await player.finished();
      } catch {
        if (!controller.signal.aborted) {
          controller.abort();
          setStatus("Luna playback unavailable. Select Play question to use your device voice.");
          onSpeaking(false);
        }
      } finally {
        if (!controller.signal.aborted) onSpeaking(false);
      }
    }
    const timer = setTimeout(() => void play(), 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
      onSpeaking(false);
    };
  }, [id, seq, text, onSpeaking]);
  return status ? <span role="status" className="text-xs text-muted">{status}</span> : null;
}
