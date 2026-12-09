const { body, param, validationResult } = require("express-validator");
const { strongPasswordRule } = require("./password.validator");

// CREATE COMPANY ADMIN VALIDATION
const createCompanyAdminValidation = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Company ID must be a valid positive integer"),

  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ max: 100 })
    .withMessage("Name must be 100 characters or fewer"),

  body("email")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email")
    .isLength({ max: 150 })
    .withMessage("Email must be 150 characters or fewer")
    .customSanitizer((value) => String(value || "").trim().toLowerCase()),

  strongPasswordRule("password"),

  body("status")
    .optional()
    .isIn(["Active", "Inactive"])
    .withMessage("Invalid status"),
];

// PUBLIC COMPANY REGISTRATION VALIDATION
const registerCompanyValidation = [
  body("companyName")
    .trim()
    .notEmpty()
    .withMessage("Company name is required")
    .isLength({ max: 100 })
    .withMessage("Company name must be 100 characters or fewer"),

  body("companyEmail")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid company email")
    .isLength({ max: 150 })
    .withMessage("Company email must be 150 characters or fewer")
    .customSanitizer((value) => String(value || "").trim().toLowerCase()),

  body("adminName")
    .trim()
    .notEmpty()
    .withMessage("Admin name is required")
    .isLength({ max: 100 })
    .withMessage("Admin name must be 100 characters or fewer"),

  body("adminEmail")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid admin email")
    .isLength({ max: 150 })
    .withMessage("Admin email must be 150 characters or fewer")
    .customSanitizer((value) => String(value || "").trim().toLowerCase()),

  strongPasswordRule("password"),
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
  createCompanyAdminValidation,
  registerCompanyValidation,
  validate,
};
