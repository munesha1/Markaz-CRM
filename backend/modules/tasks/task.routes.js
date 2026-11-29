const express = require("express");

const taskController = require("./task.controller");
const authMiddleware = require("../../middleware/auth.middleware");

const {
  taskValidation,
  validate,
} = require("../../validators/task.validator");

const router = express.Router();

// CREATE TASK
router.post(
  "/",
  authMiddleware,
  taskValidation,
  validate,
  taskController.createTask
);

// GET ALL TASKS
router.get(
  "/",
  authMiddleware,
  taskController.getTasks
);

// GET TASK BY ID
router.get(
  "/:id",
  authMiddleware,
  taskController.getTaskById
);

// UPDATE TASK
router.put(
  "/:id",
  authMiddleware,
  taskValidation,
  validate,
  taskController.updateTask
);

// DELETE TASK
router.delete(
  "/:id",
  authMiddleware,
  taskController.deleteTask
);

module.exports = router;