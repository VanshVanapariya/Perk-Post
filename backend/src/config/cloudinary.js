const { v2: cloudinary } = require('cloudinary');
const ApiError = require('../utils/ApiError');

/**
 * Ensure Cloudinary credentials are present before configuring or uploading.
 */
function ensureCloudinaryConfigured() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new ApiError(
      503,
      'Image upload service is not configured. Please set Cloudinary environment variables.'
    );
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/**
 * Upload an in-memory image buffer to Cloudinary via stream.
 * @param {Buffer} buffer - File buffer from Multer memoryStorage
 * @param {string} [folder] - Optional Cloudinary folder name
 * @returns {Promise<{ secure_url: string, public_id: string }>}
 */
function uploadBufferToCloudinary(buffer, folder = process.env.CLOUDINARY_FOLDER || 'perkpost') {
  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [
          { width: 1200, crop: 'limit' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) {
          return reject(new ApiError(502, `Image upload failed: ${error.message}`));
        }
        return resolve(result);
      }
    );

    uploadStream.end(buffer);
  });
}

/**
 * Delete a previously uploaded image from Cloudinary (best-effort cleanup).
 * @param {string|null} publicId
 */
async function deleteFromCloudinary(publicId) {
  if (!publicId) return;

  try {
    ensureCloudinaryConfigured();
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (error) {
    console.warn(`Cloudinary cleanup failed for ${publicId}: ${error.message}`);
  }
}

module.exports = {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};
