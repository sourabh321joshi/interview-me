"use client";

import { useEffect, useRef, useState } from "react";
import { Spinner } from "../components/spinner";

export default function LiveCaptions({ interviewId, onWords, onRecording, showCaptions = true, disabled = false }: { disabled?: boolean; interviewId?: string; showCaptions?: boolean; onWords?: (words: string) => void; onRecording?: (active: boolean) => void }) {
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState("");
  const [caption, setCaption] = useState("");
  const cancel = useRef<(() => void) | null>(null);
  const finish = useRef<(() => void) | null>(null);
  useEffect(() => () => cancel.current?.(), []);

  async function start() {
    if (disabled || cancel.current) return;
    let closed = false;
    let stopping = false;
    let finalText = "";
    let interim = "";
    let mic: MediaStream | undefined;
    let socket: WebSocket | undefined;
    let recorder: MediaRecorder | undefined;
    let timer: number | undefined;
    const abort = new AbortController();
    let receipt: { id: string; proof: string } | undefined;
    let startedAt: number | undefined;
    let sentSeconds = 0;
    let providerSeconds: number | undefined;
    function release() {
      if (closed) return;
      closed = true;
      abort.abort();
      const seconds = Math.min(60, providerSeconds ?? sentSeconds);
      if (interviewId && receipt && seconds > 0) {
        void fetch("/api/v1/voice/stt-usage", {
          method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
          body: JSON.stringify({
            interview_id: interviewId, ...receipt, seconds,
            source: providerSeconds === undefined ? "client_estimate" : "provider_metadata",
          }),
        }).catch(() => {});
      }
      clearTimeout(timer);
      if (recorder?.state === "recording") recorder.stop();
      mic?.getTracks().forEach(track => track.stop());
      socket?.close();
      cancel.current = null;
      finish.current = null;
    }
    function end(message: string) {
      if (closed) return;
      if (interim) onWords?.(interim);
      release();
      onRecording?.(false);
      setStatus(message);
      setActive(false);
    }
    function stop() {
      if (stopping) return;
      if (recorder?.state !== "recording") return end("Stopped.");
      stopping = true;
      recorder.stop();
      mic?.getTracks().forEach(track => track.stop());
      setStatus("Finishing captions…");
      clearTimeout(timer);
      timer = window.setTimeout(() => end("Stopped."), 4000);
    }
    cancel.current = release;
    finish.current = stop;
    onRecording?.(true);
    setActive(true);
    setCaption("");
    setStatus("Waiting for microphone permission…");
    try {
      const audio = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (closed) { audio.getTracks().forEach(track => track.stop()); return; }
      mic = audio;
      recorder = new MediaRecorder(audio);
      mic.getAudioTracks()[0].addEventListener("ended", stop, { once: true });
      setStatus("Connecting to Deepgram…");
      timer = window.setTimeout(() => end("Connection timed out. Try again."), 15000);
      const response = await fetch(interviewId ? "/api/v1/voice/stt-token" : "/api/v1/voice-test/token", {
        method: "POST", signal: abort.signal,
        headers: interviewId ? { "Content-Type": "application/json" } : undefined,
        body: interviewId ? JSON.stringify({ interview_id: interviewId }) : undefined,
      });
      const data = await response.json();
      if (closed) return;
      if (!response.ok) return end(data.error?.message ?? "Could not connect.");
      receipt = data.usage_receipt;
      const url = new URL(data.ws_url ?? "wss://api.deepgram.com/v1/listen");
      const params = data.connect_params;
      url.search = new URLSearchParams({ model: params?.model ?? "nova-3", language: params?.language ?? "multi", smart_format: "true", interim_results: "true" }).toString();
      if (params) {
        url.searchParams.set("endpointing", String(params.endpointing));
        for (const term of params.keyterms) url.searchParams.append("keyterm", term);
      }
      const ws = new WebSocket(url, ["bearer", data.access_token]);
      socket = ws;
      recorder.ondataavailable = event => {
        if (!closed && ws.readyState === WebSocket.OPEN && event.data.size) {
          ws.send(event.data);
          if (startedAt !== undefined) sentSeconds = (performance.now() - startedAt) / 1000;
        }
      };
      recorder.onstop = () => {
        if (!closed && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "CloseStream" }));
      };
      recorder.onerror = () => end("Microphone recording failed.");
      ws.onopen = () => {
        if (closed) return;
        startedAt = performance.now();
        try { recorder!.start(250); } catch { return end("Browser could not start recording."); }
        setStatus("Listening · stops after one minute");
        clearTimeout(timer);
        timer = window.setTimeout(stop, 60000);
      };
      ws.onmessage = event => {
        if (closed) return;
        const result = JSON.parse(event.data);
        if (result.type === "Metadata" && typeof result.duration === "number" && Number.isFinite(result.duration) && result.duration > 0) {
          providerSeconds = result.duration;
        }
        if (result.type !== "Results") return;
        const words = result.channel?.alternatives?.[0]?.transcript ?? "";
        const text = [finalText, words].filter(Boolean).join(" ");
        interim = result.is_final ? "" : words;
        if (result.is_final) {
          finalText = text;
          if (words) onWords?.(words);
        }
        setCaption(interviewId ? interim : text);
      };
      ws.onerror = () => end("Deepgram connection failed. Try the local microphone test.");
      ws.onclose = () => end(stopping ? "Stopped." : "Deepgram disconnected.");
    } catch {
      end("Could not start live captions. Check your microphone permission and connection.");
    }
  }
  const waiting = active && !status.startsWith("Listening");
  if (interviewId) return <div className="space-y-1 text-sm">
    <button type="button" className="rounded-lg border border-line px-3 py-1 font-semibold disabled:opacity-50" disabled={disabled} onClick={active ? () => finish.current?.() : start}>{active ? "Finish dictation" : "Dictate answer"}</button>
    <p className="text-xs text-muted">Dictation shares audio and profile skill terms with Deepgram.</p>
    <p role="status" className="max-h-16 overflow-y-auto break-words text-sm text-indigo-800">{waiting && <Spinner className="mr-2 size-3 align-middle" />}{status}{active && showCaptions && caption ? " · " + caption : ""}</p>
  </div>;
  return <section className="surface space-y-4 p-5">
    <h2 className="font-semibold">Live captions</h2>
    <p className="text-muted">Starting sends microphone audio to Deepgram for up to one minute. Speak in English or Hinglish. Deepgram usage charges may apply.</p>
    <button className="action" onClick={active ? () => finish.current?.() : start}>{active ? "Stop live captions" : "Start live captions"}</button>
    <p role="status" className="flex items-center gap-2">{waiting && <Spinner />}{status}</p>
    <p aria-live="polite">{caption}</p>
  </section>;
}
