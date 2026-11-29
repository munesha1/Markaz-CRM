const { body, validationResult } = require("express-validator");

// CALENDAR VALIDATION
const calendarValidation = [
  body("employeeId")
    .isInt({ min: 1 })
    .withMessage("Employee ID must be a valid number"),

  body("customerId")
    .isInt({ min: 1 })
    .withMessage("Customer ID must be a valid number"),

  body("title")
    .trim()
    .notEmpty()
    .withMessage("Event title is required"),

  body("description")
    .optional()
    .trim(),

  body("startTime")
    .isISO8601()
    .withMessage("Start time must be a valid date and time"),

  body("endTime")
    .isISO8601()
    .withMessage("End time must be a valid date and time"),

  body("eventType")
    .trim()
    .notEmpty()
    .withMessage("Event type is required"),

  body("status")
    .trim()
    .notEmpty()
    .withMessage("Event status is required"),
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
  calendarValidation,
  validate,
};