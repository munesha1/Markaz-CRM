const taskModel = require("./task.model");

// CREATE TASK
const createTask = async (req, res) => {
  try {
    const {
      assignedEmployeeId,
      customerId,
      title,
      description,
      dueDate,
      priority,
      status,
    } = req.body;

    const companyId = req.user.companyId;

    const task = await taskModel.createTask(
      companyId,
      assignedEmployeeId,
      customerId,
      title,
      description,
      dueDate,
      priority,
      status
    );

    res.status(201).json({
      message: "Task created successfully",
      task,
    });
  } catch (error) {
    console.error("CREATE TASK ERROR:", error);

    res.status(error.statusCode || 500).json({
      message: error.message || "Failed to create task",
    });
  }
};

// GET ALL TASKS
const getTasks = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const tasks = await taskModel.getTasks(companyId);

    res.status(200).json({
      tasks,
    });
  } catch (error) {
    console.error("GET TASKS ERROR:", error);

    res.status(500).json({
      message: "Failed to get tasks",
      error: error.message,
    });
  }
};

// GET TASK BY ID
const getTaskById = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const task = await taskModel.getTaskById(id, companyId);

    if (!task) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    res.status(200).json({
      task,
    });
  } catch (error) {
    console.error("GET TASK ERROR:", error);

    res.status(500).json({
      message: "Failed to get task",
      error: error.message,
    });
  }
};

// UPDATE TASK
const updateTask = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      assignedEmployeeId,
      customerId,
      title,
      description,
      dueDate,
      priority,
      status,
    } = req.body;

    const companyId = req.user.companyId;

    const task = await taskModel.updateTask(
      id,
      companyId,
      assignedEmployeeId,
      customerId,
      title,
      description,
      dueDate,
      priority,
      status
    );

    if (!task) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    res.status(200).json({
      message: "Task updated successfully",
      task,
    });
  } catch (error) {
    console.error("UPDATE TASK ERROR:", error);

    res.status(error.statusCode || 500).json({
      message: error.message || "Failed to update task",
    });
  }
};

// DELETE TASK
const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const task = await taskModel.deleteTask(id, companyId);

    if (!task) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    res.status(200).json({
      message: "Task deleted successfully",
      task,
    });
  } catch (error) {
    console.error("DELETE TASK ERROR:", error);

    res.status(500).json({
      message: "Failed to delete task",
      error: error.message,
    });
  }
};

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
};

