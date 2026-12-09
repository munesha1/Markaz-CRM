import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

const INITIAL_FORM = {
  name: "",
  description: "",
  type: "Product",
  price: "",
};

const PRICE_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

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
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
}

function validateProductForm(values) {
  const errors = {};
  const name = values.name.trim();
  const type = values.type.trim();
  const rawPrice = String(values.price).trim();

  if (!name) {
    errors.name = "Product name is required";
  } else if (name.length > 150) {
    errors.name = "Product name must be 150 characters or fewer";
  }

  if (type !== "Product" && type !== "Service") {
    errors.type = "Type must be Product or Service";
  }

  if (!rawPrice) {
    errors.price = "Price is required";
  } else {
    const parsed = Number(rawPrice);
    if (!Number.isFinite(parsed) || parsed < 0) {
      errors.price = "Price must be a valid non-negative number";
    }
  }

  return errors;
}

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formValues, setFormValues] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // View modal state
  const [viewingProduct, setViewingProduct] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState("");
  const [viewOpen, setViewOpen] = useState(false);

  // Delete modal state
  const [deletingTarget, setDeletingTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const fetchProducts = async () => {
    setLoading(true);
    setPageError("");
    try {
      const data = await apiRequest("/products");
      setProducts(data.products || []);
    } catch (err) {
      setPageError(err.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const loadInitialProducts = async () => {
      try {
        const data = await apiRequest("/products");
        if (active) {
          setProducts(data.products || []);
        }
      } catch (err) {
        if (active) {
          setPageError(err.message || "Failed to load products");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadInitialProducts();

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
    setEditingProduct(null);
    setFormValues(INITIAL_FORM);
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormValues({
      name: product.name || "",
      description: product.description || "",
      type: product.type === "Service" ? "Service" : "Product",
      price:
        product.price !== null && product.price !== undefined
          ? String(product.price)
          : "",
    });
    setFormErrors({});
    setSubmitError("");
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditingProduct(null);
    setFormValues(INITIAL_FORM);
    setFormErrors({});
    setSubmitError("");
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const validationErrors = validateProductForm(formValues);
    setFormErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = {
      name: formValues.name.trim(),
      description: formValues.description.trim() || null,
      type: formValues.type,
      price: Number(formValues.price),
    };

    setSubmitting(true);
    try {
      if (editingProduct) {
        const data = await apiRequest(`/products/${editingProduct.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setProducts((prev) =>
          prev.map((item) =>
            item.id === editingProduct.id ? data.product : item
          )
        );
        setSuccessMessage(data.message || "Product updated successfully");
      } else {
        const data = await apiRequest("/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setProducts((prev) => [...prev, data.product]);
        setSuccessMessage(data.message || "Product created successfully");
      }
      setFormOpen(false);
      setEditingProduct(null);
      setFormValues(INITIAL_FORM);
    } catch (err) {
      const firstValidationMsg = err.data?.errors?.[0]?.msg;
      setSubmitError(firstValidationMsg || err.message || "Failed to save product");
    } finally {
      setSubmitting(false);
    }
  };

  const openViewModal = async (productId) => {
    setViewOpen(true);
    setViewLoading(true);
    setViewError("");
    setViewingProduct(null);

    try {
      const data = await apiRequest(`/products/${productId}`);
      setViewingProduct(data.product);
    } catch (err) {
      setViewError(err.message || "Failed to load product details");
    } finally {
      setViewLoading(false);
    }
  };

  const closeViewModal = () => {
    setViewOpen(false);
    setViewingProduct(null);
    setViewError("");
  };

  const openDeleteModal = (product) => {
    setDeletingTarget(product);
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
      const data = await apiRequest(`/products/${deletingTarget.id}`, {
        method: "DELETE",
      });
      setProducts((prev) =>
        prev.filter((item) => item.id !== deletingTarget.id)
      );
      setSuccessMessage(data.message || "Product deleted successfully");
      setDeletingTarget(null);
    } catch (err) {
      setDeleteError(err.message || "Failed to delete product");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Products</h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage your products and services catalog.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
        >
          + Add Product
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
            onClick={fetchProducts}
            className="ml-4 rounded-lg bg-red-100 px-3 py-1.5 font-medium text-red-800 transition hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-slate-500 shadow-sm">
          Loading products...
        </div>
      )}

      {!loading && !pageError && products.length === 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
          <p className="text-base font-medium text-slate-700">
            No products found.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Add your first product or service to your catalog.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            + Add Product
          </button>
        </div>
      )}

      {!loading && products.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Price</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Created</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => {
                  const isActive = product.status !== "Inactive";
                  const isService = product.type === "Service";
                  return (
                    <tr key={product.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-800">
                          {product.name}
                        </p>
                        {product.description && (
                          <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                            {product.description}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                            isService
                              ? "bg-indigo-50 text-indigo-700"
                              : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {product.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {formatPrice(product.price)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {product.status || "Active"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {formatDisplayDate(product.created_at)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openViewModal(product.id)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteModal(product)}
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
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-slate-800">
              {editingProduct ? "Edit Product" : "Create Product"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {editingProduct
                ? `Update details for ${editingProduct.name}`
                : "Enter the new product or service details."}
            </p>

            {submitError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="product-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Name
                </label>
                <input
                  id="product-name"
                  type="text"
                  maxLength={150}
                  value={formValues.name}
                  onChange={handleFieldChange("name")}
                  placeholder="e.g. CRM Pro License"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                {formErrors.name && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.name}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="product-type"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Type
                  </label>
                  <select
                    id="product-type"
                    value={formValues.type}
                    onChange={handleFieldChange("type")}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="Product">Product</option>
                    <option value="Service">Service</option>
                  </select>
                  {formErrors.type && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.type}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="product-price"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Price (USD)
                  </label>
                  <input
                    id="product-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formValues.price}
                    onChange={handleFieldChange("price")}
                    placeholder="0.00"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {formErrors.price && (
                    <p className="mt-1 text-xs text-red-600">
                      {formErrors.price}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="product-description"
                  className="block text-sm font-medium text-slate-700"
                >
                  Description{" "}
                  <span className="text-xs text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="product-description"
                  rows={3}
                  value={formValues.description}
                  onChange={handleFieldChange("description")}
                  placeholder="Describe this product or service..."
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
                    : editingProduct
                      ? "Save Changes"
                      : "Create Product"}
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
              Product Details
            </h2>

            {viewLoading && (
              <p className="mt-4 text-sm text-slate-500">
                Loading product details...
              </p>
            )}

            {viewError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {viewError}
              </div>
            )}

            {!viewLoading && !viewError && viewingProduct && (
              <dl className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Name
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingProduct.name}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Type
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingProduct.type}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Price
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {formatPrice(viewingProduct.price)}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Status
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {viewingProduct.status || "Active"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    ID
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    #{viewingProduct.id}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Description
                  </dt>
                  <dd className="mt-1 whitespace-pre-wrap text-slate-700">
                    {viewingProduct.description || "—"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                  <dt className="text-xs font-medium uppercase text-slate-400">
                    Created At
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    {formatDisplayDate(viewingProduct.created_at)}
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
              Delete Product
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

export default Products;
