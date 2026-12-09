const express = require("express");

const orderController = require("./order.controller");
const authMiddleware = require("../../middleware/auth.middleware");
const roleMiddleware = require("../../middleware/role.middleware");

const {
  orderValidation,
  validate,
} = require("../../validators/order.validator");

const router = express.Router();

// CREATE ORDER
router.post(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  orderValidation,
  validate,
  orderController.createOrder
);

// GET ALL ORDERS
router.get(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  orderController.getOrders
);

// GET ORDER BY ID
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  orderController.getOrderById
);

// UPDATE ORDER
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  orderValidation,
  validate,
  orderController.updateOrder
);

// DELETE ORDER
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager"),
  orderController.deleteOrder
);

module.exports = router;