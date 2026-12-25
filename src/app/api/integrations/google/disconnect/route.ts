
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getGoogleOAuthClient } from "@/lib/google-oauth";
import { decryptGoogleToken } from "@/lib/google-token-encryption";

export async function DELETE() {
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
    });

    if (!account) {
      return NextResponse.json(
        {
          success: false,
          message: "Google account is not connected.",
        },
        { status: 404 }
      );
    }

    // Revoke Google authorization
    try {
      const oauthClient = getGoogleOAuthClient();
      const refreshToken = decryptGoogleToken(
        account.refreshToken
      );

      await oauthClient.revokeToken(refreshToken);
    } catch (revokeError) {
      console.error(
        "Google token revocation failed:",
        revokeError
      );
    }

    // Delete locally stored credentials
    await prisma.googleAccount.delete({
      where: {
        clerkUserId: userId,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Google account disconnected successfully.",
    });
  } catch (error) {
    console.error("Google disconnect error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to disconnect Google account.",
      },
      { status: 500 }
    );
  }
}
