
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { encryptGoogleToken } from "@/lib/google-token-encryption";

export async function GET(request: NextRequest) {
  try {
    // 1. Get logged-in Clerk user
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.redirect(
        new URL("/sign-in", request.url)
      );
    }

    // 2. Read authorization code and state from Slack
    const searchParams = request.nextUrl.searchParams;

    const code = searchParams.get("code");
    const returnedState = searchParams.get("state");
    const slackError = searchParams.get("error");

    if (slackError) {
      return NextResponse.redirect(
        new URL("/settings?slack=denied", request.url)
      );
    }

    if (!code || !returnedState) {
      return NextResponse.redirect(
        new URL("/settings?slack=missing_parameters", request.url)
      );
    }

    // 3. Verify OAuth state cookie
    const storedState = request.cookies.get(
      "slack_oauth_state"
    )?.value;

    if (!storedState || storedState !== returnedState) {
      return NextResponse.redirect(
        new URL("/settings?slack=invalid_state", request.url)
      );
    }

    // 4. Read Slack credentials from environment
    const clientId = process.env.SLACK_CLIENT_ID;
    const clientSecret = process.env.SLACK_CLIENT_SECRET;
    const redirectUri = process.env.SLACK_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      throw new Error("Slack OAuth environment variables are missing.");
    }

    // 5. Exchange authorization code for Slack access token
    const tokenResponse = await fetch(
      "https://slack.com/api/oauth.v2.access",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
        }),
        cache: "no-store",
      }
    );

    const slackData = await tokenResponse.json();

    if (!tokenResponse.ok || !slackData.ok) {
      console.error("Slack OAuth error:", slackData.error);

      throw new Error(
        slackData.error || "Slack token exchange failed."
      );
    }

    // 6. Extract workspace and bot information
    const accessToken = slackData.access_token;
    const teamId = slackData.team?.id;
    const teamName = slackData.team?.name;
    const botUserId = slackData.bot_user_id;
    const scope = slackData.scope || "";

    if (!accessToken || !teamId || !teamName || !botUserId) {
      throw new Error("Slack returned incomplete workspace information.");
    }

    // 7. Encrypt the access token before saving it
    const encryptedAccessToken = encryptGoogleToken(accessToken);

    // 8. Save or update Slack account in database
    await prisma.slackAccount.upsert({
      where: {
        clerkUserId: userId,
      },
      update: {
        teamId,
        teamName,
        botUserId,
        accessToken: encryptedAccessToken,
        scope,
      },
      create: {
        clerkUserId: userId,
        teamId,
        teamName,
        botUserId,
        accessToken: encryptedAccessToken,
        scope,
      },
    });

    // 9. Redirect user back to AgentHub
    const response = NextResponse.redirect(
      new URL("/settings?slack=connected", request.url)
    );

    response.cookies.delete("slack_oauth_state");

    return response;

  } catch (error) {
    console.error("Slack callback error:", error);

    return NextResponse.redirect(
      new URL("/settings?slack=error", request.url)
    );
  }
}
