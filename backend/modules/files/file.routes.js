const express = require("express");

const fileController = require("./file.controller");
const authMiddleware = require("../../middleware/auth.middleware");
const roleMiddleware = require("../../middleware/role.middleware");
const { uploadSingleFile } = require("../../middleware/upload.middleware");
const {
  fileUploadRateLimiter,
} = require("../../middleware/rateLimit.middleware");

const {
  fileIdParamValidation,
  uploadFileValidation,
  listFilesValidation,
  validate,
} = require("../../validators/file.validator");

const router = express.Router();

// UPLOAD FILE
router.post(
  "/upload",
  fileUploadRateLimiter,
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  uploadSingleFile,
  uploadFileValidation,
  validate,
  fileController.uploadFile
);

// GET ALL FILES
router.get(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  listFilesValidation,
  validate,
  fileController.getFiles
);

// GET FILE METADATA BY ID
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  fileIdParamValidation,
  validate,
  fileController.getFileById
);

// DOWNLOAD FILE
router.get(
  "/:id/download",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  fileIdParamValidation,
  validate,
  fileController.downloadFile
);

// DELETE FILE
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager"),
  fileIdParamValidation,
  validate,
  fileController.deleteFile
);

module.exports = router;
