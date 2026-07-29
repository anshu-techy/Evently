const multer = require('multer');
const path = require('path');
const config = require('../config');

const maxSizeBytes = config.upload.maxUploadSizeMb * 1024 * 1024;

function storage() {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, config.upload.dir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeField = (file.fieldname || 'upload').replace(/[^a-z0-9_-]/gi, '');
      cb(null, `${safeField}-${Date.now()}-${Math.random().toString(16).slice(2)}${ext}`);
    },
  });
}

function fileFilter(req, file, cb) {
  const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  return cb(new Error('Invalid file type. Only images are allowed.'), false);
}

const upload = multer({
  storage: storage(),
  limits: { fileSize: maxSizeBytes },
  fileFilter,
});

// Usage example:
// router.post('/banner', authorize('ORGANIZER'), upload.single('banner'), controller.uploadBanner)
module.exports = upload;

