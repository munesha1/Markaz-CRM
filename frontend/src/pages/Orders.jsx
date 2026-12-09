import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../utils/api";

const ORDER_STATUSES = ["Pending", "Processing", "Completed", "Cancelled"];

const PRICE_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function createEmptyItem() {
  return { productId: "", quantity: "1", unitPrice: "" };
}

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

function createInitialForm() {
  return {
    customerId: "",
    orderDate: getTodayDateString(),
    status: "Pending",
    items: [createEmptyItem()],
  };
}

function formatPrice(value) {
  const num = Number(value);
  if (value === null || value === undefined || value === "" || Number.isNaN(num)) {
    return "—";
  }
  return PRICE_FORMATTER.format(num);
}

function formatDateInput(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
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
    case "Completed":
      return "bg-emerald-50 text-emerald-700";
    case "Processing":
      return "bg-blue-50 text-blue-700";
    case "Cancelled":
      return "bg-red-50 text-red-700";
    default:
      return "bg-amber-50 text-amber-700";
  }
}

function validateOrderForm(values) {
  const errors = {};
  const itemErrors = [];

  if (!values.customerId) {
    errors.customerId = "Customer is required";
  }

  if (!values.orderDate || Number.isNaN(Date.parse(values.orderDate))) {
    errors.orderDate = "Valid order date is required";
  }

  if (!values.status || !values.status.trim()) {
    errors.status = "Order status is required";
  } else if (values.status.trim().length > 20) {
    errors.status = "Order status must be 20 characters or fewer";
  }

  if (!Array.isArray(values.items) || values.items.length === 0) {
    errors.items = "Order must contain at least one item";
  } else {
    values.items.forEach((item, index) => {
      const rowError = {};
      const qty = Number(item.quantity);
      const price = Number(item.unitPrice);

      if (!item.productId) {
        rowError.productId = "Select a product";
      }

      if (!Number.isInteger(qty) || qty < 1) {
        rowError.quantity = "Qty >= 1";
      }

      if (
        item.unitPrice === "" ||
        item.unitPrice === null ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        rowError.unitPrice = "Price >= 0";
      }

      itemErrors[index] = rowError;
    });

    if (itemErrors.some((row) => Object.keys(row).length > 0)) {
      errors.itemRows = itemErrors;
    }
  }

  return errors;
}

function Orders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editLoadError, setEditLoadError] = useState("");
  const [formValues, setFormValues] = useState(createInitialForm);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // View modal state
  const [viewingOrder, setViewingOrder] = useState(null);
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

  const productMap = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      map.set(String(p.id), p);
    }
    return map;
  }, [products]);

  const getCustomerLabel = (customerId) => {
    if (!customerId) return "—";
    return customerMap.get(customerId) || `Customer #${customerId}`;
  };

  const getProductLabel = (productId) => {
    if (!productId) return "—";
    return productMap.get(String(productId))?.name || `Product #${productId}`;
  };

  const estimatedTotal = useMemo(() => {
    return formValues.items.reduce((sum, item) => {
      const qty = Number(item.quantity);
      const price = Number(item.unitPrice);
      if (Number.isFinite(qty) && qty > 0 && Number.isFinite(price) && price >= 0) {
        return sum + qty * price;
      }
      return sum;
    }, 0);
  }, [formValues.items]);

  const fetchOrdersData = async () => {
    setLoading(true);
    setPageError("");
    try {
      const [ordersResult, customersResult, productsResult] = await Promise.allSettled([
        apiRequest("/orders"),
        apiRequest("/customers"),
        apiRequest("/products"),
      ]);

      if (ordersResult.status === "rejected") {
        throw ordersResult.reason;
      }

      setOrders(ordersResult.value.orders || []);
      if (customersResult.status === "fulfilled") {
        setCustomers(customersResult.value.customers || []);
      }
      if (productsResult.status === "fulfilled") {
        setProducts(productsResult.value.products || []);
      }
    } catch (err) {
      setPageError(err.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const loadInitialData = async () => {
      try {
        const [ordersResult, customersResult, productsResult] =
          await Promise.allSettled([
            apiRequest("/orders"),
            apiRequest("/customers"),
            apiRequest("/products"),
          ]);

        if (!active) return;

        if (ordersResult.status === "rejected") {
          throw ordersResult.reason;
        }

        setOrders(ordersResult.value.orders || []);
        if (customersResult.status === "fulfilled") {
          setCustomers(customersResult.value.customers || []);
        }
        if (productsResult.status === "fulfilled") {
          setProducts(productsResult.value.products || []);
        }
      } catch (err) {
        if (active) {
          setPageError(err.message || "Failed to load orders");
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

  const openCreateModal = () => {
    setEditingOrder(null);
    setEditLoading(false);
    setEditLoadError("");
    setFormValues(createInitialForm());
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const openEditModal = async (order) => {
    setEditingOrder(order);
    setEditLoading(true);
    setEditLoadError("");
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);

    try {
      const data = await apiRequest(`/orders/${order.id}`);
      const loaded = data.order;
      const loadedItems = Array.isArray(loaded.items)
        ? loaded.items.map((item) => ({
            productId: String(item.productId),
            quantity: String(item.quantity),
            unitPrice: String(item.unitPrice),
          }))
        : [];

      setFormValues({
        customerId: loaded.customer_id ? String(loaded.customer_id) : "",
        orderDate: formatDateInput(loaded.order_date),
        status: loaded.status || "Pending",
        items: loadedItems.length > 0 ? loadedItems : [createEmptyItem()],
      });
    } catch (err) {
      setEditLoadError(err.message || "Failed to load existing order items");
    } finally {
      setEditLoading(false);
    }
  };

  const closeFormModal = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditingOrder(null);
    setEditLoading(false);
    setEditLoadError("");
    setFormValues(createInitialForm());
    setFormErrors({});
    setSubmitError("");
  };

  const handleFieldChange = (field) => (e) => {
    const value = e.target.value;
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleItemProductChange = (index, productId) => {
    const selectedProduct = productMap.get(productId);
    setFormValues((prev) => {
      const nextItems = prev.items.map((item, idx) => {
        if (idx !== index) return item;
        return {
          ...item,
          productId,
          unitPrice:
            selectedProduct && selectedProduct.price !== undefined
              ? String(selectedProduct.price)
              : item.unitPrice,
        };
      });
      return { ...prev, items: nextItems };
    });

    if (formErrors.itemRows?.[index]) {
      setFormErrors((prev) => {
        const nextRows = [...(prev.itemRows || [])];
        nextRows[index] = {};
        return { ...prev, itemRows: nextRows };
      });
    }
  };

  const handleItemFieldChange = (index, field, value) => {
    setFormValues((prev) => {
      const nextItems = prev.items.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      );
      return { ...prev, items: nextItems };
    });

    if (formErrors.itemRows?.[index]?.[field]) {
      setFormErrors((prev) => {
        const nextRows = [...(prev.itemRows || [])];
        nextRows[index] = { ...nextRows[index], [field]: "" };
        return { ...prev, itemRows: nextRows };
      });
    }
  };

  const addOrderItemRow = () => {
    setFormValues((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyItem()],
    }));
  };

  const removeOrderItemRow = (index) => {
    setFormValues((prev) => {
      if (prev.items.length <= 1) return prev;
      return {
        ...prev,
        items: prev.items.filter((_, idx) => idx !== index),
      };
    });
    setFormErrors((prev) => {
      if (!prev.itemRows) return prev;
      return {
        ...prev,
        itemRows: prev.itemRows.filter((_, idx) => idx !== index),
      };
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const validationErrors = validateOrderForm(formValues);
    setFormErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = {
      customerId: Number(formValues.customerId),
      orderDate: formValues.orderDate,
      status: formValues.status.trim(),
      items: formValues.items.map((item) => ({
        productId: Number(item.productId),
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
      })),
    };

    setSubmitting(true);
    try {
      if (editingOrder) {
        const data = await apiRequest(`/orders/${editingOrder.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setOrders((prev) =>
          prev.map((item) =>
            item.id === editingOrder.id ? data.order : item
          )
        );
        setSuccessMessage(data.message || "Order updated successfully");
      } else {
        const data = await apiRequest("/orders", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setOrders((prev) => [...prev, data.order]);
        setSuccessMessage(data.message || "Order created successfully");
      }
      setFormOpen(false);
      setEditingOrder(null);
      setFormValues(createInitialForm());
    } catch (err) {
      const firstValidationMsg = err.data?.errors?.[0]?.msg;
      setSubmitError(
        firstValidationMsg ||
          err.message ||
          (editingOrder ? "Failed to update order" : "Failed to create order")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openViewModal = async (orderId) => {
    setViewOpen(true);
    setViewLoading(true);
    setViewError("");
    setViewingOrder(null);

    try {
      const data = await apiRequest(`/orders/${orderId}`);
      setViewingOrder(data.order);
    } catch (err) {
      setViewError(err.message || "Failed to load order details");
    } finally {
      setViewLoading(false);
    }
  };

  const closeViewModal = () => {
    setViewOpen(false);
    setViewingOrder(null);
    setViewError("");
  };

  const openDeleteModal = (order) => {
    setDeletingTarget(order);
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
      const data = await apiRequest(`/orders/${deletingTarget.id}`, {
        method: "DELETE",
      });
      setOrders((prev) =>
        prev.filter((item) => item.id !== deletingTarget.id)
      );
      setSuccessMessage(data.message || "Order deleted successfully");
      setDeletingTarget(null);
    } catch (err) {
      setDeleteError(err.message || "Failed to delete order");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Orders</h1>
          <p className="mt-2 text-sm text-slate-500">
            Track customer orders, line items, and totals.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
        >
          + Create Order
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
            onClick={fetchOrdersData}
            className="ml-4 rounded-lg bg-red-100 px-3 py-1.5 font-medium text-red-800 transition hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-slate-500 shadow-sm">
          Loading orders...
        </div>
      )}

      {!loading && !pageError && orders.length === 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
          <p className="text-base font-medium text-slate-700">
            No orders found.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Create your first customer order to get started.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            + Create Order
          </button>
        </div>
      )}

      {!loading && orders.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">Order ID</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Order Date</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Total</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-semibold text-slate-800">
                      #{order.id}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {getCustomerLabel(order.customer_id)}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {formatDisplayDate(order.order_date)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(
                          order.status
                        )}`}
                      >
                        {order.status || "Pending"}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-800">
                      {formatPrice(order.total_amount)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openViewModal(order.id)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(order)}
                          className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(order)}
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
          <div className="my-8 w-full max-w-2xl rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-slate-800">
              {editingOrder ? `Edit Order #${editingOrder.id}` : "Create Order"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {editingOrder
                ? "Update customer, date, status, or line items. Final total is recalculated by the server."
                : "Select a customer and add one or more products. Final total is calculated by the server."}
            </p>

            {editLoading && (
              <div className="mt-5 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                Loading existing order items...
              </div>
            )}

            {!editLoading && editLoadError && (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {editLoadError}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={closeFormModal}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

            {!editLoading && !editLoadError && (
              <>
                {submitError && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {submitError}
                  </div>
                )}

                <form onSubmit={handleFormSubmit} className="mt-5 space-y-5" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label
                    htmlFor="order-customer"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Customer
                  </label>
                  <select
                    id="order-customer"
                    value={formValues.customerId}
                    onChange={handleFieldChange("customerId")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Select customer...</option>
                    {customers.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.first_name} {c.last_name}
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
                    htmlFor="order-date"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Order Date
                  </label>
                  <input
                    id="order-date"
                    type="date"
                    value={formValues.orderDate}
                    onChange={handleFieldChange("orderDate")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.orderDate && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.orderDate}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="order-status"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Status
                  </label>
                  <select
                    id="order-status"
                    value={formValues.status}
                    onChange={handleFieldChange("status")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    {ORDER_STATUSES.map((statusOption) => (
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
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-700">
                    Order Items
                  </span>
                  <button
                    type="button"
                    onClick={addOrderItemRow}
                    className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                  >
                    + Add Item
                  </button>
                </div>

                {formErrors.items && (
                  <p className="mb-2 text-xs text-red-600">
                    {formErrors.items}
                  </p>
                )}

                <div className="space-y-3">
                  {formValues.items.map((item, index) => {
                    const rowError = formErrors.itemRows?.[index] || {};
                    const qty = Number(item.quantity);
                    const price = Number(item.unitPrice);
                    const lineSubtotal =
                      Number.isFinite(qty) &&
                      qty > 0 &&
                      item.unitPrice !== "" &&
                      Number.isFinite(price) &&
                      price >= 0
                        ? qty * price
                        : 0;

                    return (
                      <div
                        key={index}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-start">
                          <div className="sm:col-span-5">
                            <label className="block text-xs font-medium text-slate-600">
                              Product
                            </label>
                            <select
                              value={item.productId}
                              onChange={(e) =>
                                handleItemProductChange(index, e.target.value)
                              }
                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500"
                            >
                              <option value="">Select product...</option>
                              {products.map((p) => (
                                <option key={p.id} value={String(p.id)}>
                                  {p.name} ({formatPrice(p.price)})
                                </option>
                              ))}
                            </select>
                            {rowError.productId && (
                              <p className="mt-1 text-xs text-red-600">
                                {rowError.productId}
                              </p>
                            )}
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-xs font-medium text-slate-600">
                              Qty
                            </label>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={item.quantity}
                              onChange={(e) =>
                                handleItemFieldChange(
                                  index,
                                  "quantity",
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500"
                            />
                            {rowError.quantity && (
                              <p className="mt-1 text-xs text-red-600">
                                {rowError.quantity}
                              </p>
                            )}
                          </div>

                          <div className="sm:col-span-3">
                            <label className="block text-xs font-medium text-slate-600">
                              Unit Price
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unitPrice}
                              onChange={(e) =>
                                handleItemFieldChange(
                                  index,
                                  "unitPrice",
                                  e.target.value
                                )
                              }
                              placeholder="0.00"
                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500"
                            />
                            {rowError.unitPrice && (
                              <p className="mt-1 text-xs text-red-600">
                                {rowError.unitPrice}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between pt-5 sm:col-span-2 sm:flex-col sm:items-end sm:pt-1">
                            <span className="text-xs font-semibold text-slate-700">
                              {formatPrice(lineSubtotal)}
                            </span>
                            {formValues.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeOrderItemRow(index)}
                                className="mt-1 text-xs font-medium text-red-600 hover:underline"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-sm font-medium text-slate-600">
                  Estimated Total (server computes final total)
                </span>
                <span className="text-lg font-bold text-slate-800">
                  {formatPrice(estimatedTotal)}
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-1">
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
                    : editingOrder
                      ? "Save Changes"
                      : "Create Order"}
                </button>
              </div>
            </form>
              </>
            )}
          </div>
        </div>
      )}

      {viewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="my-8 w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-slate-800">Order Details</h2>

            {viewLoading && (
              <p className="mt-4 text-sm text-slate-500">
                Loading order details...
              </p>
            )}

            {viewError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {viewError}
              </div>
            )}

            {!viewLoading && !viewError && viewingOrder && (
              <div className="mt-5 space-y-4">
                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <dt className="text-xs font-medium uppercase text-slate-400">
                      Order ID
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      #{viewingOrder.id}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <dt className="text-xs font-medium uppercase text-slate-400">
                      Status
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {viewingOrder.status || "Pending"}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                    <dt className="text-xs font-medium uppercase text-slate-400">
                      Customer
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {getCustomerLabel(viewingOrder.customer_id)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <dt className="text-xs font-medium uppercase text-slate-400">
                      Order Date
                    </dt>
                    <dd className="mt-1 text-slate-700">
                      {formatDisplayDate(viewingOrder.order_date)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <dt className="text-xs font-medium uppercase text-slate-400">
                      Total Amount
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {formatPrice(viewingOrder.total_amount)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                    <dt className="text-xs font-medium uppercase text-slate-400">
                      Created At
                    </dt>
                    <dd className="mt-1 text-slate-700">
                      {formatDisplayDateTime(viewingOrder.created_at)}
                    </dd>
                  </div>
                </dl>

                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Order Items ({viewingOrder.items?.length || 0})
                  </h3>
                  {viewingOrder.items?.length > 0 ? (
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50">
                      {viewingOrder.items.map((item, idx) => (
                        <div
                          key={`${item.productId}-${idx}`}
                          className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                        >
                          <div>
                            <p className="font-medium text-slate-800">
                              {getProductLabel(item.productId)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.quantity} × {formatPrice(item.unitPrice)}
                            </p>
                          </div>
                          <span className="font-semibold text-slate-800">
                            {formatPrice(item.quantity * item.unitPrice)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                      No line items recorded for this order.
                    </p>
                  )}
                </div>
              </div>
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
            <h2 className="text-xl font-bold text-slate-800">Delete Order</h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-800">
                Order #{deletingTarget.id}
              </span>
              ? This will remove the order and its line items.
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

export default Orders;
