
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const account = await prisma.googleAccount.findUnique({
      where: {
        clerkUserId: userId,
      },
      select: {
        email: true,
        createdAt: true,
        scope: true,
      },
    });

    return NextResponse.json({
      success: true,
      connected: !!account,
      account: account
        ? {
            email: account.email,
            connectedAt: account.createdAt,
            scope: account.scope,
          }
        : null,
    });
  } catch (error) {
    console.error("Google status error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to check Google connection.",
      },
      { status: 500 }
    );
  }
}
