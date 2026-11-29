const express = require("express");

const invoiceController = require("./invoice.controller");
const authMiddleware = require("../../middleware/auth.middleware");

const {
  invoiceValidation,
  validate,
} = require("../../validators/invoice.validator");

const router = express.Router();

// CREATE INVOICE
router.post(
  "/",
  authMiddleware,
  invoiceValidation,
  validate,
  invoiceController.createInvoice
);

// GET ALL INVOICES
router.get(
  "/",
  authMiddleware,
  invoiceController.getInvoices
);

// GET INVOICE BY ID
router.get(
  "/:id",
  authMiddleware,
  invoiceController.getInvoiceById
);

// UPDATE INVOICE
router.put(
  "/:id",
  authMiddleware,
  invoiceValidation,
  validate,
  invoiceController.updateInvoice
);

// DELETE INVOICE
router.delete(
  "/:id",
  authMiddleware,
  invoiceController.deleteInvoice
);

module.exports = router;