
import { Client, Receiver } from "@upstash/qstash";

const qstashToken = process.env.QSTASH_TOKEN;
const currentSigningKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
const nextSigningKey = process.env.QSTASH_NEXT_SIGNING_KEY;

if (!qstashToken) {
  throw new Error("QSTASH_TOKEN is missing from environment variables.");
}

if (!currentSigningKey || !nextSigningKey) {
  throw new Error("QStash signing keys are missing from environment variables.");
}

export const qstash = new Client({
  token: qstashToken,
});

export const qstashReceiver = new Receiver({
  currentSigningKey,
  nextSigningKey,
});
