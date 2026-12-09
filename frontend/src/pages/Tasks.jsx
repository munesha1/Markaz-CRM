import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../utils/api";

const TASK_PRIORITIES = ["Low", "Medium", "High"];
const TASK_STATUSES = ["Pending", "In Progress", "Completed"];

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

function getDefaultDueDate() {
  const due = new Date();
  due.setDate(due.getDate() + 1);
  due.setHours(17, 0, 0, 0);
  return toDateTimeLocalInput(due);
}

function createInitialForm() {
  return {
    title: "",
    description: "",
    assignedEmployeeId: "",
    customerId: "",
    dueDate: getDefaultDueDate(),
    priority: "Medium",
    status: "Pending",
  };
}

function formatDisplayDateTime(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
}

function getPriorityBadgeClass(priority) {
  switch (priority) {
    case "High":
      return "bg-red-50 text-red-700";
    case "Low":
      return "bg-slate-100 text-slate-600";
    default:
      return "bg-amber-50 text-amber-700";
  }
}

function getStatusBadgeClass(status) {
  switch (status) {
    case "Completed":
      return "bg-emerald-50 text-emerald-700";
    case "In Progress":
      return "bg-blue-50 text-blue-700";
    default:
      return "bg-amber-50 text-amber-700";
  }
}

function validateTaskForm(values) {
  const errors = {};
  const title = values.title.trim();
  const priority = values.priority.trim();
  const status = values.status.trim();

  if (!values.assignedEmployeeId) {
    errors.assignedEmployeeId = "Assigned employee is required";
  }

  if (!values.customerId) {
    errors.customerId = "Customer is required";
  }

  if (!title) {
    errors.title = "Task title is required";
  } else if (title.length > 150) {
    errors.title = "Title must be 150 characters or fewer";
  }

  if (!values.dueDate || Number.isNaN(Date.parse(values.dueDate))) {
    errors.dueDate = "Valid due date and time is required";
  }

  if (!priority) {
    errors.priority = "Priority is required";
  } else if (priority.length > 20) {
    errors.priority = "Priority must be 20 characters or fewer";
  }

  if (!status) {
    errors.status = "Status is required";
  } else if (status.length > 20) {
    errors.status = "Status must be 20 characters or fewer";
  }

  return errors;
}

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [formValues, setFormValues] = useState(createInitialForm);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // View modal state
  const [viewingTask, setViewingTask] = useState(null);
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

  const priorityOptions = useMemo(() => {
    if (formValues.priority && !TASK_PRIORITIES.includes(formValues.priority)) {
      return [...TASK_PRIORITIES, formValues.priority];
    }
    return TASK_PRIORITIES;
  }, [formValues.priority]);

  const statusOptions = useMemo(() => {
    if (formValues.status && !TASK_STATUSES.includes(formValues.status)) {
      return [...TASK_STATUSES, formValues.status];
    }
    return TASK_STATUSES;
  }, [formValues.status]);

  const fetchTasksData = async () => {
    setLoading(true);
    setPageError("");
    try {
      const [tasksResult, employeesResult, customersResult] =
        await Promise.allSettled([
          apiRequest("/tasks"),
          apiRequest("/employees"),
          apiRequest("/customers"),
        ]);

      if (tasksResult.status === "rejected") {
        throw tasksResult.reason;
      }

      setTasks(tasksResult.value.tasks || []);
      if (employeesResult.status === "fulfilled") {
        setEmployees(employeesResult.value.employees || []);
      }
      if (customersResult.status === "fulfilled") {
        setCustomers(customersResult.value.customers || []);
      }
    } catch (err) {
      setPageError(err.message || "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const loadInitialData = async () => {
      try {
        const [tasksResult, employeesResult, customersResult] =
          await Promise.allSettled([
            apiRequest("/tasks"),
            apiRequest("/employees"),
            apiRequest("/customers"),
          ]);

        if (!active) return;

        if (tasksResult.status === "rejected") {
          throw tasksResult.reason;
        }

        setTasks(tasksResult.value.tasks || []);
        if (employeesResult.status === "fulfilled") {
          setEmployees(employeesResult.value.employees || []);
        }
        if (customersResult.status === "fulfilled") {
          setCustomers(customersResult.value.customers || []);
        }
      } catch (err) {
        if (active) {
          setPageError(err.message || "Failed to load tasks");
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
    setEditingTask(null);
    setFormValues(createInitialForm());
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setFormValues({
      title: task.title || "",
      description: task.description || "",
      assignedEmployeeId: task.assigned_employee_id
        ? String(task.assigned_employee_id)
        : "",
      customerId: task.customer_id ? String(task.customer_id) : "",
      dueDate: toDateTimeLocalInput(task.due_date),
      priority: task.priority || "Medium",
      status: task.status || "Pending",
    });
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditingTask(null);
    setFormValues(createInitialForm());
    setFormErrors({});
    setSubmitError("");
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const validationErrors = validateTaskForm(formValues);
    setFormErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = {
      assignedEmployeeId: Number(formValues.assignedEmployeeId),
      customerId: Number(formValues.customerId),
      title: formValues.title.trim(),
      description: formValues.description.trim() || null,
      dueDate: toBackendTimestamp(formValues.dueDate),
      priority: formValues.priority.trim(),
      status: formValues.status.trim(),
    };

    setSubmitting(true);
    try {
      if (editingTask) {
        const data = await apiRequest(`/tasks/${editingTask.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setTasks((prev) =>
          prev.map((item) => (item.id === editingTask.id ? data.task : item))
        );
        setSuccessMessage(data.message || "Task updated successfully");
      } else {
        const data = await apiRequest("/tasks", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setTasks((prev) => [...prev, data.task]);
        setSuccessMessage(data.message || "Task created successfully");
      }
      setFormOpen(false);
      setEditingTask(null);
      setFormValues(createInitialForm());
    } catch (err) {
      const firstValidationMsg = err.data?.errors?.[0]?.msg;
      setSubmitError(firstValidationMsg || err.message || "Failed to save task");
    } finally {
      setSubmitting(false);
    }
  };

  const openViewModal = async (taskId) => {
    setViewOpen(true);
    setViewLoading(true);
    setViewError("");
    setViewingTask(null);

    try {
      const data = await apiRequest(`/tasks/${taskId}`);
      setViewingTask(data.task);
    } catch (err) {
      setViewError(err.message || "Failed to load task details");
    } finally {
      setViewLoading(false);
    }
  };

  const closeViewModal = () => {
    setViewOpen(false);
    setViewingTask(null);
    setViewError("");
  };

  const openDeleteModal = (task) => {
    setDeletingTarget(task);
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
      const data = await apiRequest(`/tasks/${deletingTarget.id}`, {
        method: "DELETE",
      });
      setTasks((prev) =>
        prev.filter((item) => item.id !== deletingTarget.id)
      );
      setSuccessMessage(data.message || "Task deleted successfully");
      setDeletingTarget(null);
    } catch (err) {
      setDeleteError(err.message || "Failed to delete task");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Tasks</h1>
          <p className="mt-2 text-sm text-slate-500">
            Assign follow-ups, track priorities, and manage deadlines.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
        >
          + Add Task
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
            onClick={fetchTasksData}
            className="ml-4 rounded-lg bg-red-100 px-3 py-1.5 font-medium text-red-800 transition hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-slate-500 shadow-sm">
          Loading tasks...
        </div>
      )}

      {!loading && !pageError && tasks.length === 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
          <p className="text-base font-medium text-slate-700">
            No tasks found.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Create your first task to assign work and track progress.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            + Add Task
          </button>
        </div>
      )}

      {!loading && tasks.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">Title</th>
                  <th className="px-6 py-4">Assigned To</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Due Date</th>
                  <th className="px-6 py-4">Priority</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => (
                  <tr key={task.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-800">
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                          {task.description}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {getEmployeeLabel(task.assigned_employee_id)}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {getCustomerLabel(task.customer_id)}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {formatDisplayDateTime(task.due_date)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getPriorityBadgeClass(
                          task.priority
                        )}`}
                      >
                        {task.priority || "Medium"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(
                          task.status
                        )}`}
                      >
                        {task.status || "Pending"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openViewModal(task.id)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(task)}
                          className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(task)}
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
              {editingTask ? "Edit Task" : "Create Task"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {editingTask
                ? `Update details for "${editingTask.title}"`
                : "Assign a task to an employee and link a customer."}
            </p>

            {submitError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="task-title"
                  className="block text-sm font-medium text-slate-700"
                >
                  Title
                </label>
                <input
                  id="task-title"
                  type="text"
                  maxLength={150}
                  value={formValues.title}
                  onChange={handleFieldChange("title")}
                  placeholder="e.g. Follow up on proposal"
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
                    htmlFor="task-employee"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Assigned Employee
                  </label>
                  <select
                    id="task-employee"
                    value={formValues.assignedEmployeeId}
                    onChange={handleFieldChange("assignedEmployeeId")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Select employee...</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={String(emp.id)}>
                        {emp.first_name} {emp.last_name}
                      </option>
                    ))}
                  </select>
                  {formErrors.assignedEmployeeId && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.assignedEmployeeId}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="task-customer"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Customer
                  </label>
                  <select
                    id="task-customer"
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

                <div className="sm:col-span-2">
                  <label
                    htmlFor="task-due-date"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Due Date &amp; Time
                  </label>
                  <input
                    id="task-due-date"
                    type="datetime-local"
                    value={formValues.dueDate}
                    onChange={handleFieldChange("dueDate")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.dueDate && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.dueDate}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="task-priority"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Priority
                  </label>
                  <select
                    id="task-priority"
                    value={formValues.priority}
                    onChange={handleFieldChange("priority")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    {priorityOptions.map((priorityOption) => (
                      <option key={priorityOption} value={priorityOption}>
                        {priorityOption}
                      </option>
                    ))}
                  </select>
                  {formErrors.priority && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.priority}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="task-status"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Status
                  </label>
                  <select
                    id="task-status"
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
                  htmlFor="task-description"
                  className="block text-sm font-medium text-slate-700"
                >
                  Description{" "}
                  <span className="text-xs text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="task-description"
                  rows={3}
                  value={formValues.description}
                  onChange={handleFieldChange("description")}
                  placeholder="Task instructions or notes..."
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
                    : editingTask
                      ? "Save Changes"
                      : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-slate-800">Task Details</h2>

            {viewLoading && (
              <p className="mt-4 text-sm text-slate-500">
                Loading task details...
              </p>
            )}

            {viewError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {viewError}
              </div>
            )}

            {!viewLoading && !viewError && viewingTask && (
              <dl className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Title
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingTask.title}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Priority
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingTask.priority || "Medium"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Status
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingTask.status || "Pending"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Assigned Employee
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {getEmployeeLabel(viewingTask.assigned_employee_id)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Customer
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {getCustomerLabel(viewingTask.customer_id)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Due Date
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {formatDisplayDateTime(viewingTask.due_date)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Created At
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {formatDisplayDateTime(viewingTask.created_at)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Description
                  </dt>
                  <dd className="mt-1 whitespace-pre-wrap text-slate-700">
                    {viewingTask.description || "—"}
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
            <h2 className="text-xl font-bold text-slate-800">Delete Task</h2>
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

export default Tasks;
