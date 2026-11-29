const { body, validationResult } = require("express-validator");

// TASK VALIDATION
const taskValidation = [
  body("assignedEmployeeId")
    .isInt({ min: 1 })
    .withMessage("Assigned employee ID must be a valid number"),

  body("customerId")
    .isInt({ min: 1 })
    .withMessage("Customer ID must be a valid number"),

  body("title")
    .trim()
    .notEmpty()
    .withMessage("Task title is required"),

  body("description")
    .optional()
    .trim(),

  body("dueDate")
    .isISO8601()
    .withMessage("Due date must be a valid date"),

  body("priority")
    .trim()
    .notEmpty()
    .withMessage("Task priority is required"),

  body("status")
    .trim()
    .notEmpty()
    .withMessage("Task status is required"),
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
  taskValidation,
  validate,
};
