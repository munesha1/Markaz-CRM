import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  jobTitle: "",
  department: "",
  joiningDate: "",
  status: "Active",
  profileImage: "",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatDateInput(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function formatDisplayDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleDateString();
}

function validateEmployeeForm(values) {
  const errors = {};
  const firstName = values.firstName.trim();
  const lastName = values.lastName.trim();
  const email = values.email.trim();
  const phone = values.phone.trim();
  const jobTitle = values.jobTitle.trim();
  const department = values.department.trim();
  const joiningDate = values.joiningDate.trim();

  if (!firstName) {
    errors.firstName = "First name is required";
  } else if (firstName.length > 100) {
    errors.firstName = "First name must be 100 characters or fewer";
  }

  if (!lastName) {
    errors.lastName = "Last name is required";
  } else if (lastName.length > 100) {
    errors.lastName = "Last name must be 100 characters or fewer";
  }

  if (!email) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = "Please enter a valid email address";
  } else if (email.length > 150) {
    errors.email = "Email must be 150 characters or fewer";
  }

  if (!phone) {
    errors.phone = "Phone is required";
  } else if (phone.length > 30) {
    errors.phone = "Phone must be 30 characters or fewer";
  }

  if (!jobTitle) {
    errors.jobTitle = "Job title is required";
  } else if (jobTitle.length > 100) {
    errors.jobTitle = "Job title must be 100 characters or fewer";
  }

  if (!department) {
    errors.department = "Department is required";
  } else if (department.length > 100) {
    errors.department = "Department must be 100 characters or fewer";
  }

  if (!joiningDate) {
    errors.joiningDate = "Joining date is required";
  } else if (Number.isNaN(Date.parse(joiningDate))) {
    errors.joiningDate = "Please enter a valid joining date";
  }

  if (values.status !== "Active" && values.status !== "Inactive") {
    errors.status = "Status must be Active or Inactive";
  }

  return errors;
}

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [formValues, setFormValues] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // View modal state
  const [viewingEmployee, setViewingEmployee] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState("");
  const [viewOpen, setViewOpen] = useState(false);

  // Delete modal state
  const [deletingTarget, setDeletingTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const fetchEmployees = async () => {
    setLoading(true);
    setPageError("");
    try {
      const data = await apiRequest("/employees");
      setEmployees(data.employees || []);
    } catch (err) {
      setPageError(err.message || "Failed to load employees");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const loadInitialEmployees = async () => {
      try {
        const data = await apiRequest("/employees");
        if (active) {
          setEmployees(data.employees || []);
        }
      } catch (err) {
        if (active) {
          setPageError(err.message || "Failed to load employees");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadInitialEmployees();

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
    setEditingEmployee(null);
    setFormValues(INITIAL_FORM);
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const openEditModal = (employee) => {
    setEditingEmployee(employee);
    setFormValues({
      firstName: employee.first_name || "",
      lastName: employee.last_name || "",
      email: employee.email || "",
      phone: employee.phone || "",
      jobTitle: employee.job_title || "",
      department: employee.department || "",
      joiningDate: formatDateInput(employee.joining_date),
      status: employee.status === "Inactive" ? "Inactive" : "Active",
      profileImage: employee.profile_image || "",
    });
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditingEmployee(null);
    setFormValues(INITIAL_FORM);
    setFormErrors({});
    setSubmitError("");
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const validationErrors = validateEmployeeForm(formValues);
    setFormErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = {
      firstName: formValues.firstName.trim(),
      lastName: formValues.lastName.trim(),
      email: formValues.email.trim(),
      phone: formValues.phone.trim(),
      jobTitle: formValues.jobTitle.trim(),
      department: formValues.department.trim(),
      joiningDate: formValues.joiningDate.trim(),
      status: formValues.status,
      profileImage: formValues.profileImage.trim() || null,
    };

    setSubmitting(true);
    try {
      if (editingEmployee) {
        const data = await apiRequest(`/employees/${editingEmployee.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setEmployees((prev) =>
          prev.map((item) =>
            item.id === editingEmployee.id ? data.employee : item
          )
        );
        setSuccessMessage(data.message || "Employee updated successfully");
      } else {
        const data = await apiRequest("/employees", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setEmployees((prev) => [...prev, data.employee]);
        setSuccessMessage(data.message || "Employee created successfully");
      }
      setFormOpen(false);
      setEditingEmployee(null);
      setFormValues(INITIAL_FORM);
    } catch (err) {
      const firstValidationMsg = err.data?.errors?.[0]?.msg;
      setSubmitError(firstValidationMsg || err.message || "Failed to save employee");
    } finally {
      setSubmitting(false);
    }
  };

  const openViewModal = async (employeeId) => {
    setViewOpen(true);
    setViewLoading(true);
    setViewError("");
    setViewingEmployee(null);

    try {
      const data = await apiRequest(`/employees/${employeeId}`);
      setViewingEmployee(data.employee);
    } catch (err) {
      setViewError(err.message || "Failed to load employee details");
    } finally {
      setViewLoading(false);
    }
  };

  const closeViewModal = () => {
    setViewOpen(false);
    setViewingEmployee(null);
    setViewError("");
  };

  const openDeleteModal = (employee) => {
    setDeletingTarget(employee);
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
      const data = await apiRequest(`/employees/${deletingTarget.id}`, {
        method: "DELETE",
      });
      setEmployees((prev) =>
        prev.filter((item) => item.id !== deletingTarget.id)
      );
      setSuccessMessage(data.message || "Employee deleted successfully");
      setDeletingTarget(null);
    } catch (err) {
      setDeleteError(err.message || "Failed to delete employee");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Employees</h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage team members, roles, and departments.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
        >
          + Add Employee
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
            onClick={fetchEmployees}
            className="ml-4 rounded-lg bg-red-100 px-3 py-1.5 font-medium text-red-800 transition hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-slate-500 shadow-sm">
          Loading employees...
        </div>
      )}

      {!loading && !pageError && employees.length === 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
          <p className="text-base font-medium text-slate-700">
            No employees found.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Add your first employee to start building your team directory.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            + Add Employee
          </button>
        </div>
      )}

      {!loading && employees.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Phone</th>
                  <th className="px-6 py-4">Job Title</th>
                  <th className="px-6 py-4">Department</th>
                  <th className="px-6 py-4">Joining Date</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((employee) => {
                  const isActive = employee.status !== "Inactive";
                  return (
                    <tr key={employee.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {employee.first_name} {employee.last_name}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {employee.email}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {employee.phone || "—"}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {employee.job_title || "—"}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {employee.department || "—"}
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {formatDisplayDate(employee.joining_date)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {employee.status || "Active"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openViewModal(employee.id)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(employee)}
                            className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteModal(employee)}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-slate-800">
              {editingEmployee ? "Edit Employee" : "Create Employee"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {editingEmployee
                ? `Update details for ${editingEmployee.first_name} ${editingEmployee.last_name}`
                : "Fill in the new employee details."}
            </p>

            {submitError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="mt-5 space-y-4" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="employee-first-name"
                    className="block text-sm font-medium text-slate-700"
                  >
                    First Name
                  </label>
                  <input
                    id="employee-first-name"
                    type="text"
                    maxLength={100}
                    value={formValues.firstName}
                    onChange={handleFieldChange("firstName")}
                    placeholder="e.g. John"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.firstName && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.firstName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="employee-last-name"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Last Name
                  </label>
                  <input
                    id="employee-last-name"
                    type="text"
                    maxLength={100}
                    value={formValues.lastName}
                    onChange={handleFieldChange("lastName")}
                    placeholder="e.g. Doe"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.lastName && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.lastName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="employee-email"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Email
                  </label>
                  <input
                    id="employee-email"
                    type="email"
                    maxLength={150}
                    value={formValues.email}
                    onChange={handleFieldChange("email")}
                    placeholder="e.g. john@company.com"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.email && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="employee-phone"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Phone
                  </label>
                  <input
                    id="employee-phone"
                    type="text"
                    maxLength={30}
                    value={formValues.phone}
                    onChange={handleFieldChange("phone")}
                    placeholder="e.g. +1 555 0100"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.phone && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="employee-job-title"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Job Title
                  </label>
                  <input
                    id="employee-job-title"
                    type="text"
                    maxLength={100}
                    value={formValues.jobTitle}
                    onChange={handleFieldChange("jobTitle")}
                    placeholder="e.g. Sales Manager"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.jobTitle && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.jobTitle}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="employee-department"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Department
                  </label>
                  <input
                    id="employee-department"
                    type="text"
                    maxLength={100}
                    value={formValues.department}
                    onChange={handleFieldChange("department")}
                    placeholder="e.g. Sales"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.department && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.department}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="employee-joining-date"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Joining Date
                  </label>
                  <input
                    id="employee-joining-date"
                    type="date"
                    value={formValues.joiningDate}
                    onChange={handleFieldChange("joiningDate")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.joiningDate && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.joiningDate}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="employee-status"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Status
                  </label>
                  <select
                    id="employee-status"
                    value={formValues.status}
                    onChange={handleFieldChange("status")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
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
                  htmlFor="employee-profile-image"
                  className="block text-sm font-medium text-slate-700"
                >
                  Profile Image URL <span className="text-xs text-slate-400">(optional)</span>
                </label>
                <input
                  id="employee-profile-image"
                  type="text"
                  value={formValues.profileImage}
                  onChange={handleFieldChange("profileImage")}
                  placeholder="https://..."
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
                    : editingEmployee
                      ? "Save Changes"
                      : "Create Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-slate-800">
              Employee Details
            </h2>

            {viewLoading && (
              <p className="mt-4 text-sm text-slate-500">
                Loading employee details...
              </p>
            )}

            {viewError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {viewError}
              </div>
            )}

            {!viewLoading && !viewError && viewingEmployee && (
              <dl className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Name
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingEmployee.first_name} {viewingEmployee.last_name}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Status
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingEmployee.status || "Active"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Email
                  </dt>
                  <dd className="mt-1 break-all text-slate-700">
                    {viewingEmployee.email}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Phone
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {viewingEmployee.phone || "—"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Joining Date
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {formatDisplayDate(viewingEmployee.joining_date)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Job Title
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {viewingEmployee.job_title || "—"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Department
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {viewingEmployee.department || "—"}
                  </dd>
                </div>
                {viewingEmployee.profile_image && (
                  <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                    <dt className="text-xs font-medium uppercase text-slate-400">
                      Profile Image
                    </dt>
                    <dd className="mt-1 break-all text-slate-700">
                      {viewingEmployee.profile_image}
                    </dd>
                  </div>
                )}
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
              Delete Employee
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-800">
                {deletingTarget.first_name} {deletingTarget.last_name}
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

export default Employees;
