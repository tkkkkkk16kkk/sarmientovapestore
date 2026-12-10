"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "./CartProvider";
import { money } from "@/lib/format";
import { whatsappLink } from "@/lib/config";
import type { Product } from "./ProductCard";

export default function ProductDetail({ product: p }: { product: Product }) {
  const { add, buyNow } = useCart();
  const images = [p.image_url, ...(p.extra_images ?? [])].filter(Boolean) as string[];
  const [current, setCurrent] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const soldOut = p.stock <= 0;

  function addToCart() {
    add({ id: p.id, name: p.name, price: p.price, image_url: p.image_url, stock: p.stock }, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  }

  function handleBuyNow() {
    buyNow({ id: p.id, name: p.name, price: p.price, image_url: p.image_url, stock: p.stock }, qty);
  }

  return (
    <div>
      <Link href="/#productos" className="text-sm text-zinc-400 transition hover:text-fuchsia-400">
        ← Volver a productos
      </Link>

      <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-12">
        {/* Galería */}
        <div>
          <div className="relative aspect-square overflow-hidden rounded-3xl border border-white/10 bg-zinc-900">
            <AnimatePresence mode="wait">
              {images.length > 0 ? (
                // eslint-disable-next-line @next/next/no-img-element
                <motion.img
                  key={current}
                  src={images[current]}
                  alt={p.name}
                  className="absolute inset-0 h-full w-full object-cover"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                />
              ) : (
                <div className="grid h-full w-full place-items-center text-7xl">💨</div>
              )}
            </AnimatePresence>
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {images.map((src, i) => (
                <button
                  key={src}
                  onClick={() => setCurrent(i)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    current === i ? "border-fuchsia-500" : "border-transparent opacity-60"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {(p.brand || p.category) && (
            <p className="text-sm uppercase tracking-wide text-zinc-500">
              {[p.brand, p.category].filter(Boolean).join(" · ")}
            </p>
          )}
          <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">{p.name}</h1>
          <p className="mt-4 text-4xl font-bold text-fuchsia-400">{money(p.price)}</p>

          <p className={`mt-3 text-sm font-medium ${soldOut ? "text-red-400" : p.stock <= 5 ? "text-amber-400" : "text-emerald-400"}`}>
            {soldOut ? "Agotado" : p.stock <= 5 ? `¡Últimas ${p.stock} unidades!` : "Disponible"}
          </p>

          {p.description && (
            <p className="mt-6 whitespace-pre-line leading-relaxed text-zinc-300">{p.description}</p>
          )}

          {!soldOut && (
            <div className="mt-8 space-y-3">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-4 rounded-xl border border-white/10 px-3 py-2">
                  <button onClick={() => setQty(Math.max(1, qty - 1))} className="h-8 w-8 text-xl">−</button>
                  <span className="w-6 text-center font-semibold">{qty}</span>
                  <button onClick={() => setQty(Math.min(p.stock, qty + 1))} className="h-8 w-8 text-xl">+</button>
                </div>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={handleBuyNow}
                  className="flex-1 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 px-6 py-3.5 font-bold uppercase tracking-wide text-white transition hover:brightness-110"
                >
                  Comprar ahora
                </motion.button>
              </div>

              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={addToCart}
                className={`w-full rounded-xl border px-6 py-3 font-semibold transition ${
                  added
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : "border-white/15 bg-white/5 text-zinc-200 hover:border-fuchsia-500/50 hover:bg-white/10"
                }`}
              >
                {added ? "✓ Agregado al carrito" : "+ Agregar al carrito"}
              </motion.button>
            </div>
          )}

          <a
            href={whatsappLink(`Hola! Quiero consultar por: ${p.name}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block text-sm text-zinc-400 underline transition hover:text-[#25D366]"
          >
            Consultar por este producto por WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}