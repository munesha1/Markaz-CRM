const { body, validationResult } = require("express-validator");

// ORDER VALIDATION
const orderValidation = [
  body("customerId")
    .isInt({ min: 1 })
    .withMessage("Customer ID must be a valid number"),

  body("orderDate")
    .isISO8601()
    .withMessage("Order date must be a valid date"),

  body("status")
    .trim()
    .notEmpty()
    .withMessage("Order status is required"),

  body("items")
    .isArray({ min: 1 })
    .withMessage("Order must contain at least one item"),

  body("items.*.productId")
    .isInt({ min: 1 })
    .withMessage("Product ID must be a valid number"),

  body("items.*.quantity")
    .isInt({ min: 1 })
    .withMessage("Quantity must be at least 1"),

  body("items.*.unitPrice")
    .isFloat({ min: 0 })
    .withMessage("Unit price must be a valid positive number"),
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
  orderValidation,
  validate,
};