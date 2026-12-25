
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";

const SLACK_BOT_SCOPES = [
  "channels:read",
  "channels:history",
  "groups:read",
  "groups:history",
  "users:read",
  "chat:write",
];

const SLACK_USER_SCOPES = [
  "search:read.public",
  "search:read.private",
];

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.redirect(
        new URL("/sign-in", request.url)
      );
    }

    const clientId = process.env.SLACK_CLIENT_ID;
    const redirectUri = process.env.SLACK_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      throw new Error("Slack OAuth configuration is incomplete.");
    }

    const state = randomBytes(32).toString("hex");

    const slackUrl = new URL(
      "https://slack.com/oauth/v2/authorize"
    );

    slackUrl.searchParams.set("client_id", clientId);
    slackUrl.searchParams.set(
      "scope",
      SLACK_BOT_SCOPES.join(",")
    );
    slackUrl.searchParams.set(
      "user_scope",
      SLACK_USER_SCOPES.join(",")
    );
    slackUrl.searchParams.set("redirect_uri", redirectUri);
    slackUrl.searchParams.set("state", state);

    const response = NextResponse.redirect(slackUrl);

    response.cookies.set("slack_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });

    return response;
  } catch (error) {
    console.error("Slack connect error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to start Slack connection.",
      },
      { status: 500 }
    );
  }
}
