
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

function getEncryptionKey(): Buffer {
  const secret = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;

  if (!secret) {
    throw new Error(
      "Google token encryption key is not configured."
    );
  }

  const key = Buffer.from(secret, "base64");

  if (key.length !== 32) {
    throw new Error(
      "Google token encryption key must be 32 bytes."
    );
  }

  return key;
}

export function encryptGoogleToken(token: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);

  const cipher = createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(token, "utf8", "base64");
  encrypted += cipher.final("base64");

  const authTag = cipher.getAuthTag();

  return [
    iv.toString("base64"),
    authTag.toString("base64"),
    encrypted,
  ].join(":");
}

export function decryptGoogleToken(
  encryptedToken: string
): string {
  const key = getEncryptionKey();

  const [ivString, authTagString, encrypted] =
    encryptedToken.split(":");

  if (!ivString || !authTagString || !encrypted) {
    throw new Error("Invalid encrypted token format.");
  }

  const iv = Buffer.from(ivString, "base64");
  const authTag = Buffer.from(authTagString, "base64");

  if (iv.length !== IV_LENGTH || authTag.length !== 16) {
    throw new Error("Invalid encryption data.");
  }

  const decipher = createDecipheriv(
    ALGORITHM,
    key,
    iv
  );

  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(
    encrypted,
    "base64",
    "utf8"
  );

  decrypted += decipher.final("utf8");

  return decrypted;
}
