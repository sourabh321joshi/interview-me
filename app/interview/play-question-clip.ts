type QuestionClip = { seq: number; text: string; proof?: string };

async function fetchQuestionClip(id: string, clip: QuestionClip, signal: AbortSignal) {
  signal.throwIfAborted();
  const response = await fetch("/api/v1/voice/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ interview_id: id, ...clip }),
    signal,
  });
  if (!response.ok) throw new Error("Question audio unavailable");
  return response.blob();
}

async function playQuestionClip(audio: HTMLAudioElement, blob: Blob, signal: AbortSignal, onPlaying?: () => void) {
  signal.throwIfAborted();
  const url = URL.createObjectURL(blob);
  let cancel = () => {};
  try {
    audio.src = url;
    await new Promise<void>((resolve, reject) => {
      cancel = () => reject(signal.reason);
      signal.addEventListener("abort", cancel, { once: true });
      audio.onended = () => resolve();
      audio.onerror = () => reject(new Error("Question audio failed"));
      audio.play().then(() => { if (!signal.aborted) onPlaying?.(); }, reject);
    });
  } finally {
    signal.removeEventListener("abort", cancel);
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    URL.revokeObjectURL(url);
  }
}

export function createQuestionPlayback(id: string, signal: AbortSignal, onPlaying?: () => void) {
  const audio = new Audio();
  let downloads: Promise<Blob | void> = Promise.resolve();
  let playback = Promise.resolve();

  return {
    enqueue(clip: QuestionClip) {
      // Start preparing the next clip as soon as the previous download finishes.
      const buffered = downloads.then(() => fetchQuestionClip(id, clip, signal));
      // Handle a failed download immediately, even while its playback slot is waiting.
      void buffered.catch(() => {});
      downloads = buffered;
      playback = playback.then(async () => playQuestionClip(audio, await buffered, signal, onPlaying));
      return playback;
    },
    finished: () => playback,
  };
}
