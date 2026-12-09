const { body, param, query, validationResult } = require("express-validator");

const ALLOWED_ENTITY_TYPES = [
  "company",
  "employee",
  "customer",
  "product",
  "order",
  "invoice",
  "calendar",
  "task",
];

// FILE ID PARAM VALIDATION
const fileIdParamValidation = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("File ID must be a valid positive integer"),
];

// UPLOAD FILE METADATA VALIDATION
const uploadFileValidation = [
  body("entityType")
    .optional({ values: "falsy" })
    .trim()
    .isIn(ALLOWED_ENTITY_TYPES)
    .withMessage("Invalid entity type"),

  body("entityId")
    .optional({ values: "falsy" })
    .isInt({ min: 1 })
    .withMessage("Entity ID must be a valid positive integer"),

  body().custom((_, { req }) => {
    const hasEntityType = Boolean(
      req.body.entityType && String(req.body.entityType).trim()
    );
    const hasEntityId = Boolean(
      req.body.entityId !== undefined &&
        req.body.entityId !== null &&
        String(req.body.entityId).trim() !== ""
    );

    if (hasEntityType !== hasEntityId) {
      throw new Error("Both entityType and entityId must be provided together");
    }

    return true;
  }),
];

// LIST FILES QUERY VALIDATION
const listFilesValidation = [
  query("entityType")
    .optional({ values: "falsy" })
    .trim()
    .isIn(ALLOWED_ENTITY_TYPES)
    .withMessage("Invalid entity type"),

  query("entityId")
    .optional({ values: "falsy" })
    .isInt({ min: 1 })
    .withMessage("Entity ID must be a valid positive integer"),
];

// VALIDATION ERROR HANDLER
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: "Validation failed",
      errors: errors.array(),
    });
  }

  next();
};

module.exports = {
  ALLOWED_ENTITY_TYPES,
  fileIdParamValidation,
  uploadFileValidation,
  listFilesValidation,
  validate,
};
