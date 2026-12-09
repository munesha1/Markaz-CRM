const crypto = require("crypto");
const path = require("path");
const { pipeline } = require("stream");
const {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");

const { s3Client, AWS_S3_BUCKET } = require("../../config/s3");
const fileModel = require("./file.model");

const sanitizeOriginalName = (originalname) => {
  const baseName = path.basename(originalname || "file");
  const cleaned = baseName.replace(/[\r\n\0<>:"/\\|?*]+/g, "_").trim();
  const finalName = cleaned || "file";
  return finalName.slice(0, 255);
};

const buildS3Key = (companyId, originalname) => {
  const ext = path.extname(originalname || "").toLowerCase();
  const safeExt = /^[.a-z0-9]{1,10}$/.test(ext) ? ext : "";
  return `companies/${companyId}/${crypto.randomUUID()}${safeExt}`;
};

const buildContentDisposition = (filename) => {
  const asciiFallback = sanitizeOriginalName(filename).replace(/[^\x20-\x7E]|["\\]/g, "_");
  const encodedFilename = encodeURIComponent(filename);
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedFilename}`;
};

// UPLOAD FILE TO PRIVATE S3 BUCKET AND SAVE METADATA
const uploadFile = async (req, res) => {
  if (!AWS_S3_BUCKET) {
    console.error("S3 UPLOAD CONFIG ERROR: AWS_S3_BUCKET is not configured");
    return res.status(500).json({
      message: "File storage service is unavailable",
    });
  }

  if (!req.file) {
    return res.status(400).json({
      message: "File is required",
    });
  }

  const companyId = req.user?.companyId;
  const uploadedBy = req.user?.userId;

  if (!companyId || !uploadedBy) {
    return res.status(401).json({
      message: "Invalid user authentication context",
    });
  }

  const originalName = sanitizeOriginalName(req.file.originalname);
  const s3Key = buildS3Key(companyId, originalName);
  const entityType = req.body.entityType ? String(req.body.entityType).trim() : null;
  const entityId = req.body.entityId ? Number(req.body.entityId) : null;

  try {
    await fileModel.verifyEntityOwnership(companyId, entityType, entityId);
  } catch (error) {
    console.error("FILE ENTITY OWNERSHIP ERROR:", error);
    const status = error.statusCode || 500;
    return res.status(status).json({
      message: status >= 500 ? "Failed to validate file target" : error.message,
    });
  }

  try {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: AWS_S3_BUCKET,
        Key: s3Key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
        // Read by the S3-triggered Lambda notifier (deploy/lambda/file-upload-notifier)
        Metadata: {
          "original-name": encodeURIComponent(originalName),
          "uploaded-by": String(uploadedBy),
          "company-id": String(companyId),
        },
      })
    );
  } catch (error) {
    console.error("S3 UPLOAD ERROR:", error);
    return res.status(500).json({
      message: "Failed to upload file",
    });
  }

  try {
    const fileRecord = await fileModel.createFile({
      companyId,
      uploadedBy,
      originalName,
      s3Key,
      s3Bucket: AWS_S3_BUCKET,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      entityType,
      entityId,
    });

    return res.status(201).json({
      message: "File uploaded successfully",
      file: fileRecord,
    });
  } catch (dbError) {
    console.error("CREATE FILE RECORD ERROR:", dbError);

    try {
      await s3Client.send(
        new DeleteObjectCommand({
          Bucket: AWS_S3_BUCKET,
          Key: s3Key,
        })
      );
    } catch (cleanupError) {
      console.error("S3 CLEANUP ERROR AFTER DB FAILURE:", cleanupError);
    }

    return res.status(500).json({
      message: "Failed to save file metadata",
    });
  }
};

// GET ALL FILES FOR LOGGED-IN COMPANY
const getFiles = async (req, res) => {
  try {
    const companyId = req.user?.companyId;

    if (!companyId) {
      return res.status(401).json({
        message: "Invalid user authentication context",
      });
    }

    const entityType = req.query.entityType
      ? String(req.query.entityType).trim()
      : undefined;
    const entityId = req.query.entityId ? Number(req.query.entityId) : undefined;

    const files = await fileModel.getFiles(companyId, {
      entityType,
      entityId,
    });

    return res.status(200).json({
      files,
    });
  } catch (error) {
    console.error("GET FILES ERROR:", error);

    return res.status(500).json({
      message: "Failed to get files",
    });
  }
};

// GET FILE METADATA BY ID
const getFileById = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user?.companyId;

    if (!companyId) {
      return res.status(401).json({
        message: "Invalid user authentication context",
      });
    }

    const file = await fileModel.getFileById(id, companyId);

    if (!file) {
      return res.status(404).json({
        message: "File not found",
      });
    }

    return res.status(200).json({
      file,
    });
  } catch (error) {
    console.error("GET FILE ERROR:", error);

    return res.status(500).json({
      message: "Failed to get file",
    });
  }
};

// DOWNLOAD FILE FROM PRIVATE S3 BUCKET
const downloadFile = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user?.companyId;

    if (!companyId) {
      return res.status(401).json({
        message: "Invalid user authentication context",
      });
    }

    const file = await fileModel.getFileById(id, companyId);

    if (!file) {
      return res.status(404).json({
        message: "File not found",
      });
    }

    const s3Response = await s3Client.send(
      new GetObjectCommand({
        Bucket: file.s3_bucket,
        Key: file.s3_key,
      })
    );

    const stream = s3Response?.Body;

    if (!stream || typeof stream.pipe !== "function") {
      return res.status(500).json({
        message: "Failed to download file",
      });
    }

    res.setHeader("Content-Type", file.mime_type || "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      buildContentDisposition(file.original_name)
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");

    if (s3Response.ContentLength !== undefined) {
      res.setHeader("Content-Length", String(s3Response.ContentLength));
    }

    pipeline(stream, res, (streamError) => {
      if (!streamError) {
        return;
      }

      if (streamError.code !== "ERR_STREAM_PREMATURE_CLOSE") {
        console.error("S3 DOWNLOAD STREAM ERROR:", streamError);
      }

      if (!res.headersSent) {
        res.status(500).json({
          message: "Failed to download file",
        });
      }
    });
  } catch (error) {
    console.error("DOWNLOAD FILE ERROR:", error);

    if (error.name === "NoSuchKey" || error.$metadata?.httpStatusCode === 404) {
      return res.status(404).json({
        message: "File not found",
      });
    }

    if (!res.headersSent) {
      return res.status(500).json({
        message: "Failed to download file",
      });
    }
  }
};

// DELETE FILE FROM S3 AND DATABASE
const deleteFile = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user?.companyId;

    if (!companyId) {
      return res.status(401).json({
        message: "Invalid user authentication context",
      });
    }

    const existingFile = await fileModel.getFileById(id, companyId);

    if (!existingFile) {
      return res.status(404).json({
        message: "File not found",
      });
    }

    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: existingFile.s3_bucket,
        Key: existingFile.s3_key,
      })
    );

    const deletedFile = await fileModel.deleteFile(id, companyId);

    return res.status(200).json({
      message: "File deleted successfully",
      file: deletedFile,
    });
  } catch (error) {
    console.error("DELETE FILE ERROR:", error);

    return res.status(500).json({
      message: "Failed to delete file",
    });
  }
};

module.exports = {
  uploadFile,
  getFiles,
  getFileById,
  downloadFile,
  deleteFile,
};
