const express = require("express");

const productController = require("./product.controller");
const authMiddleware = require("../../middleware/auth.middleware");

const {
  productValidation,
  validate,
} = require("../../validators/product.validator");

const router = express.Router();

// CREATE PRODUCT
router.post(
  "/",
  authMiddleware,
  productValidation,
  validate,
  productController.createProduct
);

// GET ALL PRODUCTS
router.get(
  "/",
  authMiddleware,
  productController.getProducts
);

// GET PRODUCT BY ID
router.get(
  "/:id",
  authMiddleware,
  productController.getProductById
);

// UPDATE PRODUCT
router.put(
  "/:id",
  authMiddleware,
  productValidation,
  validate,
  productController.updateProduct
);

// DELETE PRODUCT
router.delete(
  "/:id",
  authMiddleware,
  productController.deleteProduct
);

module.exports = router;