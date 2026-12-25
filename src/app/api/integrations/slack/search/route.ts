
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptGoogleToken } from "@/lib/google-token-encryption";

const ALLOWED_CHANNEL_TYPES = [
  "public_channel",
  "private_channel",
  "im",
  "mpim",
] as const;

interface SlackSearchResponse {
  ok: boolean;
  error?: string;
  results?: {
    messages?: Array<{
      author_user_id?: string;
      channel_id?: string;
      message_ts?: string;
      content?: string;
      permalink?: string;
      is_author_bot?: boolean;
      context_messages?: unknown;
    }>;
    files?: unknown[];
    channels?: unknown[];
    users?: unknown[];
  };
  response_metadata?: {
    next_cursor?: string;
  };
  warning?: string;
}

export async function POST(request: NextRequest) {
  try {
    // 1. Verify logged-in AgentHub user.
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 }
      );
    }

    // 2. Validate search query.
    const body = await request.json();

    const query =
      typeof body.query === "string" ? body.query.trim() : "";

    if (!query || query.length > 500) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a search query between 1 and 500 characters.",
        },
        { status: 400 }
      );
    }

    // 3. Validate optional channel types.
    const requestedTypes = Array.isArray(body.channelTypes)
      ? body.channelTypes
      : ["public_channel", "private_channel", "im", "mpim"];

    const channelTypes = requestedTypes.filter(
      (type: string) =>
        ALLOWED_CHANNEL_TYPES.includes(
          type as (typeof ALLOWED_CHANNEL_TYPES)[number]
        )
    );

    if (channelTypes.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "No valid channel types selected.",
        },
        { status: 400 }
      );
    }

    // 4. Fetch connected Slack user account.
    const slackAccount = await prisma.slackAccount.findUnique({
      where: { clerkUserId: userId },
      select: {
        userAccessToken: true,
        userScope: true,
        teamId: true,
      },
    });

    if (!slackAccount?.userAccessToken) {
      return NextResponse.json(
        {
          success: false,
          message: "Connect your Slack user account first.",
        },
        { status: 400 }
      );
    }

    // 5. Decrypt Slack user access token.
    const accessToken = decryptGoogleToken(
      slackAccount.userAccessToken
    );

    // 6. Call Slack Real-time Search API.
    const slackResponse = await fetch(
      "https://slack.com/api/assistant.search.context",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({
          query,
          channel_types: channelTypes,
          content_types: ["messages"],
          include_context_messages: true,
          include_bots: false,
          limit: 20,
        }),
        cache: "no-store",
      }
    );

    const slackData =
      (await slackResponse.json()) as SlackSearchResponse;

    if (!slackResponse.ok || !slackData.ok) {
      const error = slackData.error ?? "Slack search failed.";

      console.error("Slack Search API Error:", error);

      const status =
        error === "token_revoked" || error === "token_expired"
          ? 401
          : error === "missing_scope"
            ? 403
            : 502;

      return NextResponse.json(
        {
          success: false,
          message:
            error === "missing_scope"
              ? "Slack search permissions are missing. Reconnect Slack and authorize the required scopes."
              : error === "token_revoked" ||
                  error === "token_expired"
                ? "Your Slack authorization has expired. Please reconnect Slack."
                : "Unable to search Slack right now.",
          error,
        },
        { status }
      );
    }

    // 7. Map Slack results into frontend-friendly format.
    // Search results are not stored in the database.
    const messages = (slackData.results?.messages ?? []).map(
      (message) => ({
        authorUserId: message.author_user_id ?? null,
        channelId: message.channel_id ?? null,
        timestamp: message.message_ts ?? null,
        content: message.content ?? "",
        permalink: message.permalink ?? null,
        isBot: message.is_author_bot ?? false,
        contextMessages: message.context_messages ?? null,
      })
    );

    // 8. Return search results.
    return NextResponse.json({
      success: true,
      total: messages.length,
      messages,
      nextCursor:
        slackData.response_metadata?.next_cursor ?? null,
      warning: slackData.warning ?? null,
    });
  } catch (error) {
    console.error("Slack Search Route Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "An unexpected error occurred while searching Slack.",
      },
      { status: 500 }
    );
  }
}
