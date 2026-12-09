import * as fs from 'node:fs';
import * as path from 'node:path';
import { v4 as uuidv4 } from 'uuid';
import config from '../config';
import generateError from './generateError';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const DATA_URL_REGEX = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i;

export const ensureUploadDir = (): void => {
  if (!fs.existsSync(config.uploadDir)) {
    fs.mkdirSync(config.uploadDir, { recursive: true });
  }
};

export const saveBase64Avatar = async (dataUrl: string): Promise<string> => {
  const match = DATA_URL_REGEX.exec(dataUrl.trim());
  if (!match) {
    throw generateError(
      'Invalid image format. Allowed formats: JPEG, PNG, WEBP, GIF (base64 data URL)',
      400,
    );
  }

  const mimeType = match[1].toLowerCase();
  const base64Payload = match[2].replace(/\s+/g, '');
  const extension = MIME_TO_EXT[mimeType];

  if (!extension) {
    throw generateError('Unsupported image MIME type', 400);
  }

  const buffer = Buffer.from(base64Payload, 'base64');
  if (buffer.length === 0) {
    throw generateError('Uploaded image is empty', 400);
  }
  if (buffer.length > MAX_AVATAR_BYTES) {
    throw generateError('Image size exceeds 5 MB limit', 400);
  }

  ensureUploadDir();

  const fileName = `${uuidv4()}.${extension}`;
  const fullPath = path.join(config.uploadDir, fileName);

  await fs.promises.writeFile(fullPath, buffer);
  return fileName;
};

export const deleteStoredFile = async (fileName?: string | null): Promise<void> => {
  if (!fileName || fileName.startsWith('http://') || fileName.startsWith('https://')) {
    return;
  }

  const safeName = path.basename(fileName);
  const fullPath = path.join(config.uploadDir, safeName);

  try {
    await fs.promises.unlink(fullPath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code !== 'ENOENT') {
      console.warn(`Failed to remove old file ${safeName}:`, err);
    }
  }
};
