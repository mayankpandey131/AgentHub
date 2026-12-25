
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { qstashReceiver } from "@/lib/qstash";
import groq from "@/lib/groq";

export const runtime = "nodejs";
export const maxDuration = 60;

type ExecuteBody = {
  scheduleId?: string;
};

function getProviderError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);

  console.error("Scheduled AI execution detailed error:", message);

  if (/429|rate limit/i.test(message)) {
    return "AI provider rate limit exceeded.";
  }

  if (/401|authentication|invalid api key/i.test(message)) {
    return "AI provider authentication failed.";
  }

  return message || "Scheduled AI execution failed.";
}

export async function POST(request: NextRequest) {
  let scheduleId: string | undefined;

  try {
    // 1. Verify QStash signature.
    const signature = request.headers.get("upstash-signature");

    if (!signature) {
      return NextResponse.json(
        { success: false, message: "Missing QStash signature." },
        { status: 401 }
      );
    }

    const rawBody = await request.text();

    // Use the same public URL that was used when creating
    // the QStash schedule. This avoids localhost URL mismatch.
    const appUrl = process.env.APP_URL?.replace(/\/+$/, "");

    if (!appUrl) {
      throw new Error("APP_URL is missing from environment variables.");
    }

    const verificationUrl = `${appUrl}/api/schedules/execute`;

    const isValid = await qstashReceiver.verify({
      signature,
      body: rawBody,
      url: verificationUrl,
    });

    if (!isValid) {
      return NextResponse.json(
        { success: false, message: "Invalid QStash signature." },
        { status: 401 }
      );
    }

    // 2. Parse verified request body.
    let body: ExecuteBody;

    try {
      body = JSON.parse(rawBody) as ExecuteBody;
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 }
      );
    }

    scheduleId = body.scheduleId;

    if (!scheduleId || typeof scheduleId !== "string") {
      return NextResponse.json(
        { success: false, message: "Schedule ID is required." },
        { status: 400 }
      );
    }

    // 3. Fetch schedule and associated agent.
    const schedule = await prisma.agentSchedule.findUnique({
      where: { id: scheduleId },
      include: {
        agent: true,
      },
    });

    if (!schedule) {
      return NextResponse.json(
        { success: false, message: "Schedule not found." },
        { status: 404 }
      );
    }

    if (!schedule.isActive) {
      return NextResponse.json({
        success: true,
        message: "Schedule is inactive. Execution skipped.",
      });
    }

    const agent = schedule.agent;

    if (agent.status !== "ACTIVE") {
      await prisma.agentSchedule.update({
        where: { id: schedule.id },
        data: {
          lastStatus: "SKIPPED",
          lastError: "Agent is inactive.",
        },
      });

      return NextResponse.json({
        success: true,
        message: "Agent is inactive. Execution skipped.",
      });
    }

    // 4. Validate AI provider configuration.
    if (
      agent.provider === "GROQ" &&
      !process.env.GROQ_API_KEY
    ) {
      throw new Error("Groq API key is missing.");
    }

    if (
      agent.provider === "OPENROUTER" &&
      !process.env.OPENROUTER_API_KEY
    ) {
      throw new Error("OpenRouter API key is missing.");
    }

    if (
      agent.provider !== "GROQ" &&
      agent.provider !== "OPENROUTER"
    ) {
      throw new Error("Unsupported AI provider.");
    }

    // 5. Prepare prompts.
    const systemPrompt = `
${agent.systemPrompt.slice(0, 6000)}

You are an AI agent named ${agent.name}.
You are executing a scheduled task automatically.

Important rules:
- Complete the task using the information available to you.
- Do not invent facts or claim to access unavailable data.
- Do not send emails or Slack messages.
- Do not perform external actions.
- Return a clear and useful response.
`.trim();

    const userPrompt = schedule.task.slice(0, 2000);

    // 6. Execute using selected AI provider.
    let aiResponse = "";

    if (agent.provider === "GROQ") {
      const completion = await groq.chat.completions.create({
        model: agent.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_completion_tokens: 1200,
      });

      aiResponse =
        completion.choices[0]?.message?.content || "";
    } else {
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: agent.model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            temperature: 0.7,
            max_tokens: 1200,
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `OpenRouter error ${response.status}: ${errorText}`
        );
      }

      const data = await response.json();

      aiResponse =
        data.choices?.[0]?.message?.content || "";
    }

    if (!aiResponse.trim()) {
      throw new Error("AI provider returned an empty response.");
    }

    // 7. Save execution and update schedule.
    const now = new Date();

    const execution = await prisma.$transaction(async (tx) => {
      const saved = await tx.agentExecution.create({
        data: {
          agentId: agent.id,
          task: schedule.task,
          response: aiResponse,
          status: "SUCCESS",
        },
      });

      await tx.agent.update({
        where: { id: agent.id },
        data: {
          executions: { increment: 1 },
        },
      });

      await tx.agentSchedule.update({
        where: { id: schedule.id },
        data: {
          lastRunAt: now,
          lastStatus: "SUCCESS",
          lastError: null,
        },
      });

      return saved;
    });

    return NextResponse.json({
      success: true,
      message: "Scheduled agent executed successfully.",
      executionId: execution.id,
    });
  } catch (error) {
    console.error("Scheduled execution error:", error);

    if (scheduleId) {
      try {
        await prisma.agentSchedule.update({
          where: { id: scheduleId },
          data: {
            lastRunAt: new Date(),
            lastStatus: "FAILED",
            lastError: getProviderError(error),
          },
        });
      } catch (databaseError) {
        console.error(
          "Failed to update schedule status:",
          databaseError
        );
      }
    }

    return NextResponse.json(
      {
        success: false,
        message: getProviderError(error),
      },
      { status: 500 }
    );
  }
}
