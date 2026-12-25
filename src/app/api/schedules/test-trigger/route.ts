
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { qstash } from "@/lib/qstash";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    const { scheduleId } = await request.json();

    if (!scheduleId || typeof scheduleId !== "string") {
      return NextResponse.json(
        { success: false, message: "Valid schedule ID is required." },
        { status: 400 }
      );
    }

    const schedule = await prisma.agentSchedule.findFirst({
      where: {
        id: scheduleId,
        clerkUserId: userId,
      },
    });

    if (!schedule) {
      return NextResponse.json(
        { success: false, message: "Schedule not found." },
        { status: 404 }
      );
    }

    if (!schedule.isActive) {
      return NextResponse.json(
        { success: false, message: "Schedule is paused." },
        { status: 400 }
      );
    }

    const appUrl = process.env.APP_URL?.replace(/\/+$/, "");

    if (!appUrl) {
      return NextResponse.json(
        { success: false, message: "APP_URL is missing." },
        { status: 500 }
      );
    }

    const result = await qstash.publishJSON({
      url: `${appUrl}/api/schedules/execute`,
      body: {
        scheduleId: schedule.id,
      },
      retries: 3,
    });

    return NextResponse.json({
      success: true,
      message: "Test execution queued successfully.",
      messageId: result.messageId,
    });
  } catch (error) {
    console.error("Test trigger error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to trigger scheduled execution.",
      },
      { status: 500 }
    );
  }
}
