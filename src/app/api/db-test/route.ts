
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const totalAgents = await prisma.agent.count();

    return NextResponse.json({
      success: true,
      message: "Database connected successfully!",
      totalAgents,
    });

  } catch (error) {
    console.error("Database error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Database connection failed",
      },
      { status: 500 }
    );
  }
}
