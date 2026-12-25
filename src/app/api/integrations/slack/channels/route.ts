
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getSlackClient } from "@/lib/slack";
import { decryptGoogleToken } from "@/lib/google-token-encryption";

export async function GET() {
  try {
    // 1. Check logged-in user
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 }
      );
    }

    // 2. Find connected Slack account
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

    // 3. Decrypt Slack bot access token
    const accessToken = decryptGoogleToken(account.accessToken);

    // 4. Create authenticated Slack client
    const slack = getSlackClient(accessToken);

    // 5. Fetch channels from Slack
    const channels = [];

    let cursor: string | undefined;

    do {
      const result = await slack.conversations.list({
        types: "public_channel,private_channel",
        exclude_archived: true,
        limit: 200,
        cursor,
      });

      for (const channel of result.channels ?? []) {
        channels.push({
          id: channel.id,
          name: channel.name,
          isPrivate: channel.is_private ?? false,
          isMember: channel.is_member ?? false,
          memberCount: channel.num_members ?? 0,
          topic: channel.topic?.value ?? "",
          purpose: channel.purpose?.value ?? "",
        });
      }

      cursor = result.response_metadata?.next_cursor || undefined;
    } while (cursor);

    // 6. Return channel information
    return NextResponse.json({
      success: true,
      workspace: account.teamName,
      totalChannels: channels.length,
      channels,
    });

  } catch (error) {
    console.error("Slack channels error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch Slack channels.",
      },
      { status: 500 }
    );
  }
}
