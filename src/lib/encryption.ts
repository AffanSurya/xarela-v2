import crypto from "crypto";

// Use AUTH_SECRET or fallback to a dummy key (not recommended for prod, but prevents crashes during dev)
const getSecretKey = () => {
  const secret = process.env.AUTH_SECRET || "default_development_secret_do_not_use_in_prod";
  // Hash to 32 bytes for aes-256
  return crypto.createHash("sha256").update(secret).digest();
};

export function encryptDeterministic(text: string): string {
  if (!text) return text;
  try {
    const key = getSecretKey();
    // Use md5 of the text as deterministic IV (16 bytes)
    const iv = crypto.createHash("md5").update(text).digest();
    const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return iv.toString("hex") + ":" + encrypted.toString("hex");
  } catch (_e) {
    return text;
  }
}

export function decryptDeterministic(text: string): string {
  // If it doesn't have the colon format, it's likely plaintext from before encryption was added
  if (!text || !text.includes(":")) return text;
  try {
    const key = getSecretKey();
    const textParts = text.split(":");
    const iv = Buffer.from(textParts[0], "hex");
    const encryptedText = Buffer.from(textParts[1], "hex");
    const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch (_e) {
    return text;
  }
}
