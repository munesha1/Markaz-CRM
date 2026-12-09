const express = require("express");

const calendarController = require("./calendar.controller");
const authMiddleware = require("../../middleware/auth.middleware");
const roleMiddleware = require("../../middleware/role.middleware");

const {
  calendarValidation,
  validate,
} = require("../../validators/calendar.validator");

const router = express.Router();

// CREATE EVENT
router.post(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  calendarValidation,
  validate,
  calendarController.createCalendarEvent
);

// GET ALL EVENTS
router.get(
  "/",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  calendarController.getCalendarEvents
);

// GET EVENT BY ID
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  calendarController.getCalendarEventById
);

// UPDATE EVENT
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager", "Employee"),
  calendarValidation,
  validate,
  calendarController.updateCalendarEvent
);

// DELETE EVENT
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("Admin", "Manager"),
  calendarController.deleteCalendarEvent
);

module.exports = router;