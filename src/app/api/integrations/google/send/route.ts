import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";

import { prisma } from "@/lib/prisma";
import { getGoogleOAuthClient } from "@/lib/google-oauth";
import {
  decryptGoogleToken,
  encryptGoogleToken,
} from "@/lib/google-token-encryption";

function encodeMessage(to: string, cc: string, subject: string, message: string) {
  const safeSubject = subject.replace(/[\r\n]/g, " ");
  const lines = [
    `To: ${to}`,
    ...(cc ? [`Cc: ${cc}`] : []),
    `Subject: ${safeSubject}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 8bit",
    "",
    message.replace(/\r?\n/g, "\r\n"),
  ];

  return Buffer.from(lines.join("\r\n"), "utf-8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 }
      );
    }

    const payload = body as Record<string, unknown>;
    const to = typeof payload.to === "string" ? payload.to.trim() : "";
    const cc = typeof payload.cc === "string" ? payload.cc.trim() : "";
    const subject = typeof payload.subject === "string" ? payload.subject.trim() : "";
    const message = typeof payload.message === "string" ? payload.message.trim() : "";

    if (!to || !subject || !message) {
      return NextResponse.json(
        { success: false, message: "Recipient, subject and message are required." },
        { status: 400 }
      );
    }

    const emailPattern = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
    const recipients = `${to},${cc}`
      .split(/[;,]/)
      .map((value) => value.trim())
      .filter(Boolean);

    if (!recipients.every((email) => emailPattern.test(email))) {
      return NextResponse.json(
        { success: false, message: "Please enter valid email address(es), separated by commas." },
        { status: 400 }
      );
    }

    const account = await prisma.googleAccount.findUnique({
      where: { clerkUserId: userId },
    });

    if (!account) {
      return NextResponse.json(
        { success: false, message: "Please connect your Gmail account first." },
        { status: 404 }
      );
    }

    const oauthClient = getGoogleOAuthClient();
    oauthClient.setCredentials({
      access_token: decryptGoogleToken(account.accessToken),
      refresh_token: decryptGoogleToken(account.refreshToken),
      expiry_date: account.tokenExpiry?.getTime(),
    });

    const tokenResult = await oauthClient.getAccessToken();

    if (!tokenResult.token) {
      throw new Error("Unable to obtain Google access token.");
    }

    const credentials = oauthClient.credentials;

    if (credentials.access_token) {
      await prisma.googleAccount.update({
        where: { clerkUserId: userId },
        data: {
          accessToken: encryptGoogleToken(credentials.access_token),
          ...(credentials.refresh_token && {
            refreshToken: encryptGoogleToken(credentials.refresh_token),
          }),
          ...(credentials.expiry_date && {
            tokenExpiry: new Date(credentials.expiry_date),
          }),
        },
      });
    }

    const gmail = google.gmail({ version: "v1", auth: oauthClient });

    await gmail.users.messages.send({
      userId: "me",
      requestBody: {
        raw: encodeMessage(to, cc, subject, message),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Email sent successfully.",
    });
  } catch (error) {
    console.error("Gmail send error:", error);
    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to send email. Please check Gmail permission and try reconnecting your account.",
      },
      { status: 500 }
    );
  }
}
