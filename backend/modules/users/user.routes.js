const express = require("express");

const userController = require("./user.controller");
const authMiddleware = require("../../middleware/auth.middleware");
const roleMiddleware = require("../../middleware/role.middleware");

const {
  registerValidation,
  loginValidation,
  validate,
} = require("../../validators/user.validator");

const router = express.Router();

// REGISTER
router.post(
  "/register",
  registerValidation,
  validate,
  userController.registerUser
);

// LOGIN
router.post(
  "/login",
  loginValidation,
  validate,
  userController.loginUser
);

// GET ALL USERS - ADMIN ONLY
router.get(
  "/",
  authMiddleware,
  roleMiddleware("Admin"),
  userController.getUsers
);

module.exports = router;