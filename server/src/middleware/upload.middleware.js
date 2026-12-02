import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

// Uploaded images are saved in server/uploads (created if it does not exist)
export const UPLOAD_DIR = path.resolve(import.meta.dirname, '../../uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// The only image types accepted, and the file extension we give each one
const TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  // A random name with an extension we choose. The name sent by the browser is never used.
  filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${TYPES[file.mimetype]}`),
});

// Accepts one file in the form field "image": JPEG, PNG or WebP, up to 2 MB
export const imageUpload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!TYPES[file.mimetype]) {
      return cb(new ApiError(400, 'Only JPEG, PNG or WebP images are allowed'));
    }
    cb(null, true);
  },
}).single('image');

// The type sent by the browser can be faked, so also check the first bytes of the saved file
export const checkImageContent = async (req, res, next) => {
  if (!req.file) return next();

  const head = Buffer.alloc(12);
  const handle = await fs.promises.open(req.file.path, 'r');
  try {
    await handle.read(head, 0, 12, 0);
  } finally {
    await handle.close();
  }

  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const isPng = head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = head.subarray(0, 4).toString('ascii') === 'RIFF' && head.subarray(8, 12).toString('ascii') === 'WEBP';

  if (!isJpeg && !isPng && !isWebp) {
    await fs.promises.unlink(req.file.path); // do not keep a file that is not an image
    throw new ApiError(400, 'The file is not a valid image');
  }
  next();
};
