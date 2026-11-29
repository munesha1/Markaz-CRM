const { body, validationResult } = require("express-validator");

// EMPLOYEE VALIDATION
const employeeValidation = [
  body("firstName")
    .trim()
    .notEmpty()
    .withMessage("First name is required"),

  body("lastName")
    .trim()
    .notEmpty()
    .withMessage("Last name is required"),

  body("email")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email"),

  body("phone")
    .trim()
    .notEmpty()
    .withMessage("Phone is required"),

  body("jobTitle")
    .trim()
    .notEmpty()
    .withMessage("Job title is required"),

  body("department")
    .trim()
    .notEmpty()
    .withMessage("Department is required"),

  body("joiningDate")
    .isISO8601()
    .withMessage("Joining date must be a valid date"),

  body("status")
    .optional()
    .isIn(["Active", "Inactive"])
    .withMessage("Invalid employee status"),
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
  employeeValidation,
  validate,
};