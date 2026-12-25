import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getSlackClient } from "@/lib/slack";
import { decryptGoogleToken } from "@/lib/google-token-encryption";

type SlackSendBody = {
  channel?: unknown;
  message?: unknown;
};

function cleanChannelName(value: string): string {
  return value
    .trim()
    .replace(/^#/, "")
    .replace(/[.,!?;:]+$/g, "")
    .toLowerCase();
}

export async function POST(request: NextRequest) {
  try {
    // 1. Verify the signed-in AgentHub user.
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized. Please sign in." },
        { status: 401 }
      );
    }

    // 2. Validate the request body.
    let body: SlackSendBody;

    try {
      body = (await request.json()) as SlackSendBody;
    } catch {
      return NextResponse.json(
        { success: false, message: "Request body must be valid JSON." },
        { status: 400 }
      );
    }

    const channelInput =
      typeof body.channel === "string" ? body.channel.trim() : "";
    const message =
      typeof body.message === "string" ? body.message.trim() : "";

    if (!channelInput) {
      return NextResponse.json(
        { success: false, message: "Please provide a Slack channel name." },
        { status: 400 }
      );
    }

    if (!message) {
      return NextResponse.json(
        { success: false, message: "Message cannot be empty." },
        { status: 400 }
      );
    }

    if (message.length > 40000) {
      return NextResponse.json(
        { success: false, message: "Message is too long. Keep it under 40,000 characters." },
        { status: 400 }
      );
    }

    // 3. Load the connected Slack workspace for this user.
    const account = await prisma.slackAccount.findUnique({
      where: { clerkUserId: userId },
    });

    if (!account) {
      return NextResponse.json(
        {
          success: false,
          message: "Slack is not connected. Connect Slack from Settings first.",
        },
        { status: 404 }
      );
    }

    // 4. Create an authenticated Slack client.
    const accessToken = decryptGoogleToken(account.accessToken);
    const slack = getSlackClient(accessToken);

    // 5. Resolve the requested channel. The bot must be a member of it.
    const channelResult = await slack.conversations.list({
      types: "public_channel,private_channel",
      exclude_archived: true,
      limit: 200,
    });

    const requestedChannel = cleanChannelName(channelInput);
    const channel = (channelResult.channels ?? []).find((item) => {
      if (!item.id) return false;

      const matchesId = item.id === channelInput;
      const matchesName =
        item.name?.toLowerCase() === requestedChannel;

      return (matchesId || matchesName) && item.is_member === true;
    });

    if (!channel?.id) {
      return NextResponse.json(
        {
          success: false,
          message: `I could not find a channel named #${requestedChannel} that AgentHub AI has joined. Add the app to that channel and try again.`,
        },
        { status: 404 }
      );
    }

    // 6. Send only the exact message approved by the user in the UI.
    const result = await slack.chat.postMessage({
      channel: channel.id,
      text: message,
      unfurl_links: false,
      unfurl_media: false,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          success: false,
          message: "Slack did not accept the message.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Message sent successfully to #${channel.name}.`,
      channel: {
        id: channel.id,
        name: channel.name,
      },
      timestamp: result.ts ?? null,
    });
  } catch (error) {
    console.error("Slack send message error:", error);

    const errorMessage =
      error instanceof Error ? error.message : "Unknown Slack error.";

    return NextResponse.json(
      {
        success: false,
        message: `Unable to send Slack message. ${errorMessage}`,
      },
      { status: 500 }
    );
  }
}
