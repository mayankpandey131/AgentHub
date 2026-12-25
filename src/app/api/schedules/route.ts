
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { qstash } from "@/lib/qstash";

export const runtime = "nodejs";

const TIMEZONE = "Asia/Kolkata";

type ScheduleFrequency = "DAILY" | "WEEKLY";

type CreateScheduleBody = {
  agentId?: string;
  task?: string;
  frequency?: ScheduleFrequency;
  time?: string;
  dayOfWeek?: number;
};

function createCronExpression(
  time: string,
  frequency: ScheduleFrequency,
  dayOfWeek?: number
): string {
  const [hour, minute] = time.split(":").map(Number);

  if (frequency === "DAILY") {
    return `CRON_TZ=${TIMEZONE} ${minute} ${hour} * * *`;
  }

  return `CRON_TZ=${TIMEZONE} ${minute} ${hour} * * ${dayOfWeek}`;
}

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    const schedules = await prisma.agentSchedule.findMany({
      where: { clerkUserId: userId },
      include: {
        agent: {
          select: {
            id: true,
            name: true,
            provider: true,
            model: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      schedules,
    });
  } catch (error) {
    console.error("Fetch schedules error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch schedules." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let createdScheduleId: string | null = null;

  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    let body: CreateScheduleBody;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const {
      agentId,
      task,
      frequency,
      time,
      dayOfWeek,
    } = body;

    if (
      typeof agentId !== "string" ||
      !agentId.trim() ||
      typeof task !== "string" ||
      task.trim().length < 3 ||
      task.trim().length > 2000
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Provide a valid agent ID and task (3–2000 characters).",
        },
        { status: 400 }
      );
    }

    if (frequency !== "DAILY" && frequency !== "WEEKLY") {
      return NextResponse.json(
        {
          success: false,
          message: "Frequency must be DAILY or WEEKLY.",
        },
        { status: 400 }
      );
    }

    if (
      typeof time !== "string" ||
      !/^([01]\d|2[0-3]):([0-5]\d)$/.test(time)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Time must be in HH:mm format.",
        },
        { status: 400 }
      );
    }

    if (
      frequency === "WEEKLY" &&
      (!Number.isInteger(dayOfWeek) ||
        dayOfWeek! < 0 ||
        dayOfWeek! > 6)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "For weekly schedules, provide dayOfWeek from 0 to 6.",
        },
        { status: 400 }
      );
    }

    const agent = await prisma.agent.findFirst({
      where: {
        id: agentId,
        clerkUserId: userId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!agent) {
      return NextResponse.json(
        { success: false, message: "Agent not found." },
        { status: 404 }
      );
    }

    if (agent.status !== "ACTIVE") {
      return NextResponse.json(
        {
          success: false,
          message: "Activate this agent before scheduling it.",
        },
        { status: 400 }
      );
    }

    const appUrl = process.env.APP_URL?.replace(/\/+$/, "");

    if (!appUrl) {
      return NextResponse.json(
        {
          success: false,
          message: "APP_URL is missing from environment variables.",
        },
        { status: 503 }
      );
    }

    const parsedAppUrl = new URL(appUrl);

    if (
      parsedAppUrl.protocol !== "https:" ||
      parsedAppUrl.hostname === "localhost"
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "APP_URL must be a publicly accessible HTTPS URL. Use a public HTTPS tunnel for local testing.",
        },
        { status: 400 }
      );
    }

    const cronExpression = createCronExpression(
      time,
      frequency,
      dayOfWeek
    );

    // First save the schedule in our database.
    const schedule = await prisma.agentSchedule.create({
      data: {
        clerkUserId: userId,
        agentId: agent.id,
        task: task.trim(),
        frequency,
        cronExpression,
        timezone: TIMEZONE,
      },
    });

    createdScheduleId = schedule.id;

    // Then register the recurring job with QStash.
    const qstashResult = await qstash.schedules.create({
      destination: `${appUrl}/api/schedules/execute`,
      scheduleId: schedule.id,
      cron: cronExpression,
      body: JSON.stringify({
        scheduleId: schedule.id,
      }),
      retries: 3,
      label: "agenthub-scheduled-agent",
    });

    const updatedSchedule = await prisma.agentSchedule.update({
      where: { id: schedule.id },
      data: {
        qstashScheduleId: qstashResult.scheduleId,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Agent schedule created successfully.",
        schedule: updatedSchedule,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create schedule error:", error);

    // Roll back the database record if QStash registration failed.
    if (createdScheduleId) {
      try {
        await prisma.agentSchedule.delete({
          where: { id: createdScheduleId },
        });
      } catch (rollbackError) {
        console.error("Schedule rollback error:", rollbackError);
      }
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create schedule. Please try again.",
      },
      { status: 500 }
    );
  }
}
