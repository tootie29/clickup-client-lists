import type { SessionOptions } from "iron-session";

export interface SessionData {
  authed?: boolean;
  email?: string;
  name?: string;
  picture?: string;
  via?: "password" | "google";
}

export const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET as string,
  cookieName: "clients_app_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
  },
};
