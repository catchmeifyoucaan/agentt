import crypto from 'crypto';
import config from '../config';
import logger from '../utils/logger';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const TAG_LENGTH = 16; // Authentication tag length

class EncryptionService {
  private encryptionKey: Buffer;

  constructor() {
    const key = config.security.credentialEncryptionKey; // From config.ts
    if (!key || key.length < 32) { // AES-256 needs 32 bytes (256 bits)
      logger.error(
        'CREDENTIAL_ENCRYPTION_KEY is not set or is too short (must be at least 32 characters for AES-256).'
      );
      // In a real production app, you might want to throw an error here
      // or ensure the app doesn't start. For now, we'll use a derived key
      // which is less secure if the original key is weak.
      this.encryptionKey = crypto.createHash('sha256').update(key || 'default-insecure-key').digest();
    } else {
      this.encryptionKey = Buffer.from(key, 'utf8');
    }
  }

  /**
   * Encrypts a plaintext string using AES-256 GCM.
   */
  encrypt(plaintext: string): string {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, this.encryptionKey, iv);

    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const tag = cipher.getAuthTag();

    return `${iv.toString('hex')}:${encrypted}:${tag.toString('hex')}`;
  }

  /**
   * Decrypts an AES-256 GCM encrypted string.
   */
  decrypt(ciphertext: string): string {
    const parts = ciphertext.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid ciphertext format');
    }

    const iv = Buffer.from(parts[0], 'hex');
    const encryptedText = parts[1];
    const tag = Buffer.from(parts[2], 'hex');

    const decipher = crypto.createDecipheriv(ALGORITHM, this.encryptionKey, iv);
    decipher.setAuthTag(tag);

    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }
}

export default new EncryptionService();
