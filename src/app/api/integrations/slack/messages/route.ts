
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getSlackClient } from "@/lib/slack";
import { decryptGoogleToken } from "@/lib/google-token-encryption";

export async function GET(request: NextRequest) {
  try {
    // 1. Check logged-in user
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized.",
        },
        { status: 401 }
      );
    }

    // 2. Get channel ID from URL
    const { searchParams } = new URL(request.url);

    const channelId = searchParams.get("channelId");

    if (!channelId) {
      return NextResponse.json(
        {
          success: false,
          message: "Channel ID is required.",
        },
        { status: 400 }
      );
    }

    // 3. Get message limit
    const requestedLimit = Number(
      searchParams.get("limit") || 50
    );

    const limit = Number.isFinite(requestedLimit)
      ? Math.min(Math.max(Math.floor(requestedLimit), 1), 100)
      : 50;

    // 4. Find connected Slack account
    const account = await prisma.slackAccount.findUnique({
      where: {
        clerkUserId: userId,
      },
    });

    if (!account) {
      return NextResponse.json(
        {
          success: false,
          message: "Please connect your Slack workspace first.",
        },
        { status: 404 }
      );
    }

    // 5. Decrypt Slack access token
    const accessToken = decryptGoogleToken(
      account.accessToken
    );

    // 6. Create Slack client
    const slack = getSlackClient(accessToken);

    // 7. Verify channel access
    const channelInfo = await slack.conversations.info({
      channel: channelId,
    });

    const channel = channelInfo.channel;

    if (!channel) {
      return NextResponse.json(
        {
          success: false,
          message: "Channel not found.",
        },
        { status: 404 }
      );
    }

    if (!channel.is_member) {
      return NextResponse.json(
        {
          success: false,
          message:
            "AgentHub AI is not a member of this channel. Add the app to the channel first.",
        },
        { status: 403 }
      );
    }

    // 8. Fetch channel messages
    const result = await slack.conversations.history({
      channel: channelId,
      limit,
    });

    // 9. Format messages
    const messages = (result.messages ?? []).map(
      (message) => ({
        user: message.user ?? "Unknown",
        text: message.text ?? "",
        timestamp: message.ts ?? "",
        threadTimestamp: message.thread_ts ?? null,
        replyCount: message.reply_count ?? 0,
        isThreadReply:
          Boolean(message.thread_ts) &&
          message.thread_ts !== message.ts,
      })
    );

    // 10. Return response
    return NextResponse.json({
      success: true,
      workspace: account.teamName,
      channel: {
        id: channel.id,
        name: channel.name,
        isPrivate: channel.is_private ?? false,
      },
      totalMessages: messages.length,
      messages,
      hasMore: result.has_more ?? false,
      nextCursor:
        result.response_metadata?.next_cursor ?? null,
    });

  } catch (error) {
    console.error("Slack messages error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch Slack channel messages.",
      },
      { status: 500 }
    );
  }
}
