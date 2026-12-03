"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Order = {
  id: string;
  customer_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  items: { name: string; price: number; qty: number }[];
  total: number;
  status: string;
  payment_method: string | null;
  created_at: string;
  delivered_at: string | null;
};

type Filter = "pendientes" | "mp" | "efectivo" | "entregados";

const money = (n: number) =>
  "$" + Number(n).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function PedidosPage() {
  const [logged, setLogged] = useState<boolean | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<Filter>("pendientes");

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .in("status", ["pagado", "efectivo"])
      .order("created_at", { ascending: false });
    setOrders((data as Order[]) ?? []);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setLogged(!!data.session);
      if (data.session) load();
    });
    const timer = setInterval(load, 30000); // se actualiza solo cada 30 s
    return () => clearInterval(timer);
  }, [load]);

  async function markDelivered(id: string) {
    await supabase.from("orders").update({ delivered_at: new Date().toISOString() }).eq("id", id);
    load();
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
    { id: "entregados", label: "Entregados" },
  ];

  return (
    <main className="min-h-dvh bg-zinc-950 px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">Pedidos</h1>
          <div className="flex gap-2">
            <button onClick={load} className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5">
              Actualizar
            </button>
            <a href="/admin" className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5">
              Volver
            </a>
          </div>
        </div>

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

        {visible.length === 0 && <p className="text-zinc-400">No hay pedidos en esta lista.</p>}

        {visible.map((o) => (
          <div key={o.id} className="space-y-3 rounded-3xl border border-white/10 bg-white/5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-lg font-semibold">{o.customer_name}</p>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  o.payment_method === "mercadopago" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
                }`}
              >
                {o.payment_method === "mercadopago" ? "✅ Pagado (Mercado Pago)" : "💵 Efectivo: a coordinar"}
              </span>
            </div>

            <div className="space-y-1 text-sm text-zinc-300">
              <p>📞 {o.phone}</p>
              <p>✉️ {o.email}</p>
              <p>📍 {o.address}</p>
              <p className="text-xs text-zinc-500">
                {new Date(o.created_at).toLocaleString("es-AR")} · Pedido {o.id.slice(0, 8)}
              </p>
            </div>

            <ul className="space-y-1 border-t border-white/10 pt-3 text-sm">
              {o.items.map((i, k) => (
                <li key={k} className="flex justify-between gap-3">
                  <span>{i.qty} × {i.name}</span>
                  <span className="text-zinc-400">{money(i.qty * i.price)}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <p className="text-xl font-bold text-fuchsia-400">{money(o.total)}</p>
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
                    onClick={() => markDelivered(o.id)}
                    className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5"
                  >
                    Marcar entregado
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}