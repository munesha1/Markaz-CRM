const invoiceModel = require("./invoice.model");

// CREATE INVOICE
const createInvoice = async (req, res) => {
  try {
    const {
      customerId,
      orderId,
      invoiceNumber,
      invoiceDate,
      dueDate,
      status,
      totalAmount,
    } = req.body;

    const companyId = req.user.companyId;

    const invoice = await invoiceModel.createInvoice(
      companyId,
      customerId,
      orderId,
      invoiceNumber,
      invoiceDate,
      dueDate,
      status,
      totalAmount
    );

    res.status(201).json({
      message: "Invoice created successfully",
      invoice,
    });
  } catch (error) {
    console.error("CREATE INVOICE ERROR:", error);

    res.status(error.statusCode || 500).json({
      message: error.message || "Failed to create invoice",
    });
  }
};

// GET ALL INVOICES
const getInvoices = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const invoices = await invoiceModel.getInvoices(companyId);

    res.status(200).json({
      invoices,
    });
  } catch (error) {
    console.error("GET INVOICES ERROR:", error);

    res.status(500).json({
      message: "Failed to get invoices",
      error: error.message,
    });
  }
};

// GET INVOICE BY ID
const getInvoiceById = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const invoice = await invoiceModel.getInvoiceById(
      id,
      companyId
    );

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice not found",
      });
    }

    res.status(200).json({
      invoice,
    });
  } catch (error) {
    console.error("GET INVOICE ERROR:", error);

    res.status(500).json({
      message: "Failed to get invoice",
      error: error.message,
    });
  }
};

// UPDATE INVOICE
const updateInvoice = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      customerId,
      orderId,
      invoiceNumber,
      invoiceDate,
      dueDate,
      status,
      totalAmount,
    } = req.body;

    const companyId = req.user.companyId;

    const invoice = await invoiceModel.updateInvoice(
      id,
      companyId,
      customerId,
      orderId,
      invoiceNumber,
      invoiceDate,
      dueDate,
      status,
      totalAmount
    );

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice not found",
      });
    }

    res.status(200).json({
      message: "Invoice updated successfully",
      invoice,
    });
  } catch (error) {
    console.error("UPDATE INVOICE ERROR:", error);

    res.status(error.statusCode || 500).json({
      message: error.message || "Failed to update invoice",
    });
  }
};

// DELETE INVOICE
const deleteInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const invoice = await invoiceModel.deleteInvoice(
      id,
      companyId
    );

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice not found",
      });
    }

    res.status(200).json({
      message: "Invoice deleted successfully",
      invoice,
    });
  } catch (error) {
    console.error("DELETE INVOICE ERROR:", error);

    res.status(500).json({
      message: "Failed to delete invoice",
      error: error.message,
    });
  }
};

module.exports = {
  createInvoice,
  getInvoices,
  getInvoiceById,
  updateInvoice,
  deleteInvoice,
};