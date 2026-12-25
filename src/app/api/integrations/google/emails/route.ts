
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import type { gmail_v1 } from "googleapis";

import { prisma } from "@/lib/prisma";
import { getGoogleOAuthClient } from "@/lib/google-oauth";
import {
  decryptGoogleToken,
  encryptGoogleToken,
} from "@/lib/google-token-encryption";

// Decode Gmail Base64URL content
function decodeEmailBody(data: string): string {
  const base64 = data
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  return Buffer.from(base64, "base64").toString("utf-8");
}

// Convert HTML email content into readable plain text
function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Extract email body using Gmail's official TypeScript types
function extractEmailBody(
  payload: gmail_v1.Schema$MessagePart | null | undefined
): {
  text: string;
  html: string;
} {
  let plainText = "";
  let htmlContent = "";

  function processPart(
    part: gmail_v1.Schema$MessagePart | null | undefined
  ): void {
    if (!part) return;

    const mimeType = part.mimeType || "";
    const bodyData = part.body?.data;

    if (bodyData) {
      const decoded = decodeEmailBody(bodyData);

      if (mimeType === "text/plain" && !plainText) {
        plainText = decoded;
      }

      if (mimeType === "text/html" && !htmlContent) {
        htmlContent = decoded;
      }
    }

    if (part.parts?.length) {
      for (const child of part.parts) {
        processPart(child);
      }
    }
  }

  processPart(payload);

  return {
    text: plainText || htmlToText(htmlContent),
    html: htmlContent,
  };
}

export async function GET(request: NextRequest) {
  try {
    // 1. Authenticate AgentHub user
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 401 }
      );
    }

    // 2. Get connected Google account
    const account = await prisma.googleAccount.findUnique({
      where: {
        clerkUserId: userId,
      },
    });

    if (!account) {
      return NextResponse.json(
        {
          success: false,
          message: "Please connect your Gmail account first.",
        },
        { status: 404 }
      );
    }

    // 3. Decrypt stored Google tokens
    const accessToken = decryptGoogleToken(
      account.accessToken
    );

    const refreshToken = decryptGoogleToken(
      account.refreshToken
    );

    // 4. Configure Google OAuth client
    const oauthClient = getGoogleOAuthClient();

    oauthClient.setCredentials({
      access_token: accessToken,
      refresh_token: refreshToken,
      expiry_date: account.tokenExpiry?.getTime(),
    });

    // 5. Get valid access token
    const tokenResult = await oauthClient.getAccessToken();

    if (!tokenResult.token) {
      throw new Error("Unable to obtain Google access token.");
    }

    // 6. Save refreshed tokens securely
    const credentials = oauthClient.credentials;

    if (credentials.access_token) {
      await prisma.googleAccount.update({
        where: {
          clerkUserId: userId,
        },
        data: {
          accessToken: encryptGoogleToken(
            credentials.access_token
          ),

          ...(credentials.refresh_token && {
            refreshToken: encryptGoogleToken(
              credentials.refresh_token
            ),
          }),

          ...(credentials.expiry_date && {
            tokenExpiry: new Date(
              credentials.expiry_date
            ),
          }),
        },
      });
    }

    // 7. Initialize Gmail API
    const gmail = google.gmail({
      version: "v1",
      auth: oauthClient,
    });

    // 8. Read search query and result limit
    const searchParams = request.nextUrl.searchParams;

    const query = searchParams.get("q") || "";

    const maxResults = Math.min(
      Math.max(
        Number(searchParams.get("limit")) || 20,
        1
      ),
      50
    );

    // 9. Fetch Gmail message IDs
    const listResponse =
      await gmail.users.messages.list({
        userId: "me",
        maxResults,
        q: query || undefined,
      });

    const messages = listResponse.data.messages || [];

    // 10. Fetch complete email details
    const emailResults = await Promise.all(
      messages.map(async (message) => {
        if (!message.id) return null;

        const response =
          await gmail.users.messages.get({
            userId: "me",
            id: message.id,
            format: "full",
          });

        const payload = response.data.payload;
        const headers = payload?.headers || [];

        const getHeader = (name: string): string => {
          return (
            headers.find(
              (header) =>
                header.name?.toLowerCase() ===
                name.toLowerCase()
            )?.value || ""
          );
        };

        // Extract complete email body
        const body = extractEmailBody(payload);

        return {
          id: response.data.id,
          threadId: response.data.threadId,

          from: getHeader("From"),
          to: getHeader("To"),
          cc: getHeader("Cc"),

          subject:
            getHeader("Subject") || "(No subject)",

          date: getHeader("Date"),

          snippet: response.data.snippet || "",

          bodyText: body.text,
          bodyHtml: body.html,

          isUnread:
            response.data.labelIds?.includes("UNREAD") ||
            false,
        };
      })
    );

    // 11. Remove null results
    const emails = emailResults.filter(
      (email) => email !== null
    );

    // 12. Return email information
    return NextResponse.json({
      success: true,
      account: account.email,
      total: emails.length,
      emails,
    });

  } catch (error) {
    console.error("Gmail fetch error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch Gmail emails.",
      },
      { status: 500 }
    );
  }
}
