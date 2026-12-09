const express = require("express");

const productController = require("./product.controller");
const authMiddleware = require("../../middleware/auth.middleware");
const roleMiddleware = require("../../middleware/role.middleware");

const {
  productValidation,
  validate,
} = require("../../validators/product.validator");

const router = express.Router();

// CREATE PRODUCT
router.post(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager"),
  productValidation,
  validate,
  productController.createProduct
);

// GET ALL PRODUCTS
router.get(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  productController.getProducts
);

// GET PRODUCT BY ID
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  productController.getProductById
);

// UPDATE PRODUCT
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager"),
  productValidation,
  validate,
  productController.updateProduct
);

// DELETE PRODUCT
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin"),
  productController.deleteProduct
);

module.exports = router;