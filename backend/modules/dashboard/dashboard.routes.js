const express = require("express");

const dashboardController = require("./dashboard.controller");
const authMiddleware = require("../../middleware/auth.middleware");

const router = express.Router();

router.get(
  "/",
  authMiddleware,
  dashboardController.getDashboardSummary
);

module.exports = router;