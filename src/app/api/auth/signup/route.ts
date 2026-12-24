import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAnonAuthClient, setSessionCookies } from "@/lib/auth";

export const dynamic = "force-dynamic";

const SignupSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SignupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const supabase = getAnonAuthClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (data.session && data.user) {
      const res = NextResponse.json(
        { user: { id: data.user.id, email: data.user.email || "" } },
        { status: 201 }
      );
      setSessionCookies(res, data.session);
      return res;
    }

    return NextResponse.json(
      {
        needsConfirmation: true,
        message:
          "Account created. Check your email to confirm your address, then sign in.",
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sign up failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
