import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import InterviewSetup from "@/app/interview/interview-setup";

it("defaults to reading interview questions aloud and describes the voice setting", () => {
  const markup = renderToStaticMarkup(createElement(InterviewSetup, {
    quota: { free_interviews_remaining: 1, paid_credits: 0 },
    busy: "",
    error: "",
    onStart: vi.fn(),
    onReview: vi.fn(),
  }));
  const readAloud = markup.match(/<input\b[^>]*name="luna"[^>]*>/)?.[0];
  expect(readAloud).toContain('type="checkbox"');
  expect(readAloud).toContain('checked=""');
  expect(readAloud).toContain('aria-describedby="read-aloud-description"');
  expect(markup).toContain("Play interview questions aloud");
  expect(markup).toContain("Luna is your interviewer’s AI voice.");
});
