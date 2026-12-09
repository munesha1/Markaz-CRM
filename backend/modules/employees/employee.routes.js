const express = require("express");

const employeeController = require("./employee.controller");
const authMiddleware = require("../../middleware/auth.middleware");
const roleMiddleware = require("../../middleware/role.middleware");

const {
  employeeValidation,
  validate,
} = require("../../validators/employee.validator");

const router = express.Router();

// CREATE EMPLOYEE
router.post(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager"),
  employeeValidation,
  validate,
  employeeController.createEmployee
);

// GET ALL EMPLOYEES
router.get(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  employeeController.getEmployees
);

// GET EMPLOYEE BY ID
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  employeeController.getEmployeeById
);

// UPDATE EMPLOYEE
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager"),
  employeeValidation,
  validate,
  employeeController.updateEmployee
);

// DELETE EMPLOYEE
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin"),
  employeeController.deleteEmployee
);

module.exports = router;