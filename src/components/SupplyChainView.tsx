"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Boxes,
  RefreshCw,
  Plus,
  Truck,
  Package,
  AlertTriangle,
  Minus,
  Loader2,
  Building,
  Wallet,
  ClipboardList,
} from "lucide-react";
import { formatRupiah, formatDateTimeID } from "@/lib/format";

interface Supplier {
  id: string;
  name: string;
  category: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  _count?: { supplyItems: number; purchaseOrders: number };
}

interface SupplyItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  stockQty: number;
  minStock: number;
  unitCost: number;
  supplierId: string | null;
  notes: string | null;
  supplier: { id: string; name: string; phone: string | null } | null;
}

interface PurchaseOrder {
  id: string;
  code: string;
  quantity: number;
  totalCost: number;
  status: string;
  orderedAt: string;
  receivedAt: string | null;
  notes: string | null;
  supplier: { id: string; name: string; phone: string | null };
  item: { id: string; name: string; sku: string; unit: string };
}

const ITEM_CATEGORIES = ["Amenities", "Linen", "F&B", "Kebersihan", "Maintenance"];
const SUPPLIER_CATEGORIES = ["Amenities", "Linen", "F&B", "Kebersihan", "Maintenance"];

type Tab = "stok" | "supplier" | "pesanan";

export function SupplyChainView() {
  const [items, setItems] = useState<SupplyItem[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<Tab>("stok");
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Form state
  const [showItemForm, setShowItemForm] = useState(false);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [showPoForm, setShowPoForm] = useState(false);
  const [poPrefillItemId, setPoPrefillItemId] = useState<string>("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const reloadAll = useCallback(async () => {
    try {
      setRefreshing(true);
      const [invRes, supRes, poRes] = await Promise.all([
        fetch("/api/scm/inventory", { cache: "no-store" }),
        fetch("/api/scm/suppliers", { cache: "no-store" }),
        fetch("/api/scm/purchase-orders", { cache: "no-store" }),
      ]);
      const invData = (await invRes.json()) as { items: SupplyItem[] };
      const supData = (await supRes.json()) as { suppliers: Supplier[] };
      const poData = (await poRes.json()) as { purchaseOrders: PurchaseOrder[] };
      setItems(invData.items || []);
      setSuppliers(supData.suppliers || []);
      setPurchaseOrders(poData.purchaseOrders || []);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/scm/inventory", { cache: "no-store" }).then((r) => r.json() as Promise<{ items: SupplyItem[] }>),
      fetch("/api/scm/suppliers", { cache: "no-store" }).then((r) => r.json() as Promise<{ suppliers: Supplier[] }>),
      fetch("/api/scm/purchase-orders", { cache: "no-store" }).then((r) => r.json() as Promise<{ purchaseOrders: PurchaseOrder[] }>),
    ])
      .then(([invData, supData, poData]) => {
        if (!active) return;
        setItems(invData.items || []);
        setSuppliers(supData.suppliers || []);
        setPurchaseOrders(poData.purchaseOrders || []);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const lowStockItems = useMemo(
    () => items.filter((i) => i.stockQty <= i.minStock),
    [items]
  );
  const openPoValue = useMemo(
    () =>
      purchaseOrders
        .filter((p) => p.status === "DIPESAN")
        .reduce((s, p) => s + p.totalCost, 0),
    [purchaseOrders]
  );
  const stockValue = useMemo(
    () => items.reduce((s, i) => s + i.stockQty * i.unitCost, 0),
    [items]
  );

  // ---- Aksi stok ----
  const adjustStock = async (item: SupplyItem, delta: number) => {
    if (busyId) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/scm/inventory/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delta }),
      });
      if (!res.ok) throw new Error();
      showToast(
        `${item.name}: stok ${delta > 0 ? "+" : ""}${delta} ${item.unit}.`
      );
      await reloadAll();
    } catch {
      showToast("Gagal menyesuaikan stok.");
    } finally {
      setBusyId(null);
    }
  };

  const addItem = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (busyId) return;
    setBusyId("new-item");
    try {
      const res = await fetch("/api/scm/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(fd.get("name") || ""),
          sku: String(fd.get("sku") || ""),
          category: String(fd.get("category") || ""),
          unit: String(fd.get("unit") || ""),
          stockQty: Number(fd.get("stockQty") || 0),
          minStock: Number(fd.get("minStock") || 0),
          unitCost: Number(fd.get("unitCost") || 0),
          supplierId: String(fd.get("supplierId") || "") || null,
          notes: String(fd.get("notes") || ""),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error);
      showToast("Barang baru berhasil ditambahkan.");
      setShowItemForm(false);
      await reloadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menambah barang.");
    } finally {
      setBusyId(null);
    }
  };

  // ---- Aksi supplier ----
  const addSupplier = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (busyId) return;
    setBusyId("new-supplier");
    try {
      const res = await fetch("/api/scm/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(fd.get("name") || ""),
          category: String(fd.get("category") || ""),
          contactName: String(fd.get("contactName") || ""),
          phone: String(fd.get("phone") || ""),
          email: String(fd.get("email") || ""),
          address: String(fd.get("address") || ""),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error);
      showToast("Supplier baru berhasil dicatat.");
      setShowSupplierForm(false);
      await reloadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menambah supplier.");
    } finally {
      setBusyId(null);
    }
  };

  // ---- Aksi PO ----
  const createPo = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (busyId) return;
    setBusyId("new-po");
    try {
      const res = await fetch("/api/scm/purchase-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierId: String(fd.get("supplierId") || ""),
          itemId: String(fd.get("itemId") || ""),
          quantity: Number(fd.get("quantity") || 0),
          notes: String(fd.get("notes") || ""),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error);
      showToast("Pesanan pembelian dibuat dengan status DIPESAN.");
      setShowPoForm(false);
      setPoPrefillItemId("");
      await reloadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal membuat PO.");
    } finally {
      setBusyId(null);
    }
  };

  const setPoStatus = async (po: PurchaseOrder, status: "DITERIMA" | "DIBATALKAN") => {
    if (busyId) return;
    setBusyId(po.id);
    try {
      const res = await fetch(`/api/scm/purchase-orders/${po.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error);
      showToast(
        status === "DITERIMA"
          ? `${po.code} diterima — stok ${po.item.name} bertambah ${po.quantity} ${po.item.unit}.`
          : `${po.code} dibatalkan.`
      );
      await reloadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mengubah status PO.");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="h-52 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Boxes className="h-6 w-6 text-teal-600" />
            <h1 className="text-xl font-black text-slate-900 sm:text-2xl">
              Supply Chain Management (SCM)
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Kelola stok amenities, linen &amp; kebutuhan operasional, data supplier,
            serta pesanan pembelian — terhubung langsung dengan housekeeping (ERP).
          </p>
        </div>
        <button
          type="button"
          onClick={reloadAll}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* KPI */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-xs">
          <div className="text-xs font-extrabold uppercase text-slate-500">
            Total SKU
          </div>
          <div className="mt-1 text-3xl font-black text-slate-900">{items.length}</div>
        </div>
        <div className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-center shadow-xs">
          <div className="flex items-center justify-center gap-1 text-xs font-extrabold uppercase text-red-800">
            <AlertTriangle className="h-3.5 w-3.5" /> Stok Kritis
          </div>
          <div className="mt-1 text-3xl font-black text-red-700">
            {lowStockItems.length}
          </div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center shadow-xs">
          <div className="text-xs font-extrabold uppercase text-amber-900">
            PO Dipesan
          </div>
          <div className="mt-1 text-3xl font-black text-amber-950">
            {purchaseOrders.filter((p) => p.status === "DIPESAN").length}
          </div>
          <div className="text-[11px] font-semibold text-amber-900">
            Nilai {formatRupiah(openPoValue)}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center shadow-xs">
          <div className="text-xs font-extrabold uppercase text-emerald-800">
            Nilai Stok Gudang
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-900">
            {formatRupiah(stockValue)}
          </div>
        </div>
      </section>

      {toast && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          <ClipboardList className="h-5 w-5 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        {(
          [
            { key: "stok", label: "Stok Barang", icon: Package },
            { key: "supplier", label: "Supplier", icon: Building },
            { key: "pesanan", label: "Pesanan Pembelian", icon: Truck },
          ] as const
        ).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-black transition ${
              tab === key
                ? "bg-teal-500 text-white shadow-sm"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* ================= TAB STOK ================= */}
      {tab === "stok" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-black text-slate-900">
              Inventori Barang Operasional
            </h2>
            <button
              type="button"
              onClick={() => setShowItemForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-black text-white shadow-sm transition hover:bg-teal-600"
            >
              <Plus className="h-4 w-4" /> Barang Baru
            </button>
          </div>

          {showItemForm && (
            <form
              onSubmit={addItem}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-3"
            >
              <label className="text-xs font-bold text-slate-600">
                Nama Barang *
                <input
                  name="name"
                  required
                  placeholder="Sabun Handuk 30gr"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                SKU (unik) *
                <input
                  name="sku"
                  required
                  placeholder="AMN-SBN-001"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Kategori *
                <select
                  name="category"
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                >
                  {ITEM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-slate-600">
                Satuan *
                <input
                  name="unit"
                  required
                  placeholder="pcs / pack / box / liter"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Stok Awal
                <input
                  name="stockQty"
                  type="number"
                  min={0}
                  defaultValue={0}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Batas Stok Minimum
                <input
                  name="minStock"
                  type="number"
                  min={0}
                  defaultValue={10}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Harga Modal / Satuan (Rp)
                <input
                  name="unitCost"
                  type="number"
                  min={0}
                  defaultValue={0}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Supplier
                <select
                  name="supplierId"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                >
                  <option value="">— Tanpa supplier —</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={busyId === "new-item"}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-black text-white transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  {busyId === "new-item" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Simpan Barang
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              const isLow = item.stockQty <= item.minStock;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-2xl border-2 bg-white p-5 shadow-sm ${
                    isLow ? "border-red-300 ring-2 ring-red-100" : "border-slate-200"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-black text-slate-900">
                          {item.name}
                        </h3>
                        <div className="text-[11px] font-semibold text-slate-400">
                          {item.sku}
                        </div>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-black uppercase text-slate-600">
                        {item.category}
                      </span>
                    </div>

                    <div className="mt-3 flex items-end gap-1">
                      <span
                        className={`text-3xl font-black ${
                          isLow ? "text-red-700" : "text-slate-900"
                        }`}
                      >
                        {item.stockQty}
                      </span>
                      <span className="pb-1 text-xs font-bold text-slate-500">
                        {item.unit} (min. {item.minStock})
                      </span>
                    </div>

                    <div className="mt-2 space-y-1 text-xs font-semibold text-slate-500">
                      <div>Harga modal: {formatRupiah(item.unitCost)}/{item.unit}</div>
                      <div>
                        Supplier:{" "}
                        {item.supplier ? (
                          <span className="font-bold text-slate-700">
                            {item.supplier.name}
                          </span>
                        ) : (
                          "—"
                        )}
                      </div>
                    </div>

                    {isLow && (
                      <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-[11px] font-bold text-red-800">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Stok di bawah batas minimum — segera pesan ulang.
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      disabled={busyId === item.id || item.stockQty === 0}
                      onClick={() => adjustStock(item, -1)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs font-black text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Minus className="h-3.5 w-3.5" /> Pakai
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => adjustStock(item, 1)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs font-black text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" /> Tambah
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPoPrefillItemId(item.id);
                        setTab("pesanan");
                        setShowPoForm(true);
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-teal-500 px-2 py-2 text-xs font-black text-white transition hover:bg-teal-600"
                    >
                      <Truck className="h-3.5 w-3.5" /> Pesan
                    </button>
                  </div>
                </div>
              );
            })}
            {items.length === 0 && (
              <p className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm font-semibold text-slate-500">
                Belum ada barang. Tambahkan barang operasional pertama Anda.
              </p>
            )}
          </div>
        </section>
      )}

      {/* ================= TAB SUPPLIER ================= */}
      {tab === "supplier" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-black text-slate-900">Direktori Supplier</h2>
            <button
              type="button"
              onClick={() => setShowSupplierForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-black text-white shadow-sm transition hover:bg-teal-600"
            >
              <Plus className="h-4 w-4" /> Supplier Baru
            </button>
          </div>

          {showSupplierForm && (
            <form
              onSubmit={addSupplier}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-3"
            >
              <label className="text-xs font-bold text-slate-600">
                Nama Supplier *
                <input
                  name="name"
                  required
                  placeholder="CV. Amenity Nusantara"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Kategori *
                <select
                  name="category"
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                >
                  {SUPPLIER_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-slate-600">
                Nama Kontak
                <input
                  name="contactName"
                  placeholder="Nama sales / pemilik"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                No. HP / WhatsApp
                <input
                  name="phone"
                  placeholder="0812xxxxxxx"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Email
                <input
                  name="email"
                  type="email"
                  placeholder="sales@supplier.co.id"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Alamat
                <input
                  name="address"
                  placeholder="Kota / alamat singkat"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <div className="flex items-end md:col-span-3">
                <button
                  type="submit"
                  disabled={busyId === "new-supplier"}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-black text-white transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  {busyId === "new-supplier" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Simpan Supplier
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {suppliers.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-black text-slate-900">{s.name}</h3>
                    <div className="text-xs font-semibold text-slate-500">
                      {s.contactName || "Kontak belum dicatat"}
                    </div>
                  </div>
                  <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-black uppercase text-blue-800">
                    {s.category}
                  </span>
                </div>
                <div className="mt-3 space-y-1 text-xs font-semibold text-slate-500">
                  <div>📞 {s.phone || "—"}</div>
                  <div>✉️ {s.email || "—"}</div>
                  <div>📍 {s.address || "—"}</div>
                </div>
                <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3 text-[11px] font-bold text-slate-600">
                  <span className="rounded-lg bg-slate-100 px-2 py-1">
                    {s._count?.supplyItems ?? 0} barang
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2 py-1">
                    {s._count?.purchaseOrders ?? 0} PO
                  </span>
                </div>
              </div>
            ))}
            {suppliers.length === 0 && (
              <p className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm font-semibold text-slate-500">
                Belum ada supplier. Catat supplier mitra pertama Anda.
              </p>
            )}
          </div>
        </section>
      )}

      {/* ================= TAB PESANAN ================= */}
      {tab === "pesanan" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-black text-slate-900">
              Pesanan Pembelian (Purchase Order)
            </h2>
            <button
              type="button"
              onClick={() => setShowPoForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-black text-white shadow-sm transition hover:bg-teal-600"
            >
              <Plus className="h-4 w-4" /> Buat PO
            </button>
          </div>

          {showPoForm && (
            <form
              onSubmit={createPo}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-4"
            >
              <label className="text-xs font-bold text-slate-600">
                Supplier *
                <select
                  name="supplierId"
                  required
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                >
                  <option value="">— Pilih supplier —</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-slate-600">
                Barang *
                <select
                  name="itemId"
                  required
                  defaultValue={poPrefillItemId}
                  key={poPrefillItemId}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                >
                  <option value="">— Pilih barang —</option>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({i.stockQty} {i.unit})
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-slate-600">
                Jumlah *
                <input
                  name="quantity"
                  type="number"
                  min={1}
                  required
                  defaultValue={1}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <label className="text-xs font-bold text-slate-600">
                Catatan
                <input
                  name="notes"
                  placeholder="Contoh: pengiriman hari Jumat"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </label>
              <div className="flex items-end md:col-span-4">
                <button
                  type="submit"
                  disabled={busyId === "new-po"}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-black text-white transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  {busyId === "new-po" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Truck className="h-4 w-4" />
                  )}
                  Buat Pesanan (DIPESAN)
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {purchaseOrders.map((po) => {
              const isBusy = busyId === po.id;
              return (
                <div
                  key={po.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-black text-slate-700">
                        {po.code}
                      </span>
                      {po.status === "DIPESAN" && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-900">
                          DIPESAN
                        </span>
                      )}
                      {po.status === "DITERIMA" && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800">
                          DITERIMA
                        </span>
                      )}
                      {po.status === "DIBATALKAN" && (
                        <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-extrabold text-red-800">
                          DIBATALKAN
                        </span>
                      )}
                    </div>
                    <div className="mt-2 text-sm font-bold text-slate-900">
                      {po.item.name} — {po.quantity} {po.item.unit}
                    </div>
                    <div className="text-xs font-semibold text-slate-500">
                      Supplier: {po.supplier.name} • Dipesan{" "}
                      {formatDateTimeID(po.orderedAt)}
                      {po.receivedAt
                        ? ` • Diterima ${formatDateTimeID(po.receivedAt)}`
                        : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-[11px] font-bold uppercase text-slate-400">
                        Nilai PO
                      </div>
                      <div className="text-sm font-black text-slate-900">
                        {formatRupiah(po.totalCost)}
                      </div>
                    </div>
                    {po.status === "DIPESAN" && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setPoStatus(po, "DITERIMA")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white transition hover:bg-emerald-500 disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Package className="h-4 w-4" />
                          )}
                          Terima (Stok +)
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setPoStatus(po, "DIBATALKAN")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                        >
                          Batalkan
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            {purchaseOrders.length === 0 && (
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <Wallet className="h-8 w-8 text-slate-300" />
                <p className="text-sm font-semibold text-slate-500">
                  Belum ada pesanan pembelian. Buat PO untuk mengisi ulang stok.
                </p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
