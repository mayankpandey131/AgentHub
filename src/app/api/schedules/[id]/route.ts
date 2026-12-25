
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { qstash } from "@/lib/qstash";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type ScheduleAction = "PAUSE" | "RESUME" | "UPDATE_URL";

// PAUSE / RESUME / UPDATE URL
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    const { id } = await params;

    let body: { action?: ScheduleAction };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON body." },
        { status: 400 }
      );
    }

    if (
      body.action !== "PAUSE" &&
      body.action !== "RESUME" &&
      body.action !== "UPDATE_URL"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid action.",
        },
        { status: 400 }
      );
    }

    const schedule = await prisma.agentSchedule.findFirst({
      where: {
        id,
        clerkUserId: userId,
      },
    });

    if (!schedule) {
      return NextResponse.json(
        { success: false, message: "Schedule not found." },
        { status: 404 }
      );
    }

    if (!schedule.qstashScheduleId) {
      return NextResponse.json(
        {
          success: false,
          message: "QStash schedule ID is missing.",
        },
        { status: 400 }
      );
    }

    // UPDATE EXISTING QSTASH DESTINATION
    if (body.action === "UPDATE_URL") {
      const appUrl = process.env.APP_URL?.replace(/\/+$/, "");

      if (!appUrl) {
        return NextResponse.json(
          {
            success: false,
            message: "APP_URL is missing.",
          },
          { status: 503 }
        );
      }

      const parsedUrl = new URL(appUrl);

      if (
        parsedUrl.protocol !== "https:" ||
        parsedUrl.hostname === "localhost"
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "APP_URL must be a public HTTPS URL.",
          },
          { status: 400 }
        );
      }

      // Reuse the SAME schedule ID to overwrite the old QStash schedule.
      await qstash.schedules.create({
        destination: `${appUrl}/api/schedules/execute`,
        scheduleId: schedule.qstashScheduleId,
        cron: schedule.cronExpression,
        body: JSON.stringify({
          scheduleId: schedule.id,
        }),
        retries: 3,
        label: "agenthub-scheduled-agent",
      });

      // Preserve paused state if this schedule was already paused.
      if (!schedule.isActive) {
        await qstash.schedules.pause({
          schedule: schedule.qstashScheduleId,
        });
      }

      return NextResponse.json({
        success: true,
        message: "Existing QStash schedule URL updated successfully.",
        destination: `${appUrl}/api/schedules/execute`,
        scheduleId: schedule.qstashScheduleId,
      });
    }

    // PAUSE SCHEDULE
    if (body.action === "PAUSE") {
      if (!schedule.isActive) {
        return NextResponse.json({
          success: true,
          message: "Schedule is already paused.",
          schedule,
        });
      }

      await qstash.schedules.pause({
        schedule: schedule.qstashScheduleId,
      });

      const updatedSchedule = await prisma.agentSchedule.update({
        where: { id },
        data: {
          isActive: false,
        },
      });

      return NextResponse.json({
        success: true,
        message: "Schedule paused successfully.",
        schedule: updatedSchedule,
      });
    }

    // CHECK AGENT BEFORE RESUMING
    const agent = await prisma.agent.findFirst({
      where: {
        id: schedule.agentId,
        clerkUserId: userId,
      },
      select: {
        status: true,
      },
    });

    if (!agent || agent.status !== "ACTIVE") {
      return NextResponse.json(
        {
          success: false,
          message: "Activate the agent before resuming its schedule.",
        },
        { status: 400 }
      );
    }

    // RESUME SCHEDULE
    if (schedule.isActive) {
      return NextResponse.json({
        success: true,
        message: "Schedule is already active.",
        schedule,
      });
    }

    await qstash.schedules.resume({
      schedule: schedule.qstashScheduleId,
    });

    const updatedSchedule = await prisma.agentSchedule.update({
      where: { id },
      data: {
        isActive: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Schedule resumed successfully.",
      schedule: updatedSchedule,
    });
  } catch (error) {
    console.error("Update schedule error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update schedule.",
      },
      { status: 500 }
    );
  }
}

// DELETE SCHEDULE
export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    const { id } = await params;

    const schedule = await prisma.agentSchedule.findFirst({
      where: {
        id,
        clerkUserId: userId,
      },
    });

    if (!schedule) {
      return NextResponse.json(
        { success: false, message: "Schedule not found." },
        { status: 404 }
      );
    }

    if (schedule.qstashScheduleId) {
      await qstash.schedules.delete(schedule.qstashScheduleId);
    }

    await prisma.agentSchedule.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Schedule deleted successfully.",
    });
  } catch (error) {
    console.error("Delete schedule error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to delete schedule.",
      },
      { status: 500 }
    );
  }
}
