
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const DEFAULT_MODELS = {
  GROQ: "openai/gpt-oss-20b",
  OPENROUTER: "openrouter/free",
};

const ALLOWED_MODELS = {
  GROQ: ["openai/gpt-oss-20b"],
  OPENROUTER: ["openrouter/free"],
};

type Provider = keyof typeof DEFAULT_MODELS;

// PATCH: Update agent
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    // 1. Authentication
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // 2. Get agent ID
    const { id } = await params;

    // 3. Read request body
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid request body" },
        { status: 400 }
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid request body" },
        { status: 400 }
      );
    }

    const input = body as Record<string, unknown>;

    // 4. Check agent ownership
    const existingAgent = await prisma.agent.findFirst({
      where: {
        id,
        clerkUserId: userId,
      },
    });

    if (!existingAgent) {
      return NextResponse.json(
        { success: false, message: "Agent not found" },
        { status: 404 }
      );
    }

    // 5. Prepare update data
    const data: {
      name?: string;
      description?: string | null;
      systemPrompt?: string;
      provider?: string;
      model?: string;
      status?: string;
    } = {};

    // 6. Validate name
    if ("name" in input) {
      if (
        typeof input.name !== "string" ||
        !input.name.trim()
      ) {
        return NextResponse.json(
          { success: false, message: "Agent name is required" },
          { status: 400 }
        );
      }

      if (input.name.trim().length > 100) {
        return NextResponse.json(
          { success: false, message: "Name cannot exceed 100 characters" },
          { status: 400 }
        );
      }

      data.name = input.name.trim();
    }

    // 7. Validate description
    if ("description" in input) {
      if (
        input.description !== null &&
        typeof input.description !== "string"
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid description" },
          { status: 400 }
        );
      }

      if (
        typeof input.description === "string" &&
        input.description.trim().length > 500
      ) {
        return NextResponse.json(
          { success: false, message: "Description cannot exceed 500 characters" },
          { status: 400 }
        );
      }

      data.description =
        typeof input.description === "string"
          ? input.description.trim() || null
          : null;
    }

    // 8. Validate system prompt
    if ("systemPrompt" in input) {
      if (
        typeof input.systemPrompt !== "string" ||
        !input.systemPrompt.trim()
      ) {
        return NextResponse.json(
          { success: false, message: "System prompt is required" },
          { status: 400 }
        );
      }

      if (input.systemPrompt.trim().length > 10000) {
        return NextResponse.json(
          { success: false, message: "System prompt cannot exceed 10000 characters" },
          { status: 400 }
        );
      }

      data.systemPrompt = input.systemPrompt.trim();
    }

    // 9. Validate provider
    const requestedProvider =
      input.provider === undefined
        ? existingAgent.provider
        : input.provider;

    if (
      requestedProvider !== "GROQ" &&
      requestedProvider !== "OPENROUTER"
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid AI provider" },
        { status: 400 }
      );
    }

    const provider = requestedProvider as Provider;

    // 10. Validate model
    const requestedModel =
      input.model === undefined
        ? existingAgent.model
        : input.model;

    if (
      typeof requestedModel !== "string" ||
      !requestedModel.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid AI model" },
        { status: 400 }
      );
    }

    let model = requestedModel.trim();

    // If provider changes, use its default model.
    // Also fix old agents that still have the legacy "default" model.
    if (
      input.provider !== undefined ||
      !ALLOWED_MODELS[provider].includes(model)
    ) {
      model = DEFAULT_MODELS[provider];
    }

    // Reject an unsupported model when explicitly supplied
    if (
      input.model !== undefined &&
      !ALLOWED_MODELS[provider].includes(requestedModel.trim())
    ) {
      return NextResponse.json(
        { success: false, message: "Selected model is not supported by this provider" },
        { status: 400 }
      );
    }

    data.provider = provider;
    data.model = model;

    // 11. Validate status
    if ("status" in input) {
      if (
        input.status !== "ACTIVE" &&
        input.status !== "INACTIVE"
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid agent status" },
          { status: 400 }
        );
      }

      data.status = input.status;
    }

    // 12. Check whether anything changed
    if (
      !("name" in input) &&
      !("description" in input) &&
      !("systemPrompt" in input) &&
      !("provider" in input) &&
      !("model" in input) &&
      !("status" in input)
    ) {
      return NextResponse.json(
        { success: false, message: "No changes provided" },
        { status: 400 }
      );
    }

    // 13. Update agent
    const updatedAgent = await prisma.agent.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      success: true,
      message: "Agent updated successfully",
      agent: updatedAgent,
    });

  } catch (error) {
    console.error("Update agent error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update agent",
      },
      { status: 500 }
    );
  }
}

// DELETE: Delete agent
export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    // 1. Authentication
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // 2. Get agent ID
    const { id } = await params;

    // 3. Check ownership
    const existingAgent = await prisma.agent.findFirst({
      where: {
        id,
        clerkUserId: userId,
      },
    });

    if (!existingAgent) {
      return NextResponse.json(
        { success: false, message: "Agent not found" },
        { status: 404 }
      );
    }

    // 4. Delete agent
    await prisma.agent.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Agent deleted successfully",
    });

  } catch (error) {
    console.error("Delete agent error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete agent",
      },
      { status: 500 }
    );
  }
}
