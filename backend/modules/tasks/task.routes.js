const express = require("express");

const taskController = require("./task.controller");
const authMiddleware = require("../../middleware/auth.middleware");
const roleMiddleware = require("../../middleware/role.middleware");

const {
  taskValidation,
  validate,
} = require("../../validators/task.validator");

const router = express.Router();

// CREATE TASK
router.post(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  taskValidation,
  validate,
  taskController.createTask
);

// GET ALL TASKS
router.get(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  taskController.getTasks
);

// GET TASK BY ID
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  taskController.getTaskById
);

// UPDATE TASK
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  taskValidation,
  validate,
  taskController.updateTask
);

// DELETE TASK
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager"),
  taskController.deleteTask
);

module.exports = router;