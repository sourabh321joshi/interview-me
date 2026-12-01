import { createHmac, timingSafeEqual } from "node:crypto";

export function voiceProof(userId: string, interviewId: string, seq: number, text: string) {
  const secret = process.env.BETTER_AUTH_SECRET;
  return secret && createHmac("sha256", secret).update(JSON.stringify(["streamed-question", userId, interviewId, seq, text])).digest("hex");
}

export function matchesVoiceProof(proof: string | undefined, userId: string, interviewId: string, seq: number, text: string) {
  const expected = voiceProof(userId, interviewId, seq, text);
  return !!(proof && expected && /^[a-f0-9]{64}$/.test(proof) &&
    timingSafeEqual(Buffer.from(proof, "hex"), Buffer.from(expected, "hex")));
}

export function questionSegments(text: string, finished: boolean) {
  const sentences = [...new Intl.Segmenter("en", { granularity: "sentence" }).segment(text)];
  const ready = finished ? sentences : sentences.slice(0, -1);
  const clips: string[] = [];
  let clip = "";
  for (const { segment } of ready) {
    const sentence = segment.trim();
    if (!sentence) continue;
    if (clip && clip.length + sentence.length + 1 <= 500) {
      clip += " " + sentence;
      continue;
    }
    if (clip) clips.push(clip);
    clip = sentence;
    while (clip.length > 500) {
      const next = clip.slice(0, 500);
      const boundary = next.search(/\s+\S*$/);
      const limit = /[\uD800-\uDBFF]$/.test(next) ? 499 : 500;
      const end = boundary >= 250 ? boundary : limit;
      clips.push(clip.slice(0, end).trim());
      clip = clip.slice(end).trimStart();
    }
  }
  if (clip) clips.push(clip);
  return { clips, tail: finished ? "" : sentences.at(-1)?.segment ?? "" };
}
