import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { AccountLink } from "@/app/components/landing-navigation";
import AppNavigation from "@/app/components/app-navigation";
import { PracticePageLoading } from "@/app/components/page-loading";

const { session } = vi.hoisted(() => ({ session: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/auth", () => ({ getPublicPageSession: session }));

it("shows an account link for a signed-in visitor and sign-in for a guest", async () => {
  session.mockResolvedValueOnce({ user: { name: "Riya" } });
  const signedIn = renderToStaticMarkup(await AccountLink());
  expect(signedIn).toContain('href="/account"');
  expect(signedIn).toContain(">Riya</a>");
  expect(signedIn).not.toContain("Sign in");

  session.mockResolvedValueOnce({ user: { name: "   " } });
  const unnamed = renderToStaticMarkup(await AccountLink());
  expect(unnamed).toContain('href="/account"');
  expect(unnamed).toContain(">Account</a>");

  session.mockResolvedValueOnce(null);
  expect(renderToStaticMarkup(await AccountLink())).toContain('href="/sign-in"');
});

it("links the Practice logo to the homepage both during and after loading", () => {
  const logoLink = /<a\b(?=[^>]*href="\/")[^>]*>[\s\S]*?Interview Me<\/a>/;
  expect(renderToStaticMarkup(createElement(AppNavigation, { current: "/interview" }))).toMatch(logoLink);
  expect(renderToStaticMarkup(createElement(PracticePageLoading))).toMatch(logoLink);
});
