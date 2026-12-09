const { body, validationResult } = require("express-validator");
const { strongPasswordRule } = require("./password.validator");

// REGISTER USER VALIDATION
const registerValidation = [
  body("employeeId")
    .optional({ values: "null" })
    .isInt({ min: 1 })
    .withMessage("Employee ID must be a valid number"),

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

  body("role")
    .optional()
    .isIn(["Manager", "Employee"])
    .withMessage("Invalid role. Allowed roles: Manager, Employee"),

  body("status")
    .optional()
    .isIn(["Active", "Inactive"])
    .withMessage("Invalid status"),
];

// LOGIN USER VALIDATION
const loginValidation = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email")
    .customSanitizer((value) => String(value || "").trim().toLowerCase()),

  body("password")
    .isString()
    .withMessage("Password is required")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ max: 128 })
    .withMessage("Password exceeds maximum allowed length"),
];

// CHANGE PASSWORD VALIDATION
const changePasswordValidation = [
  body("currentPassword")
    .isString()
    .withMessage("Current password is required")
    .notEmpty()
    .withMessage("Current password is required")
    .isLength({ max: 128 })
    .withMessage("Current password exceeds maximum allowed length"),

  strongPasswordRule("newPassword"),

  body("newPassword").custom((value, { req }) => {
    if (value === req.body.currentPassword) {
      throw new Error("New password must be different from current password");
    }
    return true;
  }),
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
  registerValidation,
  loginValidation,
  changePasswordValidation,
  validate,
};