import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const password = String(form.get("password") || "");

  if (password !== process.env.APP_PASSWORD) {
    return NextResponse.redirect(new URL("/login?error=1", req.url), 303);
  }

  const session = await getSession();
  session.authed = true;
  await session.save();

  return NextResponse.redirect(new URL("/", req.url), 303);
}
