"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "./CartProvider";
import { whatsappLink } from "@/lib/config";

type Step = "cart" | "form" | "done-cash";
type Method = "mercadopago" | "efectivo";
type LastOrder = { id: string; name: string; phone: string; address: string; total: number; lines: string };

const input =
  "w-full rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-white outline-none focus:border-fuchsia-500";
const mainBtn =
  "w-full rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 py-3 font-semibold disabled:opacity-60";

const titles: Record<Step, string> = {
  cart: "Tu carrito",
  form: "Datos del pedido",
  "done-cash": "¡Pedido registrado!",
};

export default function CartDrawer() {
  const { items, total, isOpen, close, setQty, remove, clear } = useCart();
  const [step, setStep] = useState<Step>("cart");
  const [method, setMethod] = useState<Method>("mercadopago");
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [last, setLast] = useState<LastOrder | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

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
          ...form,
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
        window.location.href = data.url; // va a pagar a Mercado Pago
        return;
      }

      const lines = (data.lines as { name: string; price: number; qty: number }[])
        .map((l) => `• ${l.qty} x ${l.name} ($${(l.qty * l.price).toFixed(2)})`)
        .join("\n");
      setLast({ id: data.orderId, name: form.name, phone: form.phone, address: form.address, total: data.total, lines });
      clear();
      setStep("done-cash");
    } catch {
      setError("Error de conexión. Probá de nuevo.");
    }
    setSending(false);
  }

  const cashMessage = last
    ? `Hola! Hice un pedido y voy a pagar en efectivo.\n\n` +
      `Nombre: ${last.name}\nTeléfono: ${last.phone}\nDirección: ${last.address}\n\n` +
      `Pedido:\n${last.lines}\n\nTotal: $${last.total.toFixed(2)}\nN° de pedido: ${last.id.slice(0, 8)}`
    : "";

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAll}
          />
          <motion.aside
            className="fixed right-0 top-0 z-50 flex h-dvh w-full max-w-md flex-col border-l border-white/10 bg-zinc-950"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="text-xl font-bold">{titles[step]}</h2>
              <button onClick={closeAll} className="grid h-10 w-10 place-items-center rounded-lg border border-white/10">
                ✕
              </button>
            </div>

            {step === "cart" && (
              <>
                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                  {items.length === 0 && <p className="mt-10 text-center text-zinc-400">Tu carrito está vacío.</p>}
                  {items.map((i) => (
                    <div key={i.id} className="flex gap-4 rounded-2xl border border-white/10 bg-white/5 p-3">
                      {i.image_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={i.image_url} alt={i.name} className="h-20 w-20 rounded-xl object-cover" />
                      )}
                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex justify-between gap-2">
                          <p className="font-semibold leading-tight">{i.name}</p>
                          <button onClick={() => remove(i.id)} className="text-xs text-zinc-500 hover:text-red-400">
                            Quitar
                          </button>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <button onClick={() => setQty(i.id, i.qty - 1)} className="h-8 w-8 rounded-lg border border-white/10">−</button>
                            <span className="w-5 text-center">{i.qty}</span>
                            <button onClick={() => setQty(i.id, i.qty + 1)} className="h-8 w-8 rounded-lg border border-white/10">+</button>
                          </div>
                          <span className="font-bold text-fuchsia-400">${(i.qty * Number(i.price)).toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {items.length > 0 && (
                  <div className="space-y-3 border-t border-white/10 p-5">
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span>${total.toFixed(2)}</span>
                    </div>
                    <button onClick={() => setStep("form")} className={mainBtn}>Continuar</button>
                  </div>
                )}
              </>
            )}

            {step === "form" && (
              <form onSubmit={submit} className="flex flex-1 flex-col overflow-y-auto">
                <div className="flex-1 space-y-4 p-5">
                  <input className={input} placeholder="Nombre y apellido" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  <input className={input} placeholder="Teléfono / WhatsApp" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  <input className={input} type="email" placeholder="Email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  <textarea className={input} rows={3} placeholder="Dirección de entrega" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />

                  <p className="pt-2 text-sm text-zinc-400">Forma de pago</p>
                  <div className="grid grid-cols-2 gap-3">
                    {(["mercadopago", "efectivo"] as Method[]).map((m) => (
                      <button
                        type="button"
                        key={m}
                        onClick={() => setMethod(m)}
                        className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                          method === m ? "border-fuchsia-500 bg-fuchsia-500/10" : "border-white/10"
                        }`}
                      >
                        {m === "mercadopago" ? "💳 Mercado Pago" : "💵 Efectivo"}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-zinc-500">
                    {method === "mercadopago"
                      ? "Pagás de forma segura con tarjeta, transferencia o dinero en cuenta."
                      : "Coordinamos el pago y la entrega por WhatsApp."}
                  </p>
                  {error && <p className="text-sm text-red-400">{error}</p>}
                </div>
                <div className="space-y-3 border-t border-white/10 p-5">
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>${total.toFixed(2)}</span>
                  </div>
                  <button disabled={sending} className={mainBtn}>
                    {sending ? "Procesando..." : method === "mercadopago" ? "Ir a pagar" : "Confirmar pedido"}
                  </button>
                  <button type="button" onClick={() => setStep("cart")} className="w-full text-sm text-zinc-400">
                    ← Volver al carrito
                  </button>
                </div>
              </form>
            )}

            {step === "done-cash" && last && (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
                <div className="text-6xl">✅</div>
                <p className="text-xl font-bold">Pedido registrado</p>
                <p className="text-zinc-400">Apretá el botón para mandarnos tu pedido por WhatsApp y coordinar el pago y la entrega.</p>
                <a
                  href={whatsappLink(cashMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 w-full rounded-xl bg-[#25D366] py-3 font-semibold text-black"
                >
                  Enviar mi pedido por WhatsApp
                </a>
                <button onClick={closeAll} className="text-sm text-zinc-400">Cerrar</button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}