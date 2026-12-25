const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { MAX_UPLOAD_SIZE_BYTES, ALLOWED_IMAGE_MIMES } = require('../utils/constants');
const UploadedFile = require('../models/UploadedFile');

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function createImageUploader(subdir) {
  const fileFilter = (req, file, cb) => {
    if (!ALLOWED_IMAGE_MIMES.includes(file.mimetype)) {
      const err = new Error('Only JPEG, PNG, WEBP, and GIF images are allowed.');
      err.statusCode = 400;
      return cb(err, false);
    }
    return cb(null, true);
  };

  // Use memoryStorage so uploads can be persisted to Cloudinary (if configured)
  // or directly to MongoDB (so uploads survive ephemeral container redeploys on Render).
  return multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits: { fileSize: MAX_UPLOAD_SIZE_BYTES },
  });
}

async function saveBufferToMongo(file, subdir) {
  const safeSubdir = String(subdir || 'site').replace(/[^a-z0-9_-]/gi, '') || 'site';
  const ext = MIME_TO_EXT[file.mimetype] || path.extname(file.originalname || '').toLowerCase() || '.jpg';
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
  const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  const key = `/uploads/${safeSubdir}/${unique}${safeExt}`;
  await UploadedFile.create({
    key,
    subdir: safeSubdir,
    contentType: file.mimetype || 'image/jpeg',
    size: file.buffer ? file.buffer.length : 0,
    data: file.buffer,
  });
  return key;
}

async function uploadBufferToCloudinary(file, subdir) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `gvhss_koyilandy/${subdir}`;

  const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(signaturePayload).digest('hex');

  const formData = new FormData();
  const blob = new Blob([file.buffer], { type: file.mimetype || 'image/jpeg' });
  formData.append('file', blob, file.originalname || 'upload.jpg');
  formData.append('api_key', apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('folder', folder);
  formData.append('signature', signature);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Cloudinary upload failed (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data.secure_url;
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

function handleUploadArray(uploader, fieldName, maxCount, redirectFallback) {
  return (req, res, next) => {
    uploader.array(fieldName, maxCount || 10)(req, res, (err) => {
      if (!err) return next();
      let msg = err.message || 'File upload failed.';
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          msg = 'One of the uploaded images is too large. Maximum allowed size is 5 MB per image.';
        } else if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
          msg = `You can upload up to ${maxCount || 10} images at once.`;
        }
      }
      if (req.flash) req.flash('error', msg);
      const back = req.get('referer') || redirectFallback || '/';
      return res.redirect(back);
    });
  };
}

// Run AFTER checkCsrf so rejected CSRF requests never upload files to Cloudinary or MongoDB
function finalizeUpload(subdir, redirectFallback) {
  return async (req, res, next) => {
    if (!req.file) return next();
    try {
      if (isCloudinaryConfigured() && req.file.buffer) {
        req.file.publicUrl = await uploadBufferToCloudinary(req.file, subdir);
      } else if (req.file.buffer) {
        req.file.publicUrl = await saveBufferToMongo(req.file, subdir);
      } else if (req.file.filename) {
        req.file.publicUrl = `/uploads/${subdir}/${req.file.filename}`;
      }
      return next();
    } catch (err) {
      console.error('[Upload Error]', err.message);
      if (req.flash) req.flash('error', 'Failed to upload image. Please try again.');
      const back = req.get('referer') || redirectFallback || '/';
      return res.redirect(back);
    }
  };
}

// Run AFTER checkCsrf so rejected CSRF requests never upload files to Cloudinary or MongoDB
function finalizeUploadMultiple(subdir, redirectFallback) {
  return async (req, res, next) => {
    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length === 0) return next();
    try {
      for (const file of files) {
        if (isCloudinaryConfigured() && file.buffer) {
          file.publicUrl = await uploadBufferToCloudinary(file, subdir);
        } else if (file.buffer) {
          file.publicUrl = await saveBufferToMongo(file, subdir);
        } else if (file.filename) {
          file.publicUrl = `/uploads/${subdir}/${file.filename}`;
        }
      }
      return next();
    } catch (err) {
      console.error('[Upload Error]', err.message);
      if (req.flash) req.flash('error', 'Failed to upload one or more images. Please try again.');
      const back = req.get('referer') || redirectFallback || '/';
      return res.redirect(back);
    }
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
  handleUploadArray,
  finalizeUpload,
  finalizeUploadMultiple,
  isCloudinaryConfigured,
};
