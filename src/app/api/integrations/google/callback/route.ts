
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { google } from "googleapis";

import { prisma } from "@/lib/prisma";
import { getGoogleOAuthClient } from "@/lib/google-oauth";
import {
  encryptGoogleToken,
} from "@/lib/google-token-encryption";

export async function GET(request: NextRequest) {
  try {
    // 1. Verify AgentHub user
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.redirect(
        new URL("/sign-in", request.url)
      );
    }

    // 2. Get Google authorization parameters
    const searchParams = request.nextUrl.searchParams;

    const code = searchParams.get("code");
    const returnedState = searchParams.get("state");
    const googleError = searchParams.get("error");

    if (googleError) {
      return NextResponse.redirect(
        new URL("/settings?gmail=denied", request.url)
      );
    }

    // 3. Validate OAuth state
    const savedState = request.cookies.get(
      "google_oauth_state"
    )?.value;

    if (!savedState || !returnedState) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid OAuth state.",
        },
        { status: 400 }
      );
    }

    const savedBuffer = Buffer.from(savedState);
    const returnedBuffer = Buffer.from(returnedState);

    if (
      savedBuffer.length !== returnedBuffer.length ||
      !timingSafeEqual(savedBuffer, returnedBuffer)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "OAuth state verification failed.",
        },
        { status: 403 }
      );
    }

    if (!code) {
      return NextResponse.json(
        {
          success: false,
          message: "Google authorization code missing.",
        },
        { status: 400 }
      );
    }

    // 4. Exchange authorization code for tokens
    const oauthClient = getGoogleOAuthClient();

    const { tokens } = await oauthClient.getToken(code);

    if (!tokens.access_token) {
      throw new Error("Google access token missing.");
    }

    // 5. Get connected Google account details
    oauthClient.setCredentials(tokens);

    const oauth2 = google.oauth2({
      version: "v2",
      auth: oauthClient,
    });

    const { data: profile } =
      await oauth2.userinfo.get();

    if (!profile.email) {
      throw new Error("Google email not available.");
    }

    // 6. Check existing Google account
    const existingAccount =
      await prisma.googleAccount.findUnique({
        where: { clerkUserId: userId },
      });

    // Google may not return refresh token every time.
    const refreshToken =
      tokens.refresh_token ||
      existingAccount?.refreshToken;

    if (!refreshToken) {
      throw new Error(
        "Google refresh token missing. Please reconnect with consent."
      );
    }

    // 7. Encrypt tokens before database storage
    const encryptedAccessToken =
      encryptGoogleToken(tokens.access_token);

    const encryptedRefreshToken =
      tokens.refresh_token
        ? encryptGoogleToken(tokens.refresh_token)
        : existingAccount!.refreshToken;

    // 8. Save Google account in Neon database
    await prisma.googleAccount.upsert({
      where: {
        clerkUserId: userId,
      },
      update: {
        email: profile.email,
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        tokenExpiry: tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : null,
        scope: tokens.scope || "",
      },
      create: {
        clerkUserId: userId,
        email: profile.email,
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        tokenExpiry: tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : null,
        scope: tokens.scope || "",
      },
    });

    // 9. Clear OAuth state cookie
    const response = NextResponse.redirect(
      new URL("/settings?gmail=connected", request.url)
    );

    response.cookies.delete("google_oauth_state");

    return response;
  } catch (error) {
    console.error("Google OAuth callback error:", error);

    return NextResponse.redirect(
      new URL("/settings?gmail=error", request.url)
    );
  }
}
