const express = require("express");

const customerController = require("./customer.controller");
const authMiddleware = require("../../middleware/auth.middleware");
const roleMiddleware = require("../../middleware/role.middleware");

const {
  customerValidation,
  validate,
} = require("../../validators/customer.validator");

const router = express.Router();

// CREATE CUSTOMER
router.post(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  customerValidation,
  validate,
  customerController.createCustomer
);

// GET ALL CUSTOMERS
router.get(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  customerController.getCustomers
);

// GET CUSTOMER BY ID
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  customerController.getCustomerById
);

// UPDATE CUSTOMER
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  customerValidation,
  validate,
  customerController.updateCustomer
);

// DELETE CUSTOMER
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager"),
  customerController.deleteCustomer
);

module.exports = router;