import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { encryptGoogleToken } from "@/lib/google-token-encryption";

interface SlackUserOAuthResponse {
  ok: boolean;
  error?: string;
  access_token?: string;
  scope?: string;
  user_id?: string;
  team?: {
    id?: string;
    name?: string;
  };
}

export async function GET(request: NextRequest) {
  const settingsUrl = new URL("/settings", request.url);

  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.redirect(new URL("/sign-in", request.url));
    }

    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get("code");
    const returnedState = searchParams.get("state");
    const oauthError = searchParams.get("error");

    const savedState = request.cookies.get(
      "slack_user_oauth_state"
    )?.value;

    if (oauthError) {
      settingsUrl.searchParams.set("slack_user", "denied");
      return clearStateCookie(NextResponse.redirect(settingsUrl));
    }

    if (
      !code ||
      !returnedState ||
      !savedState ||
      returnedState !== savedState
    ) {
      settingsUrl.searchParams.set("slack_user", "invalid_state");
      return clearStateCookie(NextResponse.redirect(settingsUrl));
    }

    const clientId = process.env.SLACK_CLIENT_ID;
    const clientSecret = process.env.SLACK_CLIENT_SECRET;
    const redirectUri = process.env.SLACK_USER_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      throw new Error("Slack User OAuth configuration is incomplete.");
    }

    // Exchange the temporary authorization code for a user token.
    const formData = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    });

    const slackResponse = await fetch(
      "https://slack.com/api/oauth.v2.user.access",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
        cache: "no-store",
      }
    );

    const slackData =
      (await slackResponse.json()) as SlackUserOAuthResponse;

    if (
      !slackResponse.ok ||
      !slackData.ok ||
      !slackData.access_token ||
      !slackData.user_id ||
      !slackData.team?.id
    ) {
      console.error("Slack User OAuth exchange failed:", slackData.error);

      settingsUrl.searchParams.set("slack_user", "token_error");
      return clearStateCookie(NextResponse.redirect(settingsUrl));
    }

    // Make sure the user connects the same workspace as the bot integration.
    const existingAccount = await prisma.slackAccount.findUnique({
      where: { clerkUserId: userId },
    });

    if (!existingAccount) {
      settingsUrl.searchParams.set("slack_user", "bot_not_connected");
      return clearStateCookie(NextResponse.redirect(settingsUrl));
    }

    if (existingAccount.teamId !== slackData.team.id) {
      settingsUrl.searchParams.set("slack_user", "workspace_mismatch");
      return clearStateCookie(NextResponse.redirect(settingsUrl));
    }

    // Encrypt the user token before saving it in the database.
    const encryptedUserToken = encryptGoogleToken(
      slackData.access_token
    );

    await prisma.slackAccount.update({
      where: { clerkUserId: userId },
      data: {
        userAccessToken: encryptedUserToken,
        userScope: slackData.scope ?? "",
        slackUserId: slackData.user_id,
      },
    });

    settingsUrl.searchParams.set("slack_user", "connected");

    return clearStateCookie(NextResponse.redirect(settingsUrl));
  } catch (error) {
    console.error("Slack User Callback Error:", error);

    settingsUrl.searchParams.set("slack_user", "error");

    return clearStateCookie(NextResponse.redirect(settingsUrl));
  }
}

function clearStateCookie(response: NextResponse) {
  response.cookies.set("slack_user_oauth_state", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return response;
}