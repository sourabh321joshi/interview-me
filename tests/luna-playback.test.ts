import { afterEach, expect, it, vi } from "vitest";
import LunaQuestion from "@/app/interview/luna-question";
import { createQuestionPlayback } from "@/app/interview/play-question-clip";

const hooks = vi.hoisted(() => ({ cleanup: undefined as (() => void) | undefined }));
vi.mock("react", () => ({
  useState: (initial: unknown) => [typeof initial === "function" ? initial() : initial, vi.fn()],
  useEffect: (effect: () => () => void) => { hooks.cleanup = effect(); },
}));
afterEach(() => {
  hooks.cleanup?.();
  hooks.cleanup = undefined;
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function mockAudio() {
  const audio = { play: vi.fn(async () => {}), pause: vi.fn(), onended: null as (() => void) | null, onerror: null };
  vi.stubGlobal("Audio", class { constructor() { return audio; } });
  return audio;
}

it("downloads the next streamed sentence during playback and plays clips in order", async () => {
  vi.useFakeTimers();
  const audio = mockAudio();
  const request = vi.fn<(url: string, init: RequestInit) => Promise<Response>>().mockImplementation(async () => new Response("sample"));
  vi.stubGlobal("fetch", request);
  const player = createQuestionPlayback("fixture", new AbortController().signal);
  player.enqueue({ seq: 1, text: "Describe your project.", proof: "first" });
  player.enqueue({ seq: 1, text: "What did you learn?", proof: "second" });
  await vi.advanceTimersByTimeAsync(1);
  expect(request.mock.calls.map(([, init]) => JSON.parse(String(init.body)))).toEqual([
    { interview_id: "fixture", seq: 1, text: "Describe your project.", proof: "first" },
    { interview_id: "fixture", seq: 1, text: "What did you learn?", proof: "second" },
  ]);
  expect(audio.play).toHaveBeenCalledOnce();
  audio.onended!();
  await vi.advanceTimersByTimeAsync(1);
  expect(audio.play).toHaveBeenCalledTimes(2);
  audio.onended!();
  await player.finished();
});

it("plays a saved short question as one clip and releases dictation after it ends", async () => {
  vi.useFakeTimers();
  const audio = mockAudio();
  const request = vi.fn<(url: string, init: RequestInit) => Promise<Response>>().mockImplementation(async () => new Response("sample"));
  vi.stubGlobal("fetch", request);
  const speaking = vi.fn();
  const question = "Describe your project. What did you learn?";
  LunaQuestion({ id: "fixture", seq: 1, text: question, onSpeaking: speaking });
  await vi.advanceTimersByTimeAsync(1);
  expect(request.mock.calls.map(([, init]) => JSON.parse(String(init.body)).text)).toEqual([question]);
  expect(speaking.mock.calls).toEqual([[true]]);
  audio.onended!();
  await vi.advanceTimersByTimeAsync(1);
  expect(speaking.mock.calls).toEqual([[true], [false]]);
});

it("stops playback and skips buffered clips when the user cancels", async () => {
  vi.useFakeTimers();
  const audio = mockAudio();
  vi.stubGlobal("fetch", vi.fn(async () => new Response("sample")));
  const controller = new AbortController();
  const player = createQuestionPlayback("fixture", controller.signal);
  player.enqueue({ seq: 1, text: "Describe your project." });
  player.enqueue({ seq: 1, text: "What did you learn?" });
  const canceled = expect(player.finished()).rejects.toMatchObject({ name: "AbortError" });
  await vi.advanceTimersByTimeAsync(1);
  expect(audio.play).toHaveBeenCalledOnce();
  controller.abort();
  await canceled;
  expect(audio.play).toHaveBeenCalledOnce();
  expect(audio.pause).toHaveBeenCalledOnce();
  expect(audio.onended).toBeNull();
});

it("keeps the current sentence playing and skips later requests if the next clip fails", async () => {
  vi.useFakeTimers();
  const audio = mockAudio();
  const request = vi.fn(async () => new Response("sample")).mockImplementationOnce(async () => new Response("sample"))
    .mockImplementationOnce(async () => new Response(null, { status: 503 }));
  vi.stubGlobal("fetch", request);
  const player = createQuestionPlayback("fixture", new AbortController().signal);
  player.enqueue({ seq: 1, text: "Describe your project." });
  player.enqueue({ seq: 1, text: "What did you learn?" });
  player.enqueue({ seq: 1, text: "What would you change?" });
  const failed = expect(player.finished()).rejects.toThrow("Question audio unavailable");
  await vi.advanceTimersByTimeAsync(1);
  expect(request).toHaveBeenCalledTimes(2);
  expect(audio.play).toHaveBeenCalledOnce();
  expect(audio.pause).not.toHaveBeenCalled();
  audio.onended!();
  await failed;
  expect(audio.play).toHaveBeenCalledOnce();
});
