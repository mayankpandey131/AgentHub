
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

const PROVIDER_MODELS = {
  GROQ: "openai/gpt-oss-20b",
  OPENROUTER: "openrouter/free",
};

type Provider = keyof typeof PROVIDER_MODELS;

// GET: Fetch logged-in user's agents
export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const agents = await prisma.agent.findMany({
      where: {
        clerkUserId: userId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      agents,
    });

  } catch (error) {
    console.error("Fetch agents error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch agents" },
      { status: 500 }
    );
  }
}

// POST: Create a new agent
export async function POST(request: Request) {
  try {
    // 1. Authentication
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // 2. Parse request body
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    // 3. Validate body structure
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

    const {
      name,
      description,
      systemPrompt,
      provider,
      model,
    } = input;

    // 4. Validate name
    if (
      typeof name !== "string" ||
      !name.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Agent name is required" },
        { status: 400 }
      );
    }

    if (name.trim().length > 100) {
      return NextResponse.json(
        { success: false, message: "Agent name cannot exceed 100 characters" },
        { status: 400 }
      );
    }

    // 5. Validate system prompt
    if (
      typeof systemPrompt !== "string" ||
      !systemPrompt.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "System prompt is required" },
        { status: 400 }
      );
    }

    if (systemPrompt.trim().length > 10000) {
      return NextResponse.json(
        { success: false, message: "System prompt cannot exceed 10000 characters" },
        { status: 400 }
      );
    }

    // 6. Validate description
    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "Description must be text" },
        { status: 400 }
      );
    }

    if (
      typeof description === "string" &&
      description.trim().length > 500
    ) {
      return NextResponse.json(
        { success: false, message: "Description cannot exceed 500 characters" },
        { status: 400 }
      );
    }

    // 7. Validate provider
    const selectedProvider =
      provider === undefined ? "GROQ" : provider;

    if (
      selectedProvider !== "GROQ" &&
      selectedProvider !== "OPENROUTER"
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid AI provider" },
        { status: 400 }
      );
    }

    const validProvider = selectedProvider as Provider;

    // 8. Validate model
    const expectedModel = PROVIDER_MODELS[validProvider];

    if (
      model !== undefined &&
      model !== expectedModel
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Selected model is not supported by this provider",
        },
        { status: 400 }
      );
    }

    // 9. Check selected provider API key
    if (
      validProvider === "GROQ" &&
      !process.env.GROQ_API_KEY
    ) {
      return NextResponse.json(
        { success: false, message: "Groq API key is missing" },
        { status: 500 }
      );
    }

    if (
      validProvider === "OPENROUTER" &&
      !process.env.OPENROUTER_API_KEY
    ) {
      return NextResponse.json(
        { success: false, message: "OpenRouter API key is missing" },
        { status: 500 }
      );
    }

    // 10. Create agent
    const agent = await prisma.agent.create({
      data: {
        clerkUserId: userId,
        name: name.trim(),

        description:
          typeof description === "string"
            ? description.trim() || null
            : null,

        systemPrompt: systemPrompt.trim(),

        provider: validProvider,
        model: expectedModel,
      },
    });

    // 11. Return success response
    return NextResponse.json(
      {
        success: true,
        message: "Agent created successfully!",
        agent,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Create agent error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to create agent" },
      { status: 500 }
    );
  }
}
