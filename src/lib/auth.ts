import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const ACCESS_TOKEN_COOKIE = "lb_access_token";
export const REFRESH_TOKEN_COOKIE = "lb_refresh_token";

export interface AuthUser {
  id: string;
  email: string;
}

function getAnonAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or Supabase key in .env.local."
    );
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function setSessionCookies(
  res: NextResponse,
  session: { access_token: string; refresh_token: string; expires_in?: number }
) {
  const isProd = process.env.NODE_ENV === "production";
  res.cookies.set(ACCESS_TOKEN_COOKIE, session.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: session.expires_in ?? 3600,
  });
  res.cookies.set(REFRESH_TOKEN_COOKIE, session.refresh_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.set(ACCESS_TOKEN_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set(REFRESH_TOKEN_COOKIE, "", { path: "/", maxAge: 0 });
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) return null;

  try {
    const supabase = getAnonAuthClient();
    const { data, error } = await supabase.auth.getUser(accessToken);
    if (error || !data?.user) return null;
    return {
      id: data.user.id,
      email: data.user.email || "",
    };
  } catch {
    return null;
  }
}

export async function requireApiUser(): Promise<
  { user: AuthUser; error: null } | { user: null; error: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json(
        { error: "Authentication required. Please sign in at /login." },
        { status: 401 }
      ),
    };
  }
  return { user, error: null };
}

export { getAnonAuthClient };
