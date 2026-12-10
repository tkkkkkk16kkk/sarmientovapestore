"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "./CartProvider";
import { whatsappLink } from "@/lib/config";

type Step = "cart" | "form" | "done-cash";
type Method = "mercadopago" | "efectivo";
type Delivery = "retiro" | "envio";
type LastOrder = {
  id: string;
  name: string;
  phone: string;
  delivery: Delivery;
  address: string;
  total: number;
  lines: string;
};

const SHIPPING_COST = 1000;

const input =
  "w-full rounded-xl border border-white/15 bg-zinc-900 px-4 py-3 text-base text-white placeholder:text-zinc-400 outline-none focus:border-fuchsia-500";
const mainBtn =
  "w-full rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 py-3 font-semibold text-white shadow-lg transition hover:opacity-95 disabled:opacity-60";

const titles: Record<Step, string> = {
  cart: "Tu carrito",
  form: "Datos del pedido",
  "done-cash": "¡Pedido registrado!",
};

export default function CartDrawer() {
  const { items, total, isOpen, close, setQty, remove, clear } = useCart();
  const [step, setStep] = useState<Step>("cart");
  const [method, setMethod] = useState<Method>("mercadopago");
  const [delivery, setDelivery] = useState<Delivery>("retiro");
  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [last, setLast] = useState<LastOrder | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const shipping = delivery === "envio" ? SHIPPING_COST : 0;
  const finalTotal = total + shipping;

  function closeAll() {
    close();
    setTimeout(() => setStep((s) => (s === "done-cash" ? "cart" : s)), 300);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          delivery,
          address: delivery === "envio" ? form.address : "Retiro en el local",
          method,
          items: items.map((i) => ({ id: i.id, qty: i.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudo registrar el pedido.");
        setSending(false);
        return;
      }

      if (method === "mercadopago") {
        window.location.href = data.url;
        return;
      }

      const lines = (data.lines as { name: string; price: number; qty: number }[])
        .map((l) => `• ${l.qty} x ${l.name} ($${(l.qty * l.price).toFixed(2)})`)
        .join("\n");
      setLast({
        id: data.orderId,
        name: form.name,
        phone: form.phone,
        delivery,
        address: form.address,
        total: data.total,
        lines,
      });
      clear();
      setStep("done-cash");
    } catch {
      setError("Error de conexión. Probá de nuevo.");
    }
    setSending(false);
  }

  const cashMessage = last
    ? `Hola! Hice un pedido y voy a pagar en efectivo.\n\n` +
      `Nombre: ${last.name}\nTeléfono: ${last.phone}\n` +
      `Entrega: ${last.delivery === "envio" ? `Envío a domicilio (${last.address})` : "Retiro en el local"}\n\n` +
      `Pedido:\n${last.lines}\n\nTotal: $${last.total.toFixed(2)}\nN° de pedido: ${last.id.slice(0, 8)}`
    : "";

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAll}
          />
          <motion.aside
            className="fixed right-0 top-0 z-50 flex h-dvh w-full max-w-md flex-col border-l border-white/15 bg-zinc-950 text-white"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
          >
            {/* Cabecera fija */}
            <div className="flex shrink-0 items-center justify-between border-b border-white/15 px-5 py-4">
              <h2 className="text-xl font-bold text-white">{titles[step]}</h2>
              <button
                type="button"
                onClick={closeAll}
                aria-label="Cerrar carrito"
                className="grid h-10 w-10 place-items-center rounded-lg border border-white/15 bg-zinc-900 text-base font-bold text-white transition hover:border-white/30 hover:bg-zinc-800"
              >
                ✕
              </button>
            </div>

            {step === "cart" && (
              <>
                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                  {items.length === 0 && (
                    <p className="mt-10 text-center text-zinc-400">Tu carrito está vacío.</p>
                  )}
                  {items.map((i) => (
                    <div
                      key={i.id}
                      className="flex gap-3.5 rounded-2xl border border-white/15 bg-zinc-900/80 p-3"
                    >
                      {i.image_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={i.image_url}
                          alt={i.name}
                          className="h-20 w-20 shrink-0 rounded-xl object-cover"
                        />
                      )}
                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="min-w-0 break-words text-sm font-semibold leading-snug text-white">
                            {i.name}
                          </p>
                          <button
                            type="button"
                            onClick={() => remove(i.id)}
                            className="shrink-0 text-xs font-medium text-zinc-400 transition hover:text-red-400"
                          >
                            Quitar
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => setQty(i.id, i.qty - 1)}
                              className="grid h-8 w-8 place-items-center rounded-lg border border-white/15 bg-zinc-900 text-base font-bold text-white transition hover:border-white/30"
                            >
                              −
                            </button>
                            <span className="w-5 text-center text-sm font-semibold text-white">
                              {i.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => setQty(i.id, i.qty + 1)}
                              className="grid h-8 w-8 place-items-center rounded-lg border border-white/15 bg-zinc-900 text-base font-bold text-white transition hover:border-white/30"
                            >
                              +
                            </button>
                          </div>
                          <span className="text-sm font-bold text-fuchsia-400 sm:text-base">
                            ${(i.qty * Number(i.price)).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {items.length > 0 && (
                  <div className="shrink-0 space-y-3 border-t border-white/15 bg-zinc-950 p-5">
                    <div className="flex items-center justify-between text-lg font-bold text-white">
                      <span>Total</span>
                      <span>${total.toFixed(2)}</span>
                    </div>
                    <button type="button" onClick={() => setStep("form")} className={mainBtn}>
                      Continuar
                    </button>
                  </div>
                )}
              </>
            )}

            {step === "form" && (
              <form onSubmit={submit} className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 space-y-3.5 overflow-y-auto p-5">
                  <input
                    className={input}
                    placeholder="Nombre y apellido"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                  <input
                    className={input}
                    placeholder="Teléfono / WhatsApp"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />

                  <p className="pt-1 text-sm font-medium text-zinc-300">Entrega</p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setDelivery("retiro")}
                      className={`rounded-xl border px-3 py-3 text-left text-sm font-semibold text-white transition ${
                        delivery === "retiro"
                          ? "border-fuchsia-500 bg-fuchsia-500/15"
                          : "border-white/15 bg-zinc-900 hover:border-white/30"
                      }`}
                    >
                      <span className="block">🏪 Retiro</span>
                      <span className="mt-0.5 block text-xs font-normal text-emerald-400">Gratis</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDelivery("envio")}
                      className={`rounded-xl border px-3 py-3 text-left text-sm font-semibold text-white transition ${
                        delivery === "envio"
                          ? "border-fuchsia-500 bg-fuchsia-500/15"
                          : "border-white/15 bg-zinc-900 hover:border-white/30"
                      }`}
                    >
                      <span className="block">🛵 Envío</span>
                      <span className="mt-0.5 block text-xs font-normal text-fuchsia-400">
                        +${SHIPPING_COST}
                      </span>
                    </button>
                  </div>

                  {delivery === "envio" && (
                    <textarea
                      className={input}
                      rows={3}
                      placeholder="Dirección de entrega (calle, número, referencias)"
                      required
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                    />
                  )}

                  <p className="pt-1 text-sm font-medium text-zinc-300">Forma de pago</p>
                  <div className="grid grid-cols-2 gap-3">
                    {(["mercadopago", "efectivo"] as Method[]).map((m) => (
                      <button
                        type="button"
                        key={m}
                        onClick={() => setMethod(m)}
                        className={`rounded-xl border px-3 py-3 text-sm font-semibold text-white transition ${
                          method === m
                            ? "border-fuchsia-500 bg-fuchsia-500/15"
                            : "border-white/15 bg-zinc-900 hover:border-white/30"
                        }`}
                      >
                        {m === "mercadopago" ? "💳 Mercado Pago" : "💵 Efectivo"}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-400">
                    {method === "mercadopago"
                      ? "Pagás de forma segura con tarjeta, transferencia o dinero en cuenta."
                      : "Coordinamos el pago y la entrega por WhatsApp."}
                  </p>
                  {error && <p className="text-sm font-medium text-red-400">{error}</p>}
                </div>

                <div className="shrink-0 space-y-3 border-t border-white/15 bg-zinc-950 p-5">
                  {delivery === "envio" && (
                    <div className="space-y-1 border-b border-white/10 pb-2 text-xs text-zinc-400">
                      <div className="flex justify-between">
                        <span>Productos</span>
                        <span>${total.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-fuchsia-400">
                        <span>Envío a domicilio</span>
                        <span>+${SHIPPING_COST.toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-lg font-bold text-white">
                    <span>Total</span>
                    <span>${finalTotal.toFixed(2)}</span>
                  </div>
                  <button type="submit" disabled={sending} className={mainBtn}>
                    {sending ? "Procesando..." : method === "mercadopago" ? "Ir a pagar" : "Confirmar pedido"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep("cart")}
                    className="w-full py-1 text-sm font-medium text-zinc-300 transition hover:text-white"
                  >
                    ← Volver al carrito
                  </button>
                </div>
              </form>
            )}

            {step === "done-cash" && last && (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center text-white">
                <div className="text-6xl">✅</div>
                <p className="text-xl font-bold text-white">Pedido registrado</p>
                <p className="text-sm text-zinc-300">
                  Apretá el botón para mandarnos tu pedido por WhatsApp y coordinar el pago y la entrega.
                </p>
                <a
                  href={whatsappLink(cashMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 w-full rounded-xl bg-[#25D366] py-3 font-semibold text-black transition hover:opacity-95"
                >
                  Enviar mi pedido por WhatsApp
                </a>
                <button
                  type="button"
                  onClick={closeAll}
                  className="text-sm font-medium text-zinc-300 hover:text-white"
                >
                  Cerrar
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}