import crypto from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';

function getEncryptionKey(): Buffer {
  const configured = process.env.BROKER_CREDENTIAL_KEY?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(configured).digest();
  }
  // Dev/test deterministic key derived from process context when env var is not set.
  return crypto.createHash('sha256').update('prime-evolves-broker-dev-key-not-for-prod').digest();
}

export interface EncryptedSecretBlob {
  encrypted_payload: string;
  iv: string;
  auth_tag: string;
}

export function encryptCredentialPayload(payload: Record<string, unknown>): EncryptedSecretBlob {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const plaintext = JSON.stringify(payload);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    encrypted_payload: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    auth_tag: authTag.toString('base64'),
  };
}

export function decryptCredentialPayload(blob: EncryptedSecretBlob): Record<string, unknown> {
  const key = getEncryptionKey();
  const iv = Buffer.from(blob.iv, 'base64');
  const authTag = Buffer.from(blob.auth_tag, 'base64');
  const encrypted = Buffer.from(blob.encrypted_payload, 'base64');
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return JSON.parse(decrypted.toString('utf8')) as Record<string, unknown>;
}

export function maskSecret(raw?: string): string {
  if (!raw || raw.trim().length === 0) return 'not-set';
  const trimmed = raw.trim();
  if (trimmed.length <= 4) return '****';
  return `${'*'.repeat(Math.min(8, trimmed.length - 4))}${trimmed.slice(-4)}`;
}

export function sanitizeErrorMessage(message: string, secrets: Array<string | undefined>): string {
  let clean = message;
  for (const s of secrets) {
    if (s && s.trim().length >= 4) {
      clean = clean.split(s.trim()).join('[REDACTED]');
    }
  }
  return clean.slice(0, 300);
}
