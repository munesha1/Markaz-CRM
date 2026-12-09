import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../utils/api";

const INVOICE_STATUSES = ["Unpaid", "Paid", "Overdue", "Cancelled"];

const PRICE_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

function createInitialForm() {
  return {
    orderId: "",
    customerId: "",
    invoiceNumber: "",
    invoiceDate: getTodayDateString(),
    dueDate: getTodayDateString(),
    status: "Unpaid",
    totalAmount: "",
  };
}

function formatDateInput(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function formatPrice(value) {
  const num = Number(value);
  if (value === null || value === undefined || value === "" || Number.isNaN(num)) {
    return "—";
  }
  return PRICE_FORMATTER.format(num);
}

function formatDisplayDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleDateString();
}

function formatDisplayDateTime(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
}

function getStatusBadgeClass(status) {
  switch (status) {
    case "Paid":
      return "bg-emerald-50 text-emerald-700";
    case "Overdue":
      return "bg-red-50 text-red-700";
    case "Cancelled":
      return "bg-slate-100 text-slate-600";
    default:
      return "bg-amber-50 text-amber-700";
  }
}

function validateInvoiceForm(values, selectedOrder) {
  const errors = {};
  const invoiceNumber = values.invoiceNumber.trim();
  const status = values.status.trim();
  const rawTotal = String(values.totalAmount).trim();

  if (!values.orderId) {
    errors.orderId = "Order is required";
  }

  if (!values.customerId) {
    errors.customerId = "Customer is required";
  } else if (
    selectedOrder &&
    String(selectedOrder.customer_id) !== String(values.customerId)
  ) {
    errors.customerId = "Customer must match the selected order's customer";
  }

  if (!invoiceNumber) {
    errors.invoiceNumber = "Invoice number is required";
  } else if (invoiceNumber.length > 50) {
    errors.invoiceNumber = "Invoice number must be 50 characters or fewer";
  }

  if (!values.invoiceDate || Number.isNaN(Date.parse(values.invoiceDate))) {
    errors.invoiceDate = "Valid invoice date is required";
  }

  if (!values.dueDate || Number.isNaN(Date.parse(values.dueDate))) {
    errors.dueDate = "Valid due date is required";
  } else if (values.invoiceDate && values.dueDate < values.invoiceDate) {
    errors.dueDate = "Due date cannot be earlier than invoice date";
  }

  if (!status) {
    errors.status = "Invoice status is required";
  } else if (status.length > 20) {
    errors.status = "Status must be 20 characters or fewer";
  }

  if (!rawTotal) {
    errors.totalAmount = "Total amount is required";
  } else {
    const parsedTotal = Number(rawTotal);
    if (!Number.isFinite(parsedTotal) || parsedTotal < 0) {
      errors.totalAmount = "Total amount must be a valid non-negative number";
    }
  }

  return errors;
}

function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [formValues, setFormValues] = useState(createInitialForm);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // View modal state
  const [viewingInvoice, setViewingInvoice] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState("");
  const [viewOpen, setViewOpen] = useState(false);

  // Delete modal state
  const [deletingTarget, setDeletingTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const customerMap = useMemo(() => {
    const map = new Map();
    for (const c of customers) {
      map.set(c.id, `${c.first_name} ${c.last_name}`);
    }
    return map;
  }, [customers]);

  const orderMap = useMemo(() => {
    const map = new Map();
    for (const o of orders) {
      map.set(String(o.id), o);
    }
    return map;
  }, [orders]);

  const getCustomerLabel = (customerId) => {
    if (!customerId) return "—";
    return customerMap.get(customerId) || `Customer #${customerId}`;
  };

  const selectedOrder = formValues.orderId
    ? orderMap.get(String(formValues.orderId))
    : null;

  const availableCustomers = useMemo(() => {
    if (!selectedOrder) {
      return customers;
    }
    return customers.filter(
      (c) => String(c.id) === String(selectedOrder.customer_id)
    );
  }, [customers, selectedOrder]);

  const fetchInvoicesData = async () => {
    setLoading(true);
    setPageError("");
    try {
      const [invoicesResult, customersResult, ordersResult] =
        await Promise.allSettled([
          apiRequest("/invoices"),
          apiRequest("/customers"),
          apiRequest("/orders"),
        ]);

      if (invoicesResult.status === "rejected") {
        throw invoicesResult.reason;
      }

      setInvoices(invoicesResult.value.invoices || []);
      if (customersResult.status === "fulfilled") {
        setCustomers(customersResult.value.customers || []);
      }
      if (ordersResult.status === "fulfilled") {
        setOrders(ordersResult.value.orders || []);
      }
    } catch (err) {
      setPageError(err.message || "Failed to load invoices");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const loadInitialData = async () => {
      try {
        const [invoicesResult, customersResult, ordersResult] =
          await Promise.allSettled([
            apiRequest("/invoices"),
            apiRequest("/customers"),
            apiRequest("/orders"),
          ]);

        if (!active) return;

        if (invoicesResult.status === "rejected") {
          throw invoicesResult.reason;
        }

        setInvoices(invoicesResult.value.invoices || []);
        if (customersResult.status === "fulfilled") {
          setCustomers(customersResult.value.customers || []);
        }
        if (ordersResult.status === "fulfilled") {
          setOrders(ordersResult.value.orders || []);
        }
      } catch (err) {
        if (active) {
          setPageError(err.message || "Failed to load invoices");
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

  const handleOrderChange = (e) => {
    const orderId = e.target.value;
    const matchedOrder = orderMap.get(orderId);

    setFormValues((prev) => ({
      ...prev,
      orderId,
      customerId: matchedOrder ? String(matchedOrder.customer_id) : "",
      totalAmount:
        matchedOrder && matchedOrder.total_amount !== undefined
          ? String(matchedOrder.total_amount)
          : "",
    }));

    setFormErrors((prev) => ({
      ...prev,
      orderId: "",
      customerId: "",
      totalAmount: "",
    }));
  };

  const openCreateModal = () => {
    setEditingInvoice(null);
    setFormValues(createInitialForm());
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const openEditModal = (invoice) => {
    setEditingInvoice(invoice);
    setFormValues({
      orderId: invoice.order_id ? String(invoice.order_id) : "",
      customerId: invoice.customer_id ? String(invoice.customer_id) : "",
      invoiceNumber: invoice.invoice_number || "",
      invoiceDate: formatDateInput(invoice.invoice_date),
      dueDate: formatDateInput(invoice.due_date),
      status: invoice.status || "Unpaid",
      totalAmount:
        invoice.total_amount !== null && invoice.total_amount !== undefined
          ? String(invoice.total_amount)
          : "",
    });
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditingInvoice(null);
    setFormValues(createInitialForm());
    setFormErrors({});
    setSubmitError("");
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const validationErrors = validateInvoiceForm(formValues, selectedOrder);
    setFormErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = {
      customerId: Number(formValues.customerId),
      orderId: Number(formValues.orderId),
      invoiceNumber: formValues.invoiceNumber.trim(),
      invoiceDate: formValues.invoiceDate,
      dueDate: formValues.dueDate,
      status: formValues.status.trim(),
      totalAmount: Number(formValues.totalAmount),
    };

    setSubmitting(true);
    try {
      if (editingInvoice) {
        const data = await apiRequest(`/invoices/${editingInvoice.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setInvoices((prev) =>
          prev.map((item) =>
            item.id === editingInvoice.id ? data.invoice : item
          )
        );
        setSuccessMessage(data.message || "Invoice updated successfully");
      } else {
        const data = await apiRequest("/invoices", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setInvoices((prev) => [...prev, data.invoice]);
        setSuccessMessage(data.message || "Invoice created successfully");
      }
      setFormOpen(false);
      setEditingInvoice(null);
      setFormValues(createInitialForm());
    } catch (err) {
      const firstValidationMsg = err.data?.errors?.[0]?.msg;
      setSubmitError(
        firstValidationMsg || err.message || "Failed to save invoice"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openViewModal = async (invoiceId) => {
    setViewOpen(true);
    setViewLoading(true);
    setViewError("");
    setViewingInvoice(null);

    try {
      const data = await apiRequest(`/invoices/${invoiceId}`);
      setViewingInvoice(data.invoice);
    } catch (err) {
      setViewError(err.message || "Failed to load invoice details");
    } finally {
      setViewLoading(false);
    }
  };

  const closeViewModal = () => {
    setViewOpen(false);
    setViewingInvoice(null);
    setViewError("");
  };

  const openDeleteModal = (invoice) => {
    setDeletingTarget(invoice);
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
      const data = await apiRequest(`/invoices/${deletingTarget.id}`, {
        method: "DELETE",
      });
      setInvoices((prev) =>
        prev.filter((item) => item.id !== deletingTarget.id)
      );
      setSuccessMessage(data.message || "Invoice deleted successfully");
      setDeletingTarget(null);
    } catch (err) {
      setDeleteError(err.message || "Failed to delete invoice");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Invoices</h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage billing records linked to customer orders.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
        >
          + Create Invoice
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
            onClick={fetchInvoicesData}
            className="ml-4 rounded-lg bg-red-100 px-3 py-1.5 font-medium text-red-800 transition hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-slate-500 shadow-sm">
          Loading invoices...
        </div>
      )}

      {!loading && !pageError && invoices.length === 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
          <p className="text-base font-medium text-slate-700">
            No invoices found.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Create your first invoice from an existing order.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            + Create Invoice
          </button>
        </div>
      )}

      {!loading && invoices.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">Invoice #</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Order</th>
                  <th className="px-6 py-4">Invoice Date</th>
                  <th className="px-6 py-4">Due Date</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Total</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-semibold text-slate-800">
                      {invoice.invoice_number}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {getCustomerLabel(invoice.customer_id)}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      #{invoice.order_id}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {formatDisplayDate(invoice.invoice_date)}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {formatDisplayDate(invoice.due_date)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(
                          invoice.status
                        )}`}
                      >
                        {invoice.status || "Unpaid"}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-800">
                      {formatPrice(invoice.total_amount)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openViewModal(invoice.id)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(invoice)}
                          className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(invoice)}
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
              {editingInvoice
                ? `Edit Invoice ${editingInvoice.invoice_number}`
                : "Create Invoice"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {editingInvoice
                ? "Update invoice details and billing status."
                : "Select an order to auto-fill the matching customer and total amount."}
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
                    htmlFor="invoice-order"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Order
                  </label>
                  <select
                    id="invoice-order"
                    value={formValues.orderId}
                    onChange={handleOrderChange}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Select order...</option>
                    {orders.map((o) => (
                      <option key={o.id} value={String(o.id)}>
                        Order #{o.id} — {getCustomerLabel(o.customer_id)} (
                        {formatPrice(o.total_amount)})
                      </option>
                    ))}
                  </select>
                  {formErrors.orderId && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.orderId}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="invoice-customer"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Customer
                  </label>
                  <select
                    id="invoice-customer"
                    value={formValues.customerId}
                    onChange={handleFieldChange("customerId")}
                    disabled={!formValues.orderId}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 disabled:text-slate-500"
                  >
                    <option value="">
                      {formValues.orderId
                        ? "Select matching customer..."
                        : "Select an order first..."}
                    </option>
                    {availableCustomers.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.first_name} {c.last_name}
                      </option>
                    ))}
                  </select>
                  {selectedOrder && (
                    <p className="mt-1 text-xs text-slate-400">
                      Locked to Order #{selectedOrder.id}&apos;s customer
                    </p>
                  )}
                  {formErrors.customerId && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.customerId}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="invoice-number"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Invoice Number
                  </label>
                  <input
                    id="invoice-number"
                    type="text"
                    maxLength={50}
                    value={formValues.invoiceNumber}
                    onChange={handleFieldChange("invoiceNumber")}
                    placeholder="e.g. INV-1001"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.invoiceNumber && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.invoiceNumber}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="invoice-status"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Status
                  </label>
                  <select
                    id="invoice-status"
                    value={formValues.status}
                    onChange={handleFieldChange("status")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    {INVOICE_STATUSES.map((statusOption) => (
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

                <div>
                  <label
                    htmlFor="invoice-date"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Invoice Date
                  </label>
                  <input
                    id="invoice-date"
                    type="date"
                    value={formValues.invoiceDate}
                    onChange={handleFieldChange("invoiceDate")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.invoiceDate && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.invoiceDate}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="invoice-due-date"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Due Date
                  </label>
                  <input
                    id="invoice-due-date"
                    type="date"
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
              </div>

              <div>
                <label
                  htmlFor="invoice-total-amount"
                  className="block text-sm font-medium text-slate-700"
                >
                  Total Amount (USD)
                </label>
                <input
                  id="invoice-total-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formValues.totalAmount}
                  onChange={handleFieldChange("totalAmount")}
                  placeholder="0.00"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                {formErrors.totalAmount && (
                  <p className="mt-1 text-xs text-red-600">
                    {formErrors.totalAmount}
                  </p>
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
                    : editingInvoice
                      ? "Save Changes"
                      : "Create Invoice"}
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
              Invoice Details
            </h2>

            {viewLoading && (
              <p className="mt-4 text-sm text-slate-500">
                Loading invoice details...
              </p>
            )}

            {viewError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {viewError}
              </div>
            )}

            {!viewLoading && !viewError && viewingInvoice && (
              <dl className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Invoice Number
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingInvoice.invoice_number}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Status
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingInvoice.status || "Unpaid"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Customer
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {getCustomerLabel(viewingInvoice.customer_id)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Order ID
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    #{viewingInvoice.order_id}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Invoice Date
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {formatDisplayDate(viewingInvoice.invoice_date)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Due Date
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {formatDisplayDate(viewingInvoice.due_date)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Total Amount
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {formatPrice(viewingInvoice.total_amount)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Created At
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {formatDisplayDateTime(viewingInvoice.created_at)}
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
              Delete Invoice
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete invoice{" "}
              <span className="font-semibold text-slate-800">
                {deletingTarget.invoice_number}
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

export default Invoices;
