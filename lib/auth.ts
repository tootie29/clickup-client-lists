import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { redirect } from "next/navigation";
import { sessionOptions, type SessionData } from "./session";

export async function getSession() {
  return getIronSession<SessionData>(cookies(), sessionOptions);
}

export async function requireAuth() {
  const session = await getSession();
  if (!session.authed) redirect("/login");
  return session;
}

export async function isAuthed() {
  const session = await getSession();
  return !!session.authed;
}
