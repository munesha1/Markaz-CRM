const express = require("express");

const userController = require("./user.controller");
const authMiddleware = require("../../middleware/auth.middleware");
const roleMiddleware = require("../../middleware/role.middleware");
const {
  loginRateLimiter,
  registerRateLimiter,
  changePasswordRateLimiter,
} = require("../../middleware/rateLimit.middleware");

const {
  registerValidation,
  loginValidation,
  changePasswordValidation,
  validate,
} = require("../../validators/user.validator");

const router = express.Router();

// REGISTER - COMPANY ADMIN ONLY
router.post(
  "/register",
  registerRateLimiter,
  authMiddleware,
  roleMiddleware("Admin"),
  registerValidation,
  validate,
  userController.registerUser
);

// LOGIN
router.post(
  "/login",
  loginRateLimiter,
  loginValidation,
  validate,
  userController.loginUser
);

// CHANGE PASSWORD - AUTHENTICATED SELF-SERVICE ONLY
router.post(
  "/change-password",
  changePasswordRateLimiter,
  authMiddleware,
  roleMiddleware("Super Admin", "Admin", "Manager", "Employee"),
  changePasswordValidation,
  validate,
  userController.changePassword
);

// GET ALL USERS - ADMIN OR SUPER ADMIN (TENANT SCOPED)
router.get(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Super Admin"),
  userController.getUsers
);

module.exports = router;