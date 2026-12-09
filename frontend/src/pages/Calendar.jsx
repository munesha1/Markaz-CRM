import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../utils/api";

const EVENT_TYPES = ["Meeting", "Call", "Follow-up", "Demo", "Other"];
const EVENT_STATUSES = ["Scheduled", "Completed", "Cancelled"];

function padTwo(num) {
  return String(num).padStart(2, "0");
}

function toDateTimeLocalInput(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    return value;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(
    date.getDate()
  )}T${padTwo(date.getHours())}:${padTwo(date.getMinutes())}`;
}

function toBackendTimestamp(localDateTime) {
  const trimmed = String(localDateTime || "").trim();
  if (!trimmed) return "";
  return trimmed.length === 16 ? `${trimmed}:00` : trimmed;
}

function getDefaultDateTimeRange() {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return {
    startTime: toDateTimeLocalInput(start),
    endTime: toDateTimeLocalInput(end),
  };
}

function createInitialForm() {
  const { startTime, endTime } = getDefaultDateTimeRange();
  return {
    title: "",
    description: "",
    employeeId: "",
    customerId: "",
    startTime,
    endTime,
    eventType: "Meeting",
    status: "Scheduled",
  };
}

function formatDisplayDateTime(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
}

function getStatusBadgeClass(status) {
  switch (status) {
    case "Completed":
      return "bg-emerald-50 text-emerald-700";
    case "Cancelled":
      return "bg-red-50 text-red-700";
    default:
      return "bg-blue-50 text-blue-700";
  }
}

function validateCalendarForm(values) {
  const errors = {};
  const title = values.title.trim();
  const eventType = values.eventType.trim();
  const status = values.status.trim();

  if (!values.employeeId) {
    errors.employeeId = "Employee is required";
  }

  if (!values.customerId) {
    errors.customerId = "Customer is required";
  }

  if (!title) {
    errors.title = "Event title is required";
  } else if (title.length > 150) {
    errors.title = "Title must be 150 characters or fewer";
  }

  const startMs = Date.parse(values.startTime);
  if (!values.startTime || Number.isNaN(startMs)) {
    errors.startTime = "Valid start time is required";
  }

  const endMs = Date.parse(values.endTime);
  if (!values.endTime || Number.isNaN(endMs)) {
    errors.endTime = "Valid end time is required";
  } else if (!Number.isNaN(startMs) && endMs < startMs) {
    errors.endTime = "End time cannot be earlier than start time";
  }

  if (!eventType) {
    errors.eventType = "Event type is required";
  } else if (eventType.length > 30) {
    errors.eventType = "Event type must be 30 characters or fewer";
  }

  if (!status) {
    errors.status = "Status is required";
  } else if (status.length > 20) {
    errors.status = "Status must be 20 characters or fewer";
  }

  return errors;
}

function Calendar() {
  const [events, setEvents] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [formValues, setFormValues] = useState(createInitialForm);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // View modal state
  const [viewingEvent, setViewingEvent] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState("");
  const [viewOpen, setViewOpen] = useState(false);

  // Delete modal state
  const [deletingTarget, setDeletingTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const employeeMap = useMemo(() => {
    const map = new Map();
    for (const emp of employees) {
      map.set(emp.id, `${emp.first_name} ${emp.last_name}`);
    }
    return map;
  }, [employees]);

  const customerMap = useMemo(() => {
    const map = new Map();
    for (const cust of customers) {
      map.set(cust.id, `${cust.first_name} ${cust.last_name}`);
    }
    return map;
  }, [customers]);

  const getEmployeeLabel = (employeeId) => {
    if (!employeeId) return "—";
    return employeeMap.get(employeeId) || `Employee #${employeeId}`;
  };

  const getCustomerLabel = (customerId) => {
    if (!customerId) return "—";
    return customerMap.get(customerId) || `Customer #${customerId}`;
  };

  const eventTypeOptions = useMemo(() => {
    if (formValues.eventType && !EVENT_TYPES.includes(formValues.eventType)) {
      return [...EVENT_TYPES, formValues.eventType];
    }
    return EVENT_TYPES;
  }, [formValues.eventType]);

  const statusOptions = useMemo(() => {
    if (formValues.status && !EVENT_STATUSES.includes(formValues.status)) {
      return [...EVENT_STATUSES, formValues.status];
    }
    return EVENT_STATUSES;
  }, [formValues.status]);

  const fetchCalendarData = async () => {
    setLoading(true);
    setPageError("");
    try {
      const [eventsResult, employeesResult, customersResult] =
        await Promise.allSettled([
          apiRequest("/calendar"),
          apiRequest("/employees"),
          apiRequest("/customers"),
        ]);

      if (eventsResult.status === "rejected") {
        throw eventsResult.reason;
      }

      setEvents(eventsResult.value.events || []);
      if (employeesResult.status === "fulfilled") {
        setEmployees(employeesResult.value.employees || []);
      }
      if (customersResult.status === "fulfilled") {
        setCustomers(customersResult.value.customers || []);
      }
    } catch (err) {
      setPageError(err.message || "Failed to load calendar events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const loadInitialData = async () => {
      try {
        const [eventsResult, employeesResult, customersResult] =
          await Promise.allSettled([
            apiRequest("/calendar"),
            apiRequest("/employees"),
            apiRequest("/customers"),
          ]);

        if (!active) return;

        if (eventsResult.status === "rejected") {
          throw eventsResult.reason;
        }

        setEvents(eventsResult.value.events || []);
        if (employeesResult.status === "fulfilled") {
          setEmployees(employeesResult.value.employees || []);
        }
        if (customersResult.status === "fulfilled") {
          setCustomers(customersResult.value.customers || []);
        }
      } catch (err) {
        if (active) {
          setPageError(err.message || "Failed to load calendar events");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadInitialData();

    return () => {
      active = false;
    };
  }, []);

  const handleFieldChange = (field) => (e) => {
    const value = e.target.value;
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const openCreateModal = () => {
    setEditingEvent(null);
    setFormValues(createInitialForm());
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const openEditModal = (eventItem) => {
    setEditingEvent(eventItem);
    setFormValues({
      title: eventItem.title || "",
      description: eventItem.description || "",
      employeeId: eventItem.employee_id ? String(eventItem.employee_id) : "",
      customerId: eventItem.customer_id ? String(eventItem.customer_id) : "",
      startTime: toDateTimeLocalInput(eventItem.start_time),
      endTime: toDateTimeLocalInput(eventItem.end_time),
      eventType: eventItem.event_type || "Meeting",
      status: eventItem.status || "Scheduled",
    });
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditingEvent(null);
    setFormValues(createInitialForm());
    setFormErrors({});
    setSubmitError("");
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const validationErrors = validateCalendarForm(formValues);
    setFormErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = {
      employeeId: Number(formValues.employeeId),
      customerId: Number(formValues.customerId),
      title: formValues.title.trim(),
      description: formValues.description.trim() || null,
      startTime: toBackendTimestamp(formValues.startTime),
      endTime: toBackendTimestamp(formValues.endTime),
      eventType: formValues.eventType.trim(),
      status: formValues.status.trim(),
    };

    setSubmitting(true);
    try {
      if (editingEvent) {
        const data = await apiRequest(`/calendar/${editingEvent.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setEvents((prev) =>
          prev.map((item) =>
            item.id === editingEvent.id ? data.event : item
          )
        );
        setSuccessMessage(data.message || "Calendar event updated successfully");
      } else {
        const data = await apiRequest("/calendar", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setEvents((prev) => [...prev, data.event]);
        setSuccessMessage(data.message || "Calendar event created successfully");
      }
      setFormOpen(false);
      setEditingEvent(null);
      setFormValues(createInitialForm());
    } catch (err) {
      const firstValidationMsg = err.data?.errors?.[0]?.msg;
      setSubmitError(
        firstValidationMsg || err.message || "Failed to save calendar event"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openViewModal = async (eventId) => {
    setViewOpen(true);
    setViewLoading(true);
    setViewError("");
    setViewingEvent(null);

    try {
      const data = await apiRequest(`/calendar/${eventId}`);
      setViewingEvent(data.event);
    } catch (err) {
      setViewError(err.message || "Failed to load calendar event details");
    } finally {
      setViewLoading(false);
    }
  };

  const closeViewModal = () => {
    setViewOpen(false);
    setViewingEvent(null);
    setViewError("");
  };

  const openDeleteModal = (eventItem) => {
    setDeletingTarget(eventItem);
    setDeleteError("");
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setDeletingTarget(null);
    setDeleteError("");
  };

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return;

    setDeleting(true);
    setDeleteError("");
    try {
      const data = await apiRequest(`/calendar/${deletingTarget.id}`, {
        method: "DELETE",
      });
      setEvents((prev) =>
        prev.filter((item) => item.id !== deletingTarget.id)
      );
      setSuccessMessage(data.message || "Calendar event deleted successfully");
      setDeletingTarget(null);
    } catch (err) {
      setDeleteError(err.message || "Failed to delete calendar event");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Calendar</h1>
          <p className="mt-2 text-sm text-slate-500">
            Schedule and manage customer meetings, calls, and demos.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
        >
          + Schedule Event
        </button>
      </header>

      {successMessage && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            className="ml-4 font-medium text-emerald-800 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {pageError && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{pageError}</span>
          <button
            type="button"
            onClick={fetchCalendarData}
            className="ml-4 rounded-lg bg-red-100 px-3 py-1.5 font-medium text-red-800 transition hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-slate-500 shadow-sm">
          Loading calendar events...
        </div>
      )}

      {!loading && !pageError && events.length === 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
          <p className="text-base font-medium text-slate-700">
            No calendar events found.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Schedule your first meeting or customer follow-up.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            + Schedule Event
          </button>
        </div>
      )}

      {!loading && events.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">Title</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Employee</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Start Time</th>
                  <th className="px-6 py-4">End Time</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((eventItem) => (
                  <tr key={eventItem.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-800">
                        {eventItem.title}
                      </p>
                      {eventItem.description && (
                        <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                          {eventItem.description}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                        {eventItem.event_type || "Meeting"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {getEmployeeLabel(eventItem.employee_id)}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {getCustomerLabel(eventItem.customer_id)}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {formatDisplayDateTime(eventItem.start_time)}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {formatDisplayDateTime(eventItem.end_time)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(
                          eventItem.status
                        )}`}
                      >
                        {eventItem.status || "Scheduled"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openViewModal(eventItem.id)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(eventItem)}
                          className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(eventItem)}
                          className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="my-8 w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-slate-800">
              {editingEvent ? "Edit Calendar Event" : "Schedule Calendar Event"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {editingEvent
                ? `Update details for "${editingEvent.title}"`
                : "Set event details, participants, and time window."}
            </p>

            {submitError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="calendar-title"
                  className="block text-sm font-medium text-slate-700"
                >
                  Title
                </label>
                <input
                  id="calendar-title"
                  type="text"
                  maxLength={150}
                  value={formValues.title}
                  onChange={handleFieldChange("title")}
                  placeholder="e.g. Product Demo Call"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                {formErrors.title && (
                  <p className="mt-1 text-xs text-red-600">
                    {formErrors.title}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="calendar-employee"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Employee
                  </label>
                  <select
                    id="calendar-employee"
                    value={formValues.employeeId}
                    onChange={handleFieldChange("employeeId")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Select employee...</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={String(emp.id)}>
                        {emp.first_name} {emp.last_name}
                      </option>
                    ))}
                  </select>
                  {formErrors.employeeId && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.employeeId}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="calendar-customer"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Customer
                  </label>
                  <select
                    id="calendar-customer"
                    value={formValues.customerId}
                    onChange={handleFieldChange("customerId")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Select customer...</option>
                    {customers.map((cust) => (
                      <option key={cust.id} value={String(cust.id)}>
                        {cust.first_name} {cust.last_name}
                      </option>
                    ))}
                  </select>
                  {formErrors.customerId && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.customerId}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="calendar-start-time"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Start Time
                  </label>
                  <input
                    id="calendar-start-time"
                    type="datetime-local"
                    value={formValues.startTime}
                    onChange={handleFieldChange("startTime")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.startTime && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.startTime}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="calendar-end-time"
                    className="block text-sm font-medium text-slate-700"
                  >
                    End Time
                  </label>
                  <input
                    id="calendar-end-time"
                    type="datetime-local"
                    value={formValues.endTime}
                    onChange={handleFieldChange("endTime")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.endTime && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.endTime}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="calendar-event-type"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Event Type
                  </label>
                  <select
                    id="calendar-event-type"
                    value={formValues.eventType}
                    onChange={handleFieldChange("eventType")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    {eventTypeOptions.map((typeOption) => (
                      <option key={typeOption} value={typeOption}>
                        {typeOption}
                      </option>
                    ))}
                  </select>
                  {formErrors.eventType && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.eventType}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="calendar-status"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Status
                  </label>
                  <select
                    id="calendar-status"
                    value={formValues.status}
                    onChange={handleFieldChange("status")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    {statusOptions.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                  {formErrors.status && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.status}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="calendar-description"
                  className="block text-sm font-medium text-slate-700"
                >
                  Description{" "}
                  <span className="text-xs text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="calendar-description"
                  rows={3}
                  value={formValues.description}
                  onChange={handleFieldChange("description")}
                  placeholder="Agenda or notes..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeFormModal}
                  disabled={submitting}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : editingEvent
                      ? "Save Changes"
                      : "Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-slate-800">Event Details</h2>

            {viewLoading && (
              <p className="mt-4 text-sm text-slate-500">
                Loading event details...
              </p>
            )}

            {viewError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {viewError}
              </div>
            )}

            {!viewLoading && !viewError && viewingEvent && (
              <dl className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Title
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingEvent.title}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Event Type
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingEvent.event_type || "Meeting"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Status
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingEvent.status || "Scheduled"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Employee
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {getEmployeeLabel(viewingEvent.employee_id)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Customer
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {getCustomerLabel(viewingEvent.customer_id)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Start Time
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {formatDisplayDateTime(viewingEvent.start_time)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    End Time
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {formatDisplayDateTime(viewingEvent.end_time)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Description
                  </dt>
                  <dd className="mt-1 whitespace-pre-wrap text-slate-700">
                    {viewingEvent.description || "—"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Created At
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {formatDisplayDateTime(viewingEvent.created_at)}
                  </dd>
                </div>
              </dl>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={closeViewModal}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {deletingTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-slate-800">
              Delete Calendar Event
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-800">
                {deletingTarget.title}
              </span>
              ? This action cannot be undone.
            </p>

            {deleteError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {deleteError}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleting}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Calendar;
