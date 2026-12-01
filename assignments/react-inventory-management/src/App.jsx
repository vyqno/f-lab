import React, { useEffect, useMemo, useState } from "react";

export const STORAGE_KEY = "inventory-management-products-v1";
export const CATEGORIES = ["Electronics", "Clothing", "Food", "Other"];
const blank = {
  id: "",
  name: "",
  category: "Electronics",
  price: "",
  quantity: "",
};

export function statusFor(quantity) {
  if (quantity === 0) return "Out of Stock";
  if (quantity <= 4) return "Low Stock";
  return "Available";
}
export function readProducts() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    const ids = new Set();
    return parsed.filter((p) => {
      if (
        !p ||
        typeof p.id !== "string" ||
        !p.id.trim() ||
        typeof p.name !== "string" ||
        !p.name.trim() ||
        !CATEGORIES.includes(p.category) ||
        !Number.isFinite(p.price) ||
        p.price < 0 ||
        !Number.isSafeInteger(p.quantity) ||
        p.quantity < 0 ||
        !Number.isFinite(p.price * p.quantity)
      )
        return false;
      const id = p.id.trim().toLowerCase();
      if (ids.has(id)) return false;
      ids.add(id);
      return true;
    });
  } catch {
    return [];
  }
}
const money = (value) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    value,
  );

function ProductForm({ editing, onSubmit, onCancel }) {
  const [form, setForm] = useState(editing || blank);
  const [error, setError] = useState("");
  useEffect(() => {
    setForm(editing || blank);
    setError("");
  }, [editing]);
  const update = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  const submit = (event) => {
    event.preventDefault();
    const id = form.id.trim();
    const name = form.name.trim();
    const price = Number(form.price);
    const quantity = Number(form.quantity);
    if (
      !id ||
      !name ||
      !CATEGORIES.includes(form.category) ||
      form.price === "" ||
      !Number.isFinite(price) ||
      price < 0 ||
      form.quantity === "" ||
      !Number.isSafeInteger(quantity) ||
      quantity < 0 ||
      !Number.isFinite(price * quantity)
    ) {
      setError(
        "Enter a product ID and name, select a category, and use a price of 0 or more with a nonnegative whole-number quantity.",
      );
      return;
    }
    const issue = onSubmit({
      id,
      name,
      category: form.category,
      price,
      quantity,
    });
    if (issue) setError(issue);
    else setForm(blank);
  };
  return (
    <section className="panel" aria-labelledby="form-title">
      <h2 id="form-title">{editing ? "Edit Product" : "Add Product"}</h2>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <label>
            Product ID
            <input
              name="id"
              value={form.id}
              onChange={update}
              required
              aria-describedby="product-id-help"
            />
          </label>
          <label>
            Product Name
            <input name="name" value={form.name} onChange={update} required />
          </label>
          <label>
            Category
            <select
              name="category"
              value={form.category}
              onChange={update}
              required
            >
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Price
            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={update}
              required
            />
          </label>
          <label>
            Quantity
            <input
              name="quantity"
              type="number"
              min="0"
              step="1"
              value={form.quantity}
              onChange={update}
              required
            />
          </label>
        </div>
        <small id="product-id-help">
          Product ID must be unique. Quantity must be a whole number.
        </small>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button className="primary" type="submit">
            {editing ? "Update Product" : "Add Product"}
          </button>
          {editing && (
            <button type="button" onClick={onCancel}>
              Cancel Edit
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
function Stats({ products }) {
  const totals = useMemo(
    () => ({
      count: products.length,
      value: products.reduce((sum, p) => sum + p.price * p.quantity, 0),
      low: products.filter((p) => p.quantity >= 1 && p.quantity <= 4).length,
    }),
    [products],
  );
  return (
    <section className="stats" aria-label="Inventory statistics">
      <article>
        <strong>{totals.count}</strong>
        <span>Total Products</span>
      </article>
      <article>
        <strong>{money(totals.value)}</strong>
        <span>Total Inventory Value</span>
      </article>
      <article>
        <strong>{totals.low}</strong>
        <span>Low Stock Products</span>
      </article>
      <p className="stats-note">
        Low Stock counts quantities 1–4; out-of-stock products are excluded.
      </p>
    </section>
  );
}
function InventoryTable({ products, onEdit, onDelete, onQuantity }) {
  if (!products.length)
    return <p className="empty">No products match your current filters.</p>;
  return (
    <div className="table-wrap">
      <table>
        <caption className="sr-only">Inventory products</caption>
        <thead>
          <tr>
            <th>Product ID</th>
            <th>Name</th>
            <th>Category</th>
            <th>Price</th>
            <th>Quantity</th>
            <th>Status</th>
            <th>Inventory Value</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td>{product.id}</td>
              <td>{product.name}</td>
              <td>{product.category}</td>
              <td>{money(product.price)}</td>
              <td>
                <div className="quantity-control">
                  <button
                    type="button"
                    aria-label={`Decrease quantity for ${product.name}`}
                    onClick={() => onQuantity(product.id, -1)}
                    disabled={product.quantity === 0}
                  >
                    −
                  </button>
                  <span aria-label={`Quantity for ${product.name}`}>
                    {product.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase quantity for ${product.name}`}
                    onClick={() => onQuantity(product.id, 1)}
                  >
                    +
                  </button>
                </div>
              </td>
              <td>
                <span
                  className={`badge ${statusFor(product.quantity).toLowerCase().replaceAll(" ", "-")}`}
                >
                  {statusFor(product.quantity)}
                </span>
              </td>
              <td>{money(product.price * product.quantity)}</td>
              <td className="row-actions">
                <button type="button" onClick={() => onEdit(product)}>
                  Edit
                </button>
                <button
                  className="danger"
                  type="button"
                  onClick={() => onDelete(product)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export default function App() {
  const [products, setProducts] = useState(readProducts);
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [storageAvailable, setStorageAvailable] = useState(true);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
    }
  }, [products]);
  const save = (product) => {
    const clash = products.some(
      (existing) =>
        existing.id.toLowerCase() === product.id.toLowerCase() &&
        existing.id !== editing?.id,
    );
    if (clash) return "Product ID must be unique.";
    setProducts((current) =>
      editing
        ? current.map((p) => (p.id === editing.id ? product : p))
        : [...current, product],
    );
    setEditing(null);
    return null;
  };
  const remove = (product) => {
    if (window.confirm(`Delete ${product.name}?`)) {
      setProducts((current) => current.filter((p) => p.id !== product.id));
      if (editing?.id === product.id) setEditing(null);
    }
  };
  const adjust = (id, amount) =>
    setProducts((current) =>
      current.map((p) => {
        const quantity = Math.max(0, p.quantity + amount);
        return p.id === id &&
          Number.isSafeInteger(quantity) &&
          Number.isFinite(p.price * quantity)
          ? { ...p, quantity }
          : p;
      }),
    );
  const visible = products.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) &&
      (category === "All Categories" || p.category === category),
  );
  return (
    <main className="page">
      <header>
        <p className="eyebrow">Inventory Management Lab</p>
        <h1>Product inventory</h1>
        <p>Track products, stock levels, and inventory value.</p>
      </header>
      {!storageAvailable && (
        <p role="status">
          Browser storage is unavailable. Records work this session but may not
          survive refresh.
        </p>
      )}
      <Stats products={products} />
      <ProductForm
        editing={editing}
        onSubmit={save}
        onCancel={() => setEditing(null)}
      />
      <section className="panel" aria-labelledby="inventory-title">
        <div className="section-heading">
          <h2 id="inventory-title">Inventory</h2>
          <span>{visible.length} shown</span>
        </div>
        <div className="filters">
          <label>
            Search product name
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products"
            />
          </label>
          <label>
            Filter category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <InventoryTable
          products={visible}
          onEdit={setEditing}
          onDelete={remove}
          onQuantity={adjust}
        />
      </section>
    </main>
  );
}
