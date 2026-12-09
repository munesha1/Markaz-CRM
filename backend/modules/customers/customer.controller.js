const customerModel = require("./customer.model");

// CREATE CUSTOMER
const createCustomer = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      assignedEmployeeId,
    } = req.body;

    const companyId = req.user.companyId;

    const customer = await customerModel.createCustomer(
      firstName,
      lastName,
      email,
      phone,
      companyId,
      assignedEmployeeId
    );

    res.status(201).json({
      message: "Customer created successfully",
      customer,
    });
  } catch (error) {
    console.error("CREATE CUSTOMER ERROR:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "A customer with this email already exists",
      });
    }

    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({
      message: statusCode >= 500 ? "Failed to create customer" : error.message,
    });
  }
};

// GET ALL CUSTOMERS
const getCustomers = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const customers = await customerModel.getCustomers(companyId);

    res.status(200).json({
      customers,
    });
  } catch (error) {
    console.error("GET CUSTOMERS ERROR:", error);

    res.status(500).json({
      message: "Failed to get customers",
    });
  }
};

// GET CUSTOMER BY ID
const getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const customer = await customerModel.getCustomerById(
      id,
      companyId
    );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    res.status(200).json({
      customer,
    });
  } catch (error) {
    console.error("GET CUSTOMER ERROR:", error);

    res.status(500).json({
      message: "Failed to get customer",
    });
  }
};

// UPDATE CUSTOMER
const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      firstName,
      lastName,
      email,
      phone,
      assignedEmployeeId,
    } = req.body;

    const companyId = req.user.companyId;

    const customer = await customerModel.updateCustomer(
      id,
      firstName,
      lastName,
      email,
      phone,
      companyId,
      assignedEmployeeId
    );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    res.status(200).json({
      message: "Customer updated successfully",
      customer,
    });
  } catch (error) {
    console.error("UPDATE CUSTOMER ERROR:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "A customer with this email already exists",
      });
    }

    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({
      message: statusCode >= 500 ? "Failed to update customer" : error.message,
    });
  }
};

// DELETE CUSTOMER
const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const customer = await customerModel.deleteCustomer(
      id,
      companyId
    );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    res.status(200).json({
      message: "Customer deleted successfully",
      customer,
    });
  } catch (error) {
    console.error("DELETE CUSTOMER ERROR:", error);

    res.status(500).json({
      message: "Failed to delete customer",
    });
  }
};

module.exports = {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
};