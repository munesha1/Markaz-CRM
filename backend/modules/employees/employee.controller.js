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

    if (error.code === "23505") {
      return res.status(409).json({
        message: "An employee with this email already exists",
      });
    }

    res.status(500).json({
      message: "Failed to create employee",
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
      companyId,
      req.user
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

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    if (error.code === "23505") {
      return res.status(409).json({
        message: "An employee with this email already exists",
      });
    }

    res.status(500).json({
      message: "Failed to update employee",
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

    if (error.code === "23503") {
      return res.status(400).json({
        message: "Cannot delete employee with linked user accounts or dependent records",
      });
    }

    res.status(500).json({
      message: "Failed to delete employee",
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