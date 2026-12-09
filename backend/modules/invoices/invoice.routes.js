const express = require("express");

const invoiceController = require("./invoice.controller");
const authMiddleware = require("../../middleware/auth.middleware");
const roleMiddleware = require("../../middleware/role.middleware");

const {
  invoiceValidation,
  validate,
} = require("../../validators/invoice.validator");

const router = express.Router();

// CREATE INVOICE
router.post(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager"),
  invoiceValidation,
  validate,
  invoiceController.createInvoice
);

// GET ALL INVOICES
router.get(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  invoiceController.getInvoices
);

// GET INVOICE BY ID
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  invoiceController.getInvoiceById
);

// UPDATE INVOICE
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager"),
  invoiceValidation,
  validate,
  invoiceController.updateInvoice
);

// DELETE INVOICE
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin"),
  invoiceController.deleteInvoice
);

module.exports = router;