const employeeModel = require("./employee.model");

// CREATE EMPLOYEE
const createEmployee = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      jobTitle,
      department,
      joiningDate,
      status,
      profileImage,
    } = req.body;

    const companyId = req.user.companyId;

    const employee = await employeeModel.createEmployee(
      firstName,
      lastName,
      email,
      phone,
      jobTitle,
      department,
      joiningDate,
      status,
      profileImage,
      companyId
    );

    res.status(201).json({
      message: "Employee created successfully",
      employee,
    });
  } catch (error) {
    console.error("CREATE EMPLOYEE ERROR:", error);

    res.status(500).json({
      message: "Failed to create employee",
      error: error.message,
    });
  }
};

// GET ALL EMPLOYEES
const getEmployees = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const employees = await employeeModel.getEmployees(companyId);

    res.status(200).json({
      employees,
    });
  } catch (error) {
    console.error("GET EMPLOYEES ERROR:", error);

    res.status(500).json({
      message: "Failed to get employees",
      error: error.message,
    });
  }
};

// GET EMPLOYEE BY ID
const getEmployeeById = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const employee = await employeeModel.getEmployeeById(
      id,
      companyId
    );

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    res.status(200).json({
      employee,
    });
  } catch (error) {
    console.error("GET EMPLOYEE ERROR:", error);

    res.status(500).json({
      message: "Failed to get employee",
      error: error.message,
    });
  }
};

// UPDATE EMPLOYEE
const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      firstName,
      lastName,
      email,
      phone,
      jobTitle,
      department,
      joiningDate,
      status,
      profileImage,
    } = req.body;

    const companyId = req.user.companyId;

    const employee = await employeeModel.updateEmployee(
      id,
      firstName,
      lastName,
      email,
      phone,
      jobTitle,
      department,
      joiningDate,
      status,
      profileImage,
      companyId
    );

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    res.status(200).json({
      message: "Employee updated successfully",
      employee,
    });
  } catch (error) {
    console.error("UPDATE EMPLOYEE ERROR:", error);

    res.status(500).json({
      message: "Failed to update employee",
      error: error.message,
    });
  }
};

// DELETE EMPLOYEE
const deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const employee = await employeeModel.deleteEmployee(
      id,
      companyId
    );

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    res.status(200).json({
      message: "Employee deleted successfully",
      employee,
    });
  } catch (error) {
    console.error("DELETE EMPLOYEE ERROR:", error);

    res.status(500).json({
      message: "Failed to delete employee",
      error: error.message,
    });
  }
};

module.exports = {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
};