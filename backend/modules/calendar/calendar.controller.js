const calendarModel = require("./calendar.model");

// CREATE EVENT
const createCalendarEvent = async (req, res) => {
  try {
    const {
      employeeId,
      customerId,
      title,
      description,
      startTime,
      endTime,
      eventType,
      status,
    } = req.body;

    const companyId = req.user.companyId;

    const event = await calendarModel.createCalendarEvent(
      companyId,
      employeeId,
      customerId,
      title,
      description,
      startTime,
      endTime,
      eventType,
      status
    );

    res.status(201).json({
      message: "Calendar event created successfully",
      event,
    });
  } catch (error) {
    console.error("CREATE CALENDAR EVENT ERROR:", error);

    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({
      message: statusCode >= 500 ? "Failed to create calendar event" : error.message,
    });
  }
};

// GET ALL EVENTS
const getCalendarEvents = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const events = await calendarModel.getCalendarEvents(companyId);

    res.status(200).json({
      events,
    });
  } catch (error) {
    console.error("GET CALENDAR EVENTS ERROR:", error);

    res.status(500).json({
      message: "Failed to get calendar events",
    });
  }
};

// GET EVENT BY ID
const getCalendarEventById = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const event = await calendarModel.getCalendarEventById(
      id,
      companyId
    );

    if (!event) {
      return res.status(404).json({
        message: "Calendar event not found",
      });
    }

    res.status(200).json({
      event,
    });
  } catch (error) {
    console.error("GET CALENDAR EVENT ERROR:", error);

    res.status(500).json({
      message: "Failed to get calendar event",
    });
  }
};

// UPDATE EVENT
const updateCalendarEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      employeeId,
      customerId,
      title,
      description,
      startTime,
      endTime,
      eventType,
      status,
    } = req.body;

    const companyId = req.user.companyId;

    const event = await calendarModel.updateCalendarEvent(
      id,
      companyId,
      employeeId,
      customerId,
      title,
      description,
      startTime,
      endTime,
      eventType,
      status
    );

    if (!event) {
      return res.status(404).json({
        message: "Calendar event not found",
      });
    }

    res.status(200).json({
      message: "Calendar event updated successfully",
      event,
    });
  } catch (error) {
    console.error("UPDATE CALENDAR EVENT ERROR:", error);

    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({
      message: statusCode >= 500 ? "Failed to update calendar event" : error.message,
    });
  }
};

// DELETE EVENT
const deleteCalendarEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const event = await calendarModel.deleteCalendarEvent(
      id,
      companyId
    );

    if (!event) {
      return res.status(404).json({
        message: "Calendar event not found",
      });
    }

    res.status(200).json({
      message: "Calendar event deleted successfully",
      event,
    });
  } catch (error) {
    console.error("DELETE CALENDAR EVENT ERROR:", error);

    res.status(500).json({
      message: "Failed to delete calendar event",
    });
  }
};

module.exports = {
  createCalendarEvent,
  getCalendarEvents,
  getCalendarEventById,
  updateCalendarEvent,
  deleteCalendarEvent,
};