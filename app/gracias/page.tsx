"use client";
import { useEffect, useState } from "react";
import { whatsappLink } from "@/lib/config";

export default function Gracias() {
  const [estado, setEstado] = useState("");

  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get("estado") ?? "";
    setEstado(e);
    if (e === "ok") {
      try {
        localStorage.removeItem("cart");
      } catch {}
    }
  }, []);

  const info =
    estado === "ok"
      ? { icon: "✅", title: "¡Pago recibido!", text: "Te vamos a escribir por WhatsApp para coordinar la entrega." }
      : estado === "pendiente"
      ? { icon: "⏳", title: "Pago pendiente", text: "Apenas se acredite, tu pedido queda confirmado." }
      : { icon: "❌", title: "El pago no se completó", text: "Podés volver a la tienda e intentarlo de nuevo." };

  return (
    <main className="grid min-h-dvh place-items-center bg-zinc-950 px-6 text-center text-white">
      <div className="max-w-md space-y-4">
        <div className="text-6xl">{info.icon}</div>
        <h1 className="text-3xl font-bold">{info.title}</h1>
        <p className="text-zinc-400">{info.text}</p>
        <div className="flex flex-col gap-3 pt-4">
          <a href="/" className="rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 py-3 font-semibold">
            Volver a la tienda
          </a>
          <a
            href={whatsappLink("Hola! Tengo una consulta sobre mi pedido.")}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-white/10 py-3 text-sm text-zinc-300"
          >
            Escribinos por WhatsApp
          </a>
        </div>
      </div>
    </main>
  );
}