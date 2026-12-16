const fs = require('fs');
const multer = require('multer');
const path = require('path');
const { cloudinary, isConfigured } = require('../config/cloudinary');

const allowedExtensions = new Set(['.mp4', '.webm', '.mov']);
const allowedMimeTypes = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const localDirectory = path.join(__dirname, '..', 'uploads', 'videos');

function fileFilter(req, file, callback) {
  const extension = path.extname(file.originalname).toLowerCase();
  if (!allowedExtensions.has(extension) || !allowedMimeTypes.has(file.mimetype)) {
    callback(new Error('Only MP4, WebM, and MOV video files are allowed'), false);
    return;
  }
  callback(null, true);
}

let storage;
if (isConfigured) {
  const { CloudinaryStorage } = require('multer-storage-cloudinary');
  storage = new CloudinaryStorage({
    cloudinary,
    params: {
      folder: 'bir-hair/videos',
      resource_type: 'video',
      allowed_formats: ['mp4', 'webm', 'mov'],
    },
  });
} else {
  fs.mkdirSync(localDirectory, { recursive: true });
  storage = multer.diskStorage({
    destination: (req, file, callback) => callback(null, localDirectory),
    filename: (req, file, callback) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      callback(null, `${unique}${path.extname(file.originalname).toLowerCase()}`);
    },
  });
}

module.exports = multer({
  storage,
  fileFilter,
  limits: { fileSize: 100 * 1024 * 1024 },
});
