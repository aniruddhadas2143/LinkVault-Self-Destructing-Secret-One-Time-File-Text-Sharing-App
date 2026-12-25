import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);
const master = Buffer.from(process.env.MASTER_KEY || '', 'hex');
if (master.length !== 32) throw new Error('MASTER_KEY must be 64 hex characters');

// Per-secret key: needs both the server key and the passphrase (if one is set).
const deriveKey = (passphrase, salt) =>
  scrypt(passphrase, Buffer.concat([master, salt]), 32);

export async function encrypt(text, passphrase = '') {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', await deriveKey(passphrase, salt), iv);
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return { salt, iv, data, tag: cipher.getAuthTag() };
}

// Throws on a wrong passphrase or tampered data.
export async function decrypt({ salt, iv, data, tag }, passphrase = '') {
  const d = crypto.createDecipheriv('aes-256-gcm', await deriveKey(passphrase, salt), iv, { authTagLength: 16 });
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString('utf8');
}
