const express = require("express");

const customerController = require("./customer.controller");
const authMiddleware = require("../../middleware/auth.middleware");

const {
  customerValidation,
  validate,
} = require("../../validators/customer.validator");

const router = express.Router();

// CREATE CUSTOMER
router.post(
  "/",
  authMiddleware,
  customerValidation,
  validate,
  customerController.createCustomer
);

// GET ALL CUSTOMERS
router.get(
  "/",
  authMiddleware,
  customerController.getCustomers
);

// GET CUSTOMER BY ID
router.get(
  "/:id",
  authMiddleware,
  customerController.getCustomerById
);

// UPDATE CUSTOMER
router.put(
  "/:id",
  authMiddleware,
  customerValidation,
  validate,
  customerController.updateCustomer
);

// DELETE CUSTOMER
router.delete(
  "/:id",
  authMiddleware,
  customerController.deleteCustomer
);

module.exports = router;