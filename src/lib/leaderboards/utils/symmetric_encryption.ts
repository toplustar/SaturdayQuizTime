import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  type CipherGCMTypes,
} from "node:crypto";

export const encrypt = (
  {
    algorithm,
    key,
  }: {
    algorithm: CipherGCMTypes;
    key: string;
  },
  plaintext: string
): string => {
  const iv = randomBytes(12).toString("base64");
  const encoder = new TextEncoder();
  const cipher = createCipheriv(
    algorithm,
    encoder.encode(key),
    new Uint8Array(Buffer.from(iv, "base64"))
  );

  let ciphertext = cipher.update(plaintext, "utf-8", "base64");
  ciphertext += cipher.final("base64");
  const tag = cipher.getAuthTag().toString("base64");

  return `${iv}:${tag}:${ciphertext}`;
};

interface ParsedEncryptedKey {
  iv: string;
  tag: string;
  ciphertext: string;
}

export const parse_encrypted_key = (key: string): ParsedEncryptedKey => {
  const parts = key.split(":");
  if (parts.length !== 3) {
    throw new Error("Does not have exactly 3 parts");
  }
  const [iv, tag, ciphertext] = parts;

  return { iv, tag, ciphertext };
};

export const decrypt = (
  {
    algorithm,
    key,
  }: {
    algorithm: CipherGCMTypes;
    key: string;
  },
  { iv, tag, ciphertext }: ParsedEncryptedKey
): string => {
  const encoder = new TextEncoder();
  const decipher = createDecipheriv(
    algorithm,
    encoder.encode(key),
    new Uint8Array(Buffer.from(iv, "base64"))
  );
  decipher.setAuthTag(new Uint8Array(Buffer.from(tag, "base64")));

  let plaintext = decipher.update(ciphertext, "base64", "utf8");
  plaintext += decipher.final("utf8");

  return plaintext;
};
