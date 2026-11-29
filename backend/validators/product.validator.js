const { body, validationResult } = require("express-validator");

// PRODUCT VALIDATION
const productValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Product name is required"),

  body("type")
    .trim()
    .notEmpty()
    .withMessage("Product type is required"),

  body("price")
    .isFloat({ min: 0 })
    .withMessage("Price must be a valid positive number"),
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
  productValidation,
  validate,
};