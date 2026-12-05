import { getAuth } from "@/lib/auth";
import { apiError } from "@/lib/api-error";

async function handle(request: Request) {
  let auth: Awaited<ReturnType<typeof getAuth>>;
  try {
    auth = await getAuth();
  } catch {
    console.warn("Sign-in initialization failed");
    const url = new URL(request.url);
    if (url.pathname === "/api/auth/callback/google") {
      console.log("url path");
      return Response.redirect(
        new URL("/sign-in?error=auth_unavailable", url),
        303,
      );
    }
    return apiError(
      "upstream_unavailable",
      "Sign-in is temporarily unavailable. Try again in a moment.",
    );
  }
  return auth.handler(request);
}

export { handle as GET, handle as POST };
