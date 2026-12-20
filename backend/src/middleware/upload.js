const multer = require('multer');
const ApiError = require('../utils/ApiError');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new ApiError(400, 'Invalid file type. Only JPEG, PNG, WebP, and GIF images are allowed.')
      );
    }
    return cb(null, true);
  },
});

/**
 * Middleware wrapper for a single optional image upload under field name "image".
 * Converts Multer errors into consistent ApiError responses.
 */
function handleImageUpload(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new ApiError(400, 'Image size must not exceed 5 MB.'));
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(new ApiError(400, 'Unexpected file field. Use "image" to upload a photo.'));
      }
      return next(new ApiError(400, err.message));
    }

    return next(err);
  });
}

module.exports = { handleImageUpload };
