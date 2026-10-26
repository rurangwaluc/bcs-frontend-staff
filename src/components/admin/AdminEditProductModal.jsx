"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "../../lib/api";

export default function AdminEditProductModal({ product, onClose, onSaved }) {
  const [name, setName] = useState("");
  const [quantityChange, setQuantityChange] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setName(String(product?.name ?? ""));
    setQuantityChange("");
    setReason("");
    setError("");
    setSuccess("");
  }, [product]);

  if (!product) return null;

  const id = Number(product.id);
  const currentQuantity = Number(product.qtyOnHand ?? product.qty_on_hand ?? 0);
  const busy = !!saving;

  async function updateName(event) {
    event.preventDefault();
    const cleaned = name.trim();
    if (!cleaned || cleaned.length > 160 || cleaned === String(product.name || "").trim()) {
      setError("Enter a different product name (1–160 characters).");
      return;
    }
    setSaving("name");
    setError("");
    setSuccess("");
    try {
      await apiFetch(`/products/${id}`, { method: "PATCH", body: { name: cleaned } });
      setSuccess("Product name updated. The change is recorded in audit history.");
      await onSaved?.();
      onClose?.();
    } catch (err) {
      setError(err?.data?.error || err?.message || "Could not update product name.");
    } finally {
      setSaving("");
    }
  }

  async function adjustQuantity(event) {
    event.preventDefault();
    const change = Number(quantityChange);
    const why = reason.trim();
    if (!Number.isSafeInteger(change) || change === 0) {
      setError("Enter a non-zero whole-number quantity change.");
      return;
    }
    if (why.length < 3) {
      setError("Enter a reason (at least 3 characters).");
      return;
    }
    setSaving("quantity");
    setError("");
    setSuccess("");
    try {
      await apiFetch("/inventory/adjust", {
        method: "POST",
        body: { productId: id, qtyChange: change, reason: why },
      });
      setSuccess("Stock adjustment recorded in audit history.");
      await onSaved?.();
      onClose?.();
    } catch (err) {
      setError(err?.data?.error || err?.message || "Could not adjust quantity.");
    } finally {
      setSaving("");
    }
  }

  const field = "w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 text-sm text-[var(--app-fg)] outline-none focus:ring-2 focus:ring-[var(--border-strong)]";
  const button = "rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold text-[var(--app-fg)] disabled:opacity-50";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 sm:p-6" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose?.(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="admin-edit-product-title" className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--app-bg)] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="admin-edit-product-title" className="text-lg font-bold text-[var(--app-fg)]">Edit product</h2>
            <p className="mt-1 text-sm app-muted">Product #{id} / {product.sku || "No SKU"}</p>
          </div>
          <button type="button" className={button} disabled={busy} onClick={onClose}>Close</button>
        </div>

        {error && <div role="alert" className="mt-4 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-sm text-[var(--danger-fg)]">{error}</div>}
        {success && <div role="status" className="mt-4 text-sm text-[var(--success-fg)]">{success}</div>}

        <form onSubmit={updateName} className="mt-5 space-y-3 border-b border-[var(--border)] pb-5">
          <label htmlFor="admin-edit-name" className="block text-sm font-semibold text-[var(--app-fg)]">Product name</label>
          <input id="admin-edit-name" className={field} maxLength={160} required value={name} disabled={busy} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className={`${button} bg-[var(--card-2)]`} disabled={busy || name.trim() === String(product.name || "").trim()}>{saving === "name" ? "Saving…" : "Save name"}</button>
        </form>

        <form onSubmit={adjustQuantity} className="mt-5 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--app-fg)]">Adjust stock quantity</h3>
            <p className="mt-1 text-sm app-muted">Currently recorded: {currentQuantity.toLocaleString()} units. Enter +5 to add five, or -2 to remove two. Stock is adjusted, not overwritten.</p>
          </div>
          <label htmlFor="admin-edit-qty" className="block text-sm font-semibold text-[var(--app-fg)]">Quantity change</label>
          <input id="admin-edit-qty" className={field} type="number" step="1" required placeholder="e.g. +5 or -2" value={quantityChange} disabled={busy} onChange={(e) => setQuantityChange(e.target.value)} />
          <label htmlFor="admin-edit-reason" className="block text-sm font-semibold text-[var(--app-fg)]">Reason for adjustment</label>
          <textarea id="admin-edit-reason" className={field} rows={2} required minLength={3} placeholder="Count correction, damaged stock, etc." value={reason} disabled={busy} onChange={(e) => setReason(e.target.value)} />
          <button type="submit" className={`${button} bg-[var(--card-2)]`} disabled={busy}>{saving === "quantity" ? "Recording…" : "Record stock adjustment"}</button>
        </form>
        <p className="mt-4 text-xs app-muted">Every submitted change uses existing BCS audit logging. Product and stock changes are saved separately.</p>
      </div>
    </div>
  );
}
