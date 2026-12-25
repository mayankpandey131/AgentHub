import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";

const SLACK_USER_SCOPES = [
  "search:read.public",
  "search:read.private",
  "search:read.im",
  "search:read.mpim",
  "search:read.files",
  "search:read.users",
];

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.redirect(new URL("/sign-in", request.url));
    }

    const clientId = process.env.SLACK_CLIENT_ID;
    const redirectUri = process.env.SLACK_USER_REDIRECT_URI;

    if (!clientId || !redirectUri) {
      throw new Error("Slack User OAuth configuration is incomplete.");
    }

    // Generate a secure state value to prevent CSRF attacks.
    const state = randomBytes(32).toString("hex");

    const slackUrl = new URL(
      "https://slack.com/oauth/v2_user/authorize"
    );

    slackUrl.searchParams.set("client_id", clientId);
    slackUrl.searchParams.set("scope", SLACK_USER_SCOPES.join(","));
    slackUrl.searchParams.set("redirect_uri", redirectUri);
    slackUrl.searchParams.set("state", state);

    const response = NextResponse.redirect(slackUrl);

    response.cookies.set("slack_user_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });

    return response;
  } catch (error) {
    console.error("Slack User Connect Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to start Slack user authorization.",
      },
      { status: 500 }
    );
  }
}