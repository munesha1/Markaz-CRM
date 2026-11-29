const express = require("express");

const employeeController = require("./employee.controller");
const authMiddleware = require("../../middleware/auth.middleware");

const {
  employeeValidation,
  validate,
} = require("../../validators/employee.validator");

const router = express.Router();

// CREATE EMPLOYEE
router.post(
  "/",
  authMiddleware,
  employeeValidation,
  validate,
  employeeController.createEmployee
);

// GET ALL EMPLOYEES
router.get(
  "/",
  authMiddleware,
  employeeController.getEmployees
);

// GET EMPLOYEE BY ID
router.get(
  "/:id",
  authMiddleware,
  employeeController.getEmployeeById
);

// UPDATE EMPLOYEE
router.put(
  "/:id",
  authMiddleware,
  employeeValidation,
  validate,
  employeeController.updateEmployee
);

// DELETE EMPLOYEE
router.delete(
  "/:id",
  authMiddleware,
  employeeController.deleteEmployee
);

module.exports = router;