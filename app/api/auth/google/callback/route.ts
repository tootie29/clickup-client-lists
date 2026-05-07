import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  if (oauthError) {
    return NextResponse.redirect(
      new URL(`/login?error=google_${oauthError}`, req.url)
    );
  }

  const cookieState = req.cookies.get("oauth_state")?.value;
  if (!code || !state || !cookieState || state !== cookieState) {
    return redirectAndClearState(req, "google_state");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return redirectAndClearState(req, "google_not_configured");
  }

  const redirectUri = new URL("/api/auth/google/callback", req.url).toString();

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });

  if (!tokenRes.ok) {
    return redirectAndClearState(req, "google_token");
  }

  const tokens = await tokenRes.json();

  const userRes = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
      cache: "no-store",
    }
  );

  if (!userRes.ok) {
    return redirectAndClearState(req, "google_userinfo");
  }

  const profile = await userRes.json();
  const email = (profile.email as string | undefined)?.toLowerCase();
  const verified = profile.email_verified === true || profile.email_verified === "true";
  const name = profile.name as string | undefined;
  const picture = profile.picture as string | undefined;

  if (!email || !verified) {
    return redirectAndClearState(req, "google_email");
  }

  if (!isAllowed(email)) {
    return redirectAndClearState(req, "google_unauthorized");
  }

  const session = await getSession();
  session.authed = true;
  session.email = email;
  session.name = name;
  session.picture = picture;
  session.via = "google";
  await session.save();

  const res = NextResponse.redirect(new URL("/", req.url), 303);
  res.cookies.delete("oauth_state");
  return res;
}

function redirectAndClearState(req: NextRequest, errorCode: string) {
  const res = NextResponse.redirect(
    new URL(`/login?error=${errorCode}`, req.url),
    303
  );
  res.cookies.delete("oauth_state");
  return res;
}

function isAllowed(email: string): boolean {
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
  const allowedDomain = process.env.ALLOWED_EMAIL_DOMAIN?.toLowerCase();
  const allowedEmails = (process.env.ALLOWED_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (adminEmail && email === adminEmail) return true;
  if (allowedEmails.includes(email)) return true;
  if (allowedDomain && email.endsWith(`@${allowedDomain}`)) return true;

  // If no restriction is configured at all, deny — fail closed.
  return false;
}
