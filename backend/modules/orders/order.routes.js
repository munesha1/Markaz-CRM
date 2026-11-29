const express = require("express");

const orderController = require("./order.controller");
const authMiddleware = require("../../middleware/auth.middleware");

const {
  orderValidation,
  validate,
} = require("../../validators/order.validator");

const router = express.Router();

// CREATE ORDER
router.post(
  "/",
  authMiddleware,
  orderValidation,
  validate,
  orderController.createOrder
);

// GET ALL ORDERS
router.get(
  "/",
  authMiddleware,
  orderController.getOrders
);

// GET ORDER BY ID
router.get(
  "/:id",
  authMiddleware,
  orderController.getOrderById
);

// UPDATE ORDER
router.put(
  "/:id",
  authMiddleware,
  orderValidation,
  validate,
  orderController.updateOrder
);

// DELETE ORDER
router.delete(
  "/:id",
  authMiddleware,
  orderController.deleteOrder
);

module.exports = router;