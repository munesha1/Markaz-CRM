const path = require("path");
const multer = require("multer");

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSION_MIMES = {
  ".pdf": ["application/pdf"],
  ".png": ["image/png"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".webp": ["image/webp"],
  ".txt": ["text/plain"],
  ".csv": ["text/csv", "application/vnd.ms-excel"],
  ".doc": ["application/msword"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  ".xls": ["application/vnd.ms-excel"],
  ".xlsx": [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
};

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const mimeType = (file.mimetype || "").toLowerCase();
  const allowedMimes = ALLOWED_EXTENSION_MIMES[ext];

  if (!allowedMimes || !allowedMimes.includes(mimeType)) {
    const error = new Error(
      "Invalid file type or extension. Allowed types: pdf, png, jpg, jpeg, webp, txt, csv, doc, docx, xls, xlsx"
    );
    error.statusCode = 400;
    return cb(error);
  }

  return cb(null, true);
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter,
});

const uploadSingleFile = (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          message: "File size exceeds the 5 MB limit",
        });
      }

      return res.status(400).json({
        message: err.message || "File upload error",
      });
    }

    return res.status(err.statusCode || 400).json({
      message: err.message || "Invalid file upload",
    });
  });
};

module.exports = {
  MAX_FILE_SIZE_BYTES,
  ALLOWED_EXTENSION_MIMES,
  uploadSingleFile,
};
