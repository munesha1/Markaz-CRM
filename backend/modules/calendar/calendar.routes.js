const express = require("express");

const calendarController = require("./calendar.controller");
const authMiddleware = require("../../middleware/auth.middleware");

const {
  calendarValidation,
  validate,
} = require("../../validators/calendar.validator");

const router = express.Router();

// CREATE EVENT
router.post(
  "/",
  authMiddleware,
  calendarValidation,
  validate,
  calendarController.createCalendarEvent
);

// GET ALL EVENTS
router.get(
  "/",
  authMiddleware,
  calendarController.getCalendarEvents
);

// GET EVENT BY ID
router.get(
  "/:id",
  authMiddleware,
  calendarController.getCalendarEventById
);

// UPDATE EVENT
router.put(
  "/:id",
  authMiddleware,
  calendarValidation,
  validate,
  calendarController.updateCalendarEvent
);

// DELETE EVENT
router.delete(
  "/:id",
  authMiddleware,
  calendarController.deleteCalendarEvent
);

module.exports = router;