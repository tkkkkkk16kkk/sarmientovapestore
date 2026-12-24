"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type OrderItem = {
  id?: string;
  name: string;
  price: number;
  cost_price?: number;
  qty: number;
};

type Order = {
  id: string;
  customer_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  items: OrderItem[];
  total: number;
  status: string;
  payment_method: string | null;
  created_at: string;
  delivered_at: string | null;
};

type ProductOption = {
  id: string;
  name: string;
  price: number;
  cost_price: number | null;
  stock: number;
};

type Withdrawal = {
  id: string;
  amount: number;
  note: string | null;
  created_at: string;
};

type Filter = "pendientes" | "mp" | "efectivo" | "entregados" | "historial";
type Period = "hoy" | "semana" | "mes" | "todo";

const INCOME_PREFIX = "[INGRESO] ";
const isIncome = (w: Withdrawal) => (w.note ?? "").startsWith(INCOME_PREFIX);
const cleanMovementNote = (note: string | null) =>
  (note ?? "").replace(INCOME_PREFIX, "").trim() || "Movimiento";

const money = (n: number) =>
  "$" + Number(n || 0).toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const inputCls =
  "w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-fuchsia-500";

function getLocalDateTimeInput() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function PedidosPage() {
  const [logged, setLogged] = useState<boolean | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [filter, setFilter] = useState<Filter>("pendientes");
  const [period, setPeriod] = useState<Period>("mes");
  const [bounds, setBounds] = useState<{ today: number; week: number; month: number } | null>(null);

  // Modal venta manual
  const [showManual, setShowManual] = useState(false);
  const [selProductId, setSelProductId] = useState("");
  const [manualQty, setManualQty] = useState(1);
  const [manualMethod, setManualMethod] = useState<"efectivo" | "mercadopago">("efectivo");
  const [manualCustomer, setManualCustomer] = useState("");
  const [manualCustomPrice, setManualCustomPrice] = useState("");
  const [manualHasShipping, setManualHasShipping] = useState(false);
  const [manualShippingCost, setManualShippingCost] = useState("2000");
  const [manualDateTime, setManualDateTime] = useState("");
  const [savingManual, setSavingManual] = useState(false);

  // Modal retiro / ingreso de dinero
  const [cashMode, setCashMode] = useState<"retiro" | "ingreso" | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawNote, setWithdrawNote] = useState("");
  const [withdrawMethod, setWithdrawMethod] = useState<"Efectivo" | "Mercado Pago">("Efectivo");
  const [savingWithdraw, setSavingWithdraw] = useState(false);
  const [showWithdrawList, setShowWithdrawList] = useState(false);

  const load = useCallback(async () => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    setBounds({
      today: startOfToday,
      week: startOfToday - 6 * 24 * 3600 * 1000,
      month: new Date(now.getFullYear(), now.getMonth(), 1).getTime(),
    });

    const [{ data: ord }, { data: prods }, { data: withd }] = await Promise.all([
      supabase
        .from("orders")
        .select("*")
        .in("status", ["pagado", "efectivo"])
        .order("created_at", { ascending: false }),
      supabase
        .from("products")
        .select("id,name,price,cost_price,stock")
        .order("name", { ascending: true }),
      supabase
        .from("withdrawals")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);
    setOrders((ord as Order[]) ?? []);
    setWithdrawals((withd as Withdrawal[]) ?? []);
    const list = (prods as ProductOption[]) ?? [];
    setProducts(list);
    setSelProductId((prev) => prev || list[0]?.id || "");
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setLogged(!!data.session);
      if (data.session) load();
    });
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  const currentCostMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products) {
      m.set(p.id, Number(p.cost_price || 0));
      m.set(p.name.toLowerCase(), Number(p.cost_price || 0));
    }
    return m;
  }, [products]);

  const getOrderFinancials = useCallback(
    (o: Order) => {
      let productRevenue = 0;
      let productCost = 0;
      let shipping = 0;

      for (const it of o.items ?? []) {
        const lineTotal = Number(it.price || 0) * Number(it.qty || 1);
        if (it.id === "envio" || it.name.toLowerCase().includes("envío")) {
          shipping += lineTotal;
          continue;
        }
        productRevenue += lineTotal;
        const unitCost =
          it.cost_price !== undefined && it.cost_price !== null
            ? Number(it.cost_price)
            : (it.id ? currentCostMap.get(it.id) : undefined) ??
              currentCostMap.get(it.name.toLowerCase()) ??
              0;
        productCost += unitCost * Number(it.qty || 1);
      }

      return {
        productRevenue,
        productCost,
        profit: productRevenue - productCost,
        shipping,
      };
    },
    [currentCostMap]
  );

  const periodMovements = useMemo(() => {
    return withdrawals.filter((w) => {
      const t = new Date(w.created_at).getTime();
      if (bounds) {
        if (period === "hoy" && t < bounds.today) return false;
        if (period === "semana" && t < bounds.week) return false;
        if (period === "mes" && t < bounds.month) return false;
      }
      return true;
    });
  }, [withdrawals, period, bounds]);

  const stats = useMemo(() => {
    let revenue = 0;
    let cost = 0;
    let profit = 0;
    let shipping = 0;
    let units = 0;
    let count = 0;

    for (const o of orders) {
      const t = new Date(o.created_at).getTime();
      if (bounds) {
        if (period === "hoy" && t < bounds.today) continue;
        if (period === "semana" && t < bounds.week) continue;
        if (period === "mes" && t < bounds.month) continue;
      }

      const f = getOrderFinancials(o);
      revenue += f.productRevenue;
      cost += f.productCost;
      profit += f.profit;
      shipping += f.shipping;
      count += 1;
      for (const it of o.items ?? []) {
        if (it.id !== "envio" && !it.name.toLowerCase().includes("envío")) {
          units += Number(it.qty || 1);
        }
      }
    }

    let withdrawn = 0;
    let addedCash = 0;
    for (const m of periodMovements) {
      if (isIncome(m)) {
        addedCash += Number(m.amount || 0);
      } else {
        withdrawn += Number(m.amount || 0);
      }
    }

    const availableCash = revenue + shipping + addedCash - withdrawn;
    const netProfitAfterWithdrawals = profit + addedCash - withdrawn;

    return {
      revenue,
      cost,
      profit,
      shipping,
      units,
      count,
      withdrawn,
      addedCash,
      availableCash,
      netProfitAfterWithdrawals,
    };
  }, [orders, period, bounds, getOrderFinancials, periodMovements]);

  // Listado plano de cada producto vendido con su fecha y hora
  const salesHistoryRows = useMemo(() => {
    const rows: {
      rowKey: string;
      orderId: string;
      createdAt: string;
      productName: string;
      qty: number;
      lineRevenue: number;
      lineProfit: number;
      customerName: string;
      paymentMethod: string | null;
      hasShipping: boolean;
      isManual: boolean;
    }[] = [];

    for (const o of orders) {
      const fin = getOrderFinancials(o);
      const hasShipping = fin.shipping > 0 || o.address === "Venta manual (con envío)";
      const isManual = !!o.address?.startsWith("Venta manual");

      (o.items ?? []).forEach((it, idx) => {
        if (it.id === "envio" || it.name.toLowerCase().includes("envío")) return;
        const q = Number(it.qty || 1);
        const lineRev = Number(it.price || 0) * q;
        const unitCost =
          it.cost_price !== undefined && it.cost_price !== null
            ? Number(it.cost_price)
            : (it.id ? currentCostMap.get(it.id) : undefined) ??
              currentCostMap.get(it.name.toLowerCase()) ??
              0;

        rows.push({
          rowKey: `${o.id}-${idx}`,
          orderId: o.id,
          createdAt: o.created_at,
          productName: it.name,
          qty: q,
          lineRevenue: lineRev,
          lineProfit: lineRev - unitCost * q,
          customerName: o.customer_name,
          paymentMethod: o.payment_method,
          hasShipping,
          isManual,
        });
      });
    }

    return rows;
  }, [orders, getOrderFinancials, currentCostMap]);

  async function markDelivered(o: Order) {
    await supabase.from("orders").update({ delivered_at: new Date().toISOString() }).eq("id", o.id);
    if (o.payment_method === "efectivo" && !o.address?.startsWith("Venta manual")) {
      for (const it of o.items ?? []) {
        if (!it.id || it.id === "envio") continue;
        await supabase.rpc("decrement_stock", { p_id: it.id, p_qty: it.qty });
      }
    }
    load();
  }

  async function submitManualSale(e: React.FormEvent) {
    e.preventDefault();
    const prod = products.find((p) => p.id === selProductId);
    if (!prod) return;
    setSavingManual(true);

    const qty = Math.max(1, Math.floor(Number(manualQty)));
    const unitPrice = manualCustomPrice !== "" ? Number(manualCustomPrice) : Number(prod.price);
    const unitCost = Number(prod.cost_price || 0);
    const shipCost = manualHasShipping ? Math.max(0, Number(manualShippingCost || 0)) : 0;
    const total = Math.round((unitPrice * qty + shipCost) * 100) / 100;
    const saleIso = manualDateTime ? new Date(manualDateTime).toISOString() : new Date().toISOString();

    const saleItems: OrderItem[] = [
      {
        id: prod.id,
        name: prod.name,
        price: unitPrice,
        cost_price: unitCost,
        qty,
      },
    ];

    if (manualHasShipping) {
      saleItems.push({
        id: "envio",
        name: "Envío a domicilio",
        price: shipCost,
        cost_price: 0,
        qty: 1,
      });
    }

    const { error } = await supabase.from("orders").insert({
      id: crypto.randomUUID(),
      customer_name: manualCustomer.trim() || "Venta directa",
      phone: "",
      email: "",
      address: manualHasShipping ? "Venta manual (con envío)" : "Venta manual",
      items: saleItems,
      total,
      payment_method: manualMethod,
      status: manualMethod === "mercadopago" ? "pagado" : "efectivo",
      created_at: saleIso,
      paid_at: saleIso,
      delivered_at: saleIso,
    });

    if (!error) {
      const { error: stockErr } = await supabase.rpc("decrement_stock", { p_id: prod.id, p_qty: qty });
      if (stockErr) {
        alert("Venta guardada, pero falló el descuento de stock: " + stockErr.message);
      }
      setManualCustomer("");
      setManualCustomPrice("");
      setManualQty(1);
      setManualHasShipping(false);
      setShowManual(false);
      await load();
    } else {
      alert("Error al registrar venta: " + error.message);
    }
    setSavingManual(false);
  }

  async function submitCashMovement(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(withdrawAmount);
    if (!amount || amount <= 0 || !cashMode) return;
    setSavingWithdraw(true);

    const cleanNote = withdrawNote.trim();
    const baseNote = cleanNote ? `${withdrawMethod} · ${cleanNote}` : withdrawMethod;
    const finalNote = cashMode === "ingreso" ? `${INCOME_PREFIX}${baseNote}` : baseNote;

    const { error } = await supabase.from("withdrawals").insert({
      amount: Math.round(amount * 100) / 100,
      note: finalNote,
    });

    if (!error) {
      setWithdrawAmount("");
      setWithdrawNote("");
      setCashMode(null);
      await load();
    } else {
      alert("Error al registrar movimiento: " + error.message);
    }
    setSavingWithdraw(false);
  }

  async function deleteWithdrawal(id: string) {
    if (!confirm("¿Eliminar este movimiento y ajustar las cuentas automáticamente?")) return;
    const { error } = await supabase.from("withdrawals").delete().eq("id", id);
    if (!error) {
      await load();
    } else {
      alert("No se pudo eliminar: " + error.message);
    }
  }

  const visible = orders.filter((o) => {
    const done = !!o.delivered_at;
    if (filter === "entregados") return done;
    if (done) return false;
    if (filter === "mp") return o.payment_method === "mercadopago";
    if (filter === "efectivo") return o.payment_method === "efectivo";
    return true;
  });

  const pendientes = orders.filter((o) => !o.delivered_at).length;
  const entregadosCount = orders.filter((o) => !!o.delivered_at).length;
  const selectedProd = products.find((p) => p.id === selProductId);
  const manualUnitPrice =
    manualCustomPrice !== "" ? Number(manualCustomPrice) : Number(selectedProd?.price || 0);
  const manualShipAmount = manualHasShipping ? Math.max(0, Number(manualShippingCost || 0)) : 0;
  const manualEstTotal = manualUnitPrice * Math.max(1, manualQty) + manualShipAmount;
  const manualEstProfit =
    (manualUnitPrice - Number(selectedProd?.cost_price || 0)) * Math.max(1, manualQty);

  const previewAmount = Number(withdrawAmount) || 0;
  const previewRemaining =
    cashMode === "ingreso"
      ? stats.availableCash + previewAmount
      : stats.availableCash - previewAmount;

  if (logged === null) {
    return <main className="grid min-h-dvh place-items-center bg-zinc-950 text-zinc-400">Cargando...</main>;
  }
  if (!logged) {
    return (
      <main className="grid min-h-dvh place-items-center bg-zinc-950 px-6 text-center text-white">
        <p>
          Primero entrá al <a href="/admin" className="text-fuchsia-400 underline">panel de administración</a>.
        </p>
      </main>
    );
  }

  const tabs: { id: Filter; label: string }[] = [
    { id: "pendientes", label: `Por entregar (${pendientes})` },
    { id: "mp", label: "💳 Mercado Pago" },
    { id: "efectivo", label: "💵 Efectivo" },
    { id: "entregados", label: `Entregados (${entregadosCount})` },
    { id: "historial", label: `📋 Historial de ventas (${salesHistoryRows.length})` },
  ];

  const periods: { id: Period; label: string }[] = [
    { id: "hoy", label: "Hoy" },
    { id: "semana", label: "7 días" },
    { id: "mes", label: "Este mes" },
    { id: "todo", label: "Todo" },
  ];

  return (
    <main className="min-h-dvh bg-zinc-950 px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">Pedidos y Ganancias</h1>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setShowManual((v) => {
                  const next = !v;
                  if (next) setManualDateTime(getLocalDateTimeInput());
                  return next;
                });
                setCashMode(null);
              }}
              className="rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 px-4 py-2 text-sm font-bold text-white shadow-lg transition hover:brightness-110"
            >
              {showManual ? "Cerrar" : "+ Registrar venta"}
            </button>
            <button
              onClick={() => {
                setCashMode((m) => (m === "ingreso" ? null : "ingreso"));
                setShowManual(false);
              }}
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-bold text-emerald-300 transition hover:bg-emerald-500/25"
            >
              {cashMode === "ingreso" ? "Cerrar" : "+ Añadir dinero"}
            </button>
            <button
              onClick={() => {
                setCashMode((m) => (m === "retiro" ? null : "retiro"));
                setShowManual(false);
              }}
              className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-sm font-bold text-amber-300 transition hover:bg-amber-500/25"
            >
              {cashMode === "retiro" ? "Cerrar" : "− Retirar dinero"}
            </button>
            <button onClick={load} className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5">
              Actualizar
            </button>
            <a href="/admin" className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5">
              Volver
            </a>
          </div>
        </div>

        {/* FORMULARIO AÑADIR / RETIRAR DINERO */}
        {cashMode && (
          <form
            onSubmit={submitCashMovement}
            className={`space-y-4 rounded-3xl border bg-zinc-900/90 p-5 ${
              cashMode === "ingreso" ? "border-emerald-500/40" : "border-amber-500/40"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-white">
                {cashMode === "ingreso" ? "Añadir dinero a caja" : "Registrar retiro de caja"}
              </h2>
              <span className={`text-xs ${cashMode === "ingreso" ? "text-emerald-300" : "text-amber-300"}`}>
                Disponible actual ({periods.find((p) => p.id === period)?.label}):{" "}
                <strong>{money(stats.availableCash)}</strong>
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs text-zinc-400">
                {cashMode === "ingreso" ? "Monto a añadir ($)" : "Monto a retirar ($)"}
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  placeholder="Ej: 15000"
                  className={`${inputCls} mt-1`}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                />
              </label>

              <label className="text-xs text-zinc-400">
                {cashMode === "ingreso" ? "Destino" : "Origen"}
                <select
                  className={`${inputCls} mt-1`}
                  value={withdrawMethod}
                  onChange={(e) => setWithdrawMethod(e.target.value as "Efectivo" | "Mercado Pago")}
                >
                  <option value="Efectivo">💵 Efectivo</option>
                  <option value="Mercado Pago">💳 Mercado Pago</option>
                </select>
              </label>

              <label className="text-xs text-zinc-400">
                Motivo / Nota (opcional)
                <input
                  type="text"
                  placeholder={cashMode === "ingreso" ? "Ej: Aporte inicial / Cambio" : "Ej: Retiro personal / Stock"}
                  className={`${inputCls} mt-1`}
                  value={withdrawNote}
                  onChange={(e) => setWithdrawNote(e.target.value)}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <div className="text-sm text-zinc-400">
                Caja después del movimiento:{" "}
                <strong className="text-white">{money(previewRemaining)}</strong>
              </div>
              <button
                type="submit"
                disabled={savingWithdraw || !withdrawAmount || Number(withdrawAmount) <= 0}
                className={`rounded-xl px-5 py-2.5 text-sm font-bold text-black transition disabled:opacity-50 ${
                  cashMode === "ingreso"
                    ? "bg-emerald-400 hover:bg-emerald-300"
                    : "bg-amber-400 hover:bg-amber-300"
                }`}
              >
                {savingWithdraw
                  ? "Guardando..."
                  : cashMode === "ingreso"
                  ? "Confirmar ingreso"
                  : "Confirmar retiro"}
              </button>
            </div>
          </form>
        )}

        {/* FORMULARIO VENTA MANUAL */}
        {showManual && (
          <form
            onSubmit={submitManualSale}
            className="space-y-4 rounded-3xl border border-fuchsia-500/40 bg-zinc-900/90 p-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Registrar venta manual (Instagram / Local)</h2>
              <span className="text-xs text-zinc-400">Descuenta stock automáticamente</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs text-zinc-400 sm:col-span-2">
                Producto vendido
                <select
                  className={`${inputCls} mt-1`}
                  value={selProductId}
                  onChange={(e) => {
                    setSelProductId(e.target.value);
                    setManualCustomPrice("");
                  }}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {money(p.price)} (Stock: {p.stock})
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs text-zinc-400">
                Cantidad
                <input
                  type="number"
                  min={1}
                  max={99}
                  className={`${inputCls} mt-1`}
                  value={manualQty}
                  onChange={(e) => setManualQty(Number(e.target.value))}
                  required
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs text-zinc-400">
                Precio cobrado c/u ($)
                <input
                  type="number"
                  step="0.01"
                  className={`${inputCls} mt-1`}
                  placeholder={selectedProd ? String(selectedProd.price) : "0"}
                  value={manualCustomPrice}
                  onChange={(e) => setManualCustomPrice(e.target.value)}
                />
              </label>

              <label className="text-xs text-zinc-400">
                Medio de pago
                <select
                  className={`${inputCls} mt-1`}
                  value={manualMethod}
                  onChange={(e) => setManualMethod(e.target.value as "efectivo" | "mercadopago")}
                >
                  <option value="efectivo">💵 Efectivo</option>
                  <option value="mercadopago">💳 Mercado Pago / Transf.</option>
                </select>
              </label>

              <label className="text-xs text-zinc-400">
                Cliente (opcional)
                <input
                  type="text"
                  className={`${inputCls} mt-1`}
                  placeholder="Ej: Juan (@juan_ig)"
                  value={manualCustomer}
                  onChange={(e) => setManualCustomer(e.target.value)}
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs text-zinc-400">
                Entrega
                <select
                  className={`${inputCls} mt-1`}
                  value={manualHasShipping ? "si" : "no"}
                  onChange={(e) => setManualHasShipping(e.target.value === "si")}
                >
                  <option value="no">🏪 Sin envío (retira)</option>
                  <option value="si">🚚 Con envío</option>
                </select>
              </label>

              {manualHasShipping && (
                <label className="text-xs text-zinc-400">
                  Costo del envío ($)
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className={`${inputCls} mt-1`}
                    value={manualShippingCost}
                    onChange={(e) => setManualShippingCost(e.target.value)}
                    required
                  />
                </label>
              )}

              <label className={`text-xs text-zinc-400 ${manualHasShipping ? "" : "sm:col-span-2"}`}>
                Fecha y hora de la venta
                <input
                  type="datetime-local"
                  className={`${inputCls} mt-1`}
                  value={manualDateTime}
                  onChange={(e) => setManualDateTime(e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <div className="text-sm">
                <span className="text-zinc-400">Total venta: </span>
                <strong className="text-white">{money(manualEstTotal)}</strong>
                {manualHasShipping && (
                  <span className="ml-1 text-xs text-fuchsia-300">(incl. envío)</span>
                )}
                <span className="mx-2 text-zinc-600">·</span>
                <span className="text-zinc-400">Ganancia neta: </span>
                <strong className={manualEstProfit >= 0 ? "text-emerald-400" : "text-red-400"}>
                  {money(manualEstProfit)}
                </strong>
              </div>
              <button
                type="submit"
                disabled={savingManual || !selProductId}
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-emerald-400 disabled:opacity-50"
              >
                {savingManual ? "Guardando..." : "Guardar venta"}
              </button>
            </div>
          </form>
        )}

        {/* RESUMEN DE GANANCIAS */}
        <section className="space-y-3 rounded-3xl border border-white/10 bg-white/5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">Resumen de caja y ganancias</h2>
              <p className="text-xs text-zinc-400">
                {stats.count} {stats.count === 1 ? "venta" : "ventas"} · {stats.units} {stats.units === 1 ? "vaper" : "vapers"}
              </p>
            </div>
            <div className="flex gap-1.5 rounded-xl bg-zinc-900 p-1">
              {periods.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPeriod(p.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    period === p.id ? "bg-fuchsia-600 text-white" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-3.5">
              <p className="text-xs text-zinc-400">Facturado (prod.)</p>
              <p className="mt-1 text-lg font-bold text-white sm:text-xl">{money(stats.revenue)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-3.5">
              <p className="text-xs text-zinc-400">Costo mercadería</p>
              <p className="mt-1 text-lg font-bold text-zinc-300 sm:text-xl">{money(stats.cost)}</p>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
              <p className="text-xs text-emerald-300">Ganancia neta</p>
              <p className="mt-1 text-lg font-extrabold text-emerald-400 sm:text-xl">{money(stats.profit)}</p>
              {(stats.withdrawn > 0 || stats.addedCash > 0) && (
                <p className="mt-0.5 text-[11px] text-emerald-200/80">
                  Ajustado: <strong>{money(stats.netProfitAfterWithdrawals)}</strong>
                </p>
              )}
            </div>
            <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-3.5">
              <p className="text-xs text-zinc-400">Envíos cobrados</p>
              <p className="mt-1 text-lg font-bold text-fuchsia-400 sm:text-xl">{money(stats.shipping)}</p>
            </div>
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5">
              <p className="text-xs text-amber-300">Retirado / Ingresado</p>
              <p className="mt-1 text-lg font-bold text-amber-400 sm:text-xl">−{money(stats.withdrawn)}</p>
              {stats.addedCash > 0 && (
                <p className="mt-0.5 text-[11px] font-semibold text-emerald-400">
                  +{money(stats.addedCash)} añadidos
                </p>
              )}
            </div>
            <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-3.5">
              <p className="text-xs text-cyan-300">Disponible en caja</p>
              <p className="mt-1 text-lg font-extrabold text-cyan-400 sm:text-xl">{money(stats.availableCash)}</p>
            </div>
          </div>

          {periodMovements.length > 0 && (
            <div className="border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => setShowWithdrawList((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-semibold text-amber-300 hover:text-amber-200"
              >
                <span>Ver movimientos de caja ({periodMovements.length})</span>
                <span>{showWithdrawList ? "Ocultar ▲" : "Mostrar ▼"}</span>
              </button>

              {showWithdrawList && (
                <ul className="mt-2.5 space-y-1.5">
                  {periodMovements.map((w) => {
                    const income = isIncome(w);
                    return (
                      <li
                        key={w.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-zinc-900/70 px-3 py-2 text-xs"
                      >
                        <div>
                          <span
                            className={`mr-2 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              income
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-amber-500/20 text-amber-300"
                            }`}
                          >
                            {income ? "INGRESO" : "RETIRO"}
                          </span>
                          <span className="font-semibold text-white">{cleanMovementNote(w.note)}</span>
                          <span className="ml-2 text-zinc-500">
                            {new Date(w.created_at).toLocaleString("es-AR")}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`font-bold ${income ? "text-emerald-400" : "text-amber-400"}`}>
                            {income ? "+" : "−"}
                            {money(w.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteWithdrawal(w.id)}
                            className="text-zinc-500 hover:text-red-400"
                            title="Eliminar movimiento"
                          >
                            ✕
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </section>

        {/* TABS DE PEDIDOS */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className={`rounded-full border px-4 py-2 text-sm transition ${
                filter === t.id ? "border-fuchsia-500 bg-fuchsia-500/10" : "border-white/10"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* APARTADO: HISTORIAL DE PRODUCTOS VENDIDOS */}
        {filter === "historial" ? (
          <section className="space-y-3 rounded-3xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Detalle de productos vendidos</h2>
              <span className="text-xs text-zinc-400">{salesHistoryRows.length} registros</span>
            </div>

            {salesHistoryRows.length === 0 ? (
              <p className="text-sm text-zinc-400">Todavía no hay ventas registradas.</p>
            ) : (
              <div className="space-y-2">
                {salesHistoryRows.map((r) => (
                  <div
                    key={r.rowKey}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-900/80 p-3.5"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-fuchsia-500/20 px-2 py-0.5 text-xs font-bold text-fuchsia-300">
                          {r.qty}×
                        </span>
                        <p className="text-sm font-bold text-white">{r.productName}</p>
                        {r.hasShipping && (
                          <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[11px] font-semibold text-cyan-300">
                            🚚 Con envío
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400">
                        📅{" "}
                        {new Date(r.createdAt).toLocaleString("es-AR", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        · 👤 {r.customerName}
                        {r.isManual ? " (Manual)" : ""}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-bold text-white">{money(r.lineRevenue)}</p>
                      <p className="text-xs text-emerald-400">
                        Ganancia: <strong>+{money(r.lineProfit)}</strong> ·{" "}
                        <span className="text-zinc-400">
                          {r.paymentMethod === "mercadopago" ? "MP" : "Efectivo"}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            {visible.length === 0 && <p className="text-zinc-400">No hay pedidos en esta lista.</p>}

            {visible.map((o) => {
              const fin = getOrderFinancials(o);
              const isManual = o.address?.startsWith("Venta manual");
              const hasShipping = fin.shipping > 0 || o.address === "Venta manual (con envío)";
              return (
                <div key={o.id} className="space-y-3 rounded-3xl border border-white/10 bg-white/5 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-lg font-semibold">{o.customer_name}</p>
                      {isManual && (
                        <span className="rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-fuchsia-300">
                          Manual
                        </span>
                      )}
                      {hasShipping && (
                        <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                          🚚 Con envío
                        </span>
                      )}
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        o.payment_method === "mercadopago"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {o.payment_method === "mercadopago" ? "✅ Mercado Pago" : "💵 Efectivo"}
                    </span>
                  </div>

                  <div className="space-y-1 text-sm text-zinc-300">
                    {o.phone && <p>📞 {o.phone}</p>}
                    {o.address && !isManual && <p>📍 {o.address}</p>}
                    <p className="text-xs text-zinc-400">
                      🕒 {new Date(o.created_at).toLocaleString("es-AR")} · Pedido {o.id.slice(0, 8)}
                    </p>
                  </div>

                  <ul className="space-y-1 border-t border-white/10 pt-3 text-sm">
                    {o.items.map((i, k) => (
                      <li key={k} className="flex justify-between gap-3">
                        <span>
                          {i.qty} × {i.name}
                        </span>
                        <span className="text-zinc-400">{money(i.qty * i.price)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                    <div>
                      <p className="text-xl font-bold text-fuchsia-400">{money(o.total)}</p>
                      <p className="text-xs text-emerald-400">
                        Ganancia neta: <strong>{money(fin.profit)}</strong>
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {o.phone && (
                        <a
                          href={`https://wa.me/${o.phone.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-xl bg-[#25D366] px-4 py-2 text-sm font-semibold text-black"
                        >
                          Escribirle
                        </a>
                      )}
                      {!o.delivered_at && (
                        <button
                          onClick={() => markDelivered(o)}
                          className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5"
                        >
                          Marcar entregado
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </main>
  );
}