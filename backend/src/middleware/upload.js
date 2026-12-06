import multer from 'multer';
import { ALLOWED_IMAGE_MIMES, MAX_IMAGE_BYTES, verifyImageMagicBytes } from '../utils/validators.js';

const storage = multer.memoryStorage();

export const uploadImage = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 2,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_IMAGE_MIMES.includes(file.mimetype)) {
      return cb(new Error('Unsupported file type. Only JPEG, PNG, and WebP images are allowed.'));
    }
    return cb(null, true);
  },
});

export function validateUploadedImages(req, res, next) {
  const filesToCheck = [];
  if (req.file) filesToCheck.push(req.file);
  if (req.files) {
    if (Array.isArray(req.files)) filesToCheck.push(...req.files);
    else {
      for (const arr of Object.values(req.files)) {
        filesToCheck.push(...arr);
      }
    }
  }

  for (const file of filesToCheck) {
    if (!verifyImageMagicBytes(file.buffer, file.mimetype)) {
      return res.status(400).json({
        error: `Uploaded file "${file.originalname}" failed image signature verification.`,
      });
    }
  }
  return next();
}
