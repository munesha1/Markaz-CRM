import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

const INITIAL_FORM = { name: "", email: "" };
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCompanyForm({ name, email }) {
  const errors = {};
  const trimmedName = name.trim();
  const trimmedEmail = email.trim();

  if (!trimmedName) {
    errors.name = "Company name is required";
  } else if (trimmedName.length > 100) {
    errors.name = "Company name must be 100 characters or fewer";
  }

  if (!trimmedEmail) {
    errors.email = "Company email is required";
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = "Please enter a valid email address";
  } else if (trimmedEmail.length > 150) {
    errors.email = "Company email must be 150 characters or fewer";
  }

  return errors;
}

function Companies() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [formValues, setFormValues] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // View modal state
  const [viewingCompany, setViewingCompany] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState("");
  const [viewOpen, setViewOpen] = useState(false);

  // Delete modal state
  const [deletingTarget, setDeletingTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const fetchCompanies = async () => {
    setLoading(true);
    setPageError("");
    try {
      const data = await apiRequest("/companies");
      setCompanies(data.companies || []);
    } catch (err) {
      setPageError(err.message || "Failed to load companies");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const loadInitialCompanies = async () => {
      try {
        const data = await apiRequest("/companies");
        if (active) {
          setCompanies(data.companies || []);
        }
      } catch (err) {
        if (active) {
          setPageError(err.message || "Failed to load companies");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadInitialCompanies();

    return () => {
      active = false;
    };
  }, []);

  const openCreateModal = () => {
    setEditingCompany(null);
    setFormValues(INITIAL_FORM);
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const openEditModal = (company) => {
    setEditingCompany(company);
    setFormValues({ name: company.name || "", email: company.email || "" });
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditingCompany(null);
    setFormValues(INITIAL_FORM);
    setFormErrors({});
    setSubmitError("");
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const validationErrors = validateCompanyForm(formValues);
    setFormErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = {
      name: formValues.name.trim(),
      email: formValues.email.trim(),
    };

    setSubmitting(true);
    try {
      if (editingCompany) {
        const data = await apiRequest(`/companies/${editingCompany.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setCompanies((prev) =>
          prev.map((item) =>
            item.id === editingCompany.id ? data.company : item
          )
        );
        setSuccessMessage(data.message || "Company updated successfully");
      } else {
        const data = await apiRequest("/companies", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setCompanies((prev) => [...prev, data.company]);
        setSuccessMessage(data.message || "Company created successfully");
      }
      setFormOpen(false);
      setEditingCompany(null);
      setFormValues(INITIAL_FORM);
    } catch (err) {
      setSubmitError(err.message || "Failed to save company");
    } finally {
      setSubmitting(false);
    }
  };

  const openViewModal = async (companyId) => {
    setViewOpen(true);
    setViewLoading(true);
    setViewError("");
    setViewingCompany(null);

    try {
      const data = await apiRequest(`/companies/${companyId}`);
      setViewingCompany(data.company);
    } catch (err) {
      setViewError(err.message || "Failed to load company details");
    } finally {
      setViewLoading(false);
    }
  };

  const closeViewModal = () => {
    setViewOpen(false);
    setViewingCompany(null);
    setViewError("");
  };

  const openDeleteModal = (company) => {
    setDeletingTarget(company);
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
      const data = await apiRequest(`/companies/${deletingTarget.id}`, {
        method: "DELETE",
      });
      setCompanies((prev) =>
        prev.filter((item) => item.id !== deletingTarget.id)
      );
      setSuccessMessage(data.message || "Company deleted successfully");
      setDeletingTarget(null);
    } catch (err) {
      setDeleteError(err.message || "Failed to delete company");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Companies</h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage tenant companies across the CRM platform.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
        >
          + Add Company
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
            onClick={fetchCompanies}
            className="ml-4 rounded-lg bg-red-100 px-3 py-1.5 font-medium text-red-800 transition hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-slate-500 shadow-sm">
          Loading companies...
        </div>
      )}

      {!loading && !pageError && companies.length === 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
          <p className="text-base font-medium text-slate-700">
            No companies found.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Create your first company to get started.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            + Add Company
          </button>
        </div>
      )}

      {!loading && companies.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">ID</th>
                  <th className="px-6 py-4">Company Name</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Created</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companies.map((company) => (
                  <tr key={company.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-medium text-slate-600">
                      #{company.id}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-800">
                      {company.name}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {company.email}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {company.created_at
                        ? new Date(company.created_at).toLocaleString()
                        : "—"}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openViewModal(company.id)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(company)}
                          className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(company)}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-slate-800">
              {editingCompany ? "Edit Company" : "Create Company"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {editingCompany
                ? `Update details for ${editingCompany.name}`
                : "Enter the new tenant company details."}
            </p>

            {submitError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="company-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Company Name
                </label>
                <input
                  id="company-name"
                  type="text"
                  maxLength={100}
                  value={formValues.name}
                  onChange={(e) => {
                    setFormValues((prev) => ({ ...prev, name: e.target.value }));
                    if (formErrors.name) {
                      setFormErrors((prev) => ({ ...prev, name: "" }));
                    }
                  }}
                  placeholder="e.g. Acme Corporation"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                {formErrors.name && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.name}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="company-email"
                  className="block text-sm font-medium text-slate-700"
                >
                  Company Email
                </label>
                <input
                  id="company-email"
                  type="email"
                  maxLength={150}
                  value={formValues.email}
                  onChange={(e) => {
                    setFormValues((prev) => ({ ...prev, email: e.target.value }));
                    if (formErrors.email) {
                      setFormErrors((prev) => ({ ...prev, email: "" }));
                    }
                  }}
                  placeholder="e.g. contact@acme.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                {formErrors.email && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.email}</p>
                )}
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
                    : editingCompany
                      ? "Save Changes"
                      : "Create Company"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-slate-800">
              Company Details
            </h2>

            {viewLoading && (
              <p className="mt-4 text-sm text-slate-500">
                Loading company details...
              </p>
            )}

            {viewError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {viewError}
              </div>
            )}

            {!viewLoading && !viewError && viewingCompany && (
              <dl className="mt-5 space-y-3 text-sm">
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    ID
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    #{viewingCompany.id}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Company Name
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingCompany.name}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Email
                  </dt>
                  <dd className="mt-1 break-all text-slate-700">
                    {viewingCompany.email}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Created At
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {viewingCompany.created_at
                      ? new Date(viewingCompany.created_at).toLocaleString()
                      : "—"}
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
              Delete Company
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-800">
                {deletingTarget.name}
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

export default Companies;
