const { body, validationResult } = require("express-validator");

// INVOICE VALIDATION
const invoiceValidation = [
  body("customerId")
    .isInt({ min: 1 })
    .withMessage("Customer ID must be a valid number"),

  body("orderId")
    .isInt({ min: 1 })
    .withMessage("Order ID must be a valid number"),

  body("invoiceNumber")
    .trim()
    .notEmpty()
    .withMessage("Invoice number is required"),

  body("invoiceDate")
    .isISO8601()
    .withMessage("Invoice date must be a valid date"),

  body("dueDate")
    .isISO8601()
    .withMessage("Due date must be a valid date"),

  body("status")
    .trim()
    .notEmpty()
    .withMessage("Invoice status is required"),

  body("totalAmount")
    .isFloat({ min: 0 })
    .withMessage("Total amount must be a valid positive number"),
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
  invoiceValidation,
  validate,
};