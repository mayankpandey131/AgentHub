
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { randomBytes } from "crypto";

import {
  getGoogleOAuthClient,
  GOOGLE_SCOPES,
} from "@/lib/google-oauth";

export async function GET() {
  try {
    // 1. Check AgentHub user authentication
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.redirect(
        new URL("/sign-in", process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000")
      );
    }

    // 2. Generate secure random OAuth state
    const state = randomBytes(32).toString("hex");

    // 3. Create Google OAuth client
    const oauthClient = getGoogleOAuthClient();

    // 4. Generate Google authorization URL
    const authorizationUrl = oauthClient.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: GOOGLE_SCOPES,
      state,
      include_granted_scopes: true,
    });

    // 5. Redirect user to Google
    const response = NextResponse.redirect(authorizationUrl);

    // Store state in secure HTTP-only cookie
    response.cookies.set("google_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });

    return response;
  } catch (error) {
    console.error("Google connect error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to connect Google account.",
      },
      { status: 500 }
    );
  }
}
