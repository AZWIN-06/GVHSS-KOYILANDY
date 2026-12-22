const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { MAX_UPLOAD_SIZE_BYTES, ALLOWED_IMAGE_MIMES } = require('../utils/constants');

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

function createImageUploader(subdir) {
  const destDir = path.join(__dirname, '..', 'public', 'uploads', subdir);
  fs.mkdirSync(destDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, destDir),
    filename: (req, file, cb) => {
      const ext = MIME_TO_EXT[file.mimetype] || path.extname(file.originalname).toLowerCase() || '.jpg';
      const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
      cb(null, `${unique}${ext}`);
    },
  });

  const fileFilter = (req, file, cb) => {
    if (!ALLOWED_IMAGE_MIMES.includes(file.mimetype)) {
      const err = new Error('Only JPEG, PNG, WEBP, and GIF images are allowed.');
      err.statusCode = 400;
      return cb(err, false);
    }
    return cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: MAX_UPLOAD_SIZE_BYTES,
    },
  });
}

function handleUploadSingle(uploader, fieldName, redirectFallback) {
  return (req, res, next) => {
    uploader.single(fieldName)(req, res, (err) => {
      if (!err) return next();
      let msg = err.message || 'File upload failed.';
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        msg = 'Uploaded image is too large. Maximum allowed size is 5 MB.';
      }
      if (req.flash) req.flash('error', msg);
      const back = req.get('referer') || redirectFallback || '/';
      return res.redirect(back);
    });
  };
}

const uploadEventImage = createImageUploader('events');
const uploadSlideImage = createImageUploader('slides');
const uploadProfilePhoto = createImageUploader('photos');
const uploadSiteImage = createImageUploader('site');

module.exports = {
  uploadEventImage,
  uploadSlideImage,
  uploadProfilePhoto,
  uploadSiteImage,
  handleUploadSingle,
};
