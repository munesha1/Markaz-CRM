const express = require("express");

const companyController = require("./company.controller");
const authMiddleware = require("../../middleware/auth.middleware");
const roleMiddleware = require("../../middleware/role.middleware");
const {
  companyAdminRateLimiter,
  companySignupRateLimiter,
} = require("../../middleware/rateLimit.middleware");
const {
  createCompanyAdminValidation,
  registerCompanyValidation,
  validate,
} = require("../../validators/company.validator");

const router = express.Router();

// PUBLIC COMPANY REGISTRATION
router.post(
  "/register",
  companySignupRateLimiter,
  registerCompanyValidation,
  validate,
  companyController.registerCompany
);

// CREATE COMPANY - SUPER ADMIN ONLY
router.post(
  "/",
  authMiddleware,
  roleMiddleware("Super Admin"),
  companyController.createCompany
);

// GET ALL COMPANIES - SUPER ADMIN ONLY
router.get(
  "/",
  authMiddleware,
  roleMiddleware("Super Admin"),
  companyController.getCompanies
);

// GET COMPANY BY ID - SUPER ADMIN ONLY
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("Super Admin"),
  companyController.getCompanyById
);

// UPDATE COMPANY - SUPER ADMIN ONLY
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("Super Admin"),
  companyController.updateCompany
);

// DELETE COMPANY - SUPER ADMIN ONLY
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("Super Admin"),
  companyController.deleteCompany
);

// CREATE COMPANY ADMIN - SUPER ADMIN ONLY
router.post(
  "/:id/admin",
  companyAdminRateLimiter,
  authMiddleware,
  roleMiddleware("Super Admin"),
  createCompanyAdminValidation,
  validate,
  companyController.createCompanyAdmin
);

module.exports = router;