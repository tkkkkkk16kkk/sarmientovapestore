"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useCart } from "./CartProvider";
import { money } from "@/lib/format";

export type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  extra_images?: string[] | null;
  category?: string | null;
  brand?: string | null;
  stock: number;
  created_at?: string | null;
};

function getPuffsBadge(name: string): string | null {
  const match = name.match(/\b(\d{1,3}k|\d{4,5})\b/i);
  if (!match) return null;
  return `${match[1].toUpperCase()} PUFFS`;
}

export default function ProductCard({ product: p, index = 0 }: { product: Product; index?: number }) {
  const { add, buyNow } = useCart();
  const soldOut = p.stock <= 0;
  const lowStock = !soldOut && p.stock <= 5;
  const extraCount = p.extra_images?.length ?? 0;
  const second = p.extra_images?.[0];
  const puffs = getPuffsBadge(p.name);

  const [isNew, setIsNew] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!p.created_at) return;
    setIsNew(Date.now() - new Date(p.created_at).getTime() < 14 * 24 * 3600 * 1000);
  }, [p.created_at]);

  function handleAdd() {
    add({ id: p.id, name: p.name, price: p.price, image_url: p.image_url, stock: p.stock });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  }

  function handleBuyNow() {
    buyNow({ id: p.id, name: p.name, price: p.price, image_url: p.image_url, stock: p.stock });
  }

  return (
    <motion.div
      style={{ willChange: "transform, opacity, filter", backfaceVisibility: "hidden" }}
      className={`group relative flex flex-col overflow-hidden rounded-3xl border transition-colors duration-300 ${
        soldOut
          ? "border-white/5 bg-zinc-950/80 opacity-75"
          : "border-white/10 bg-zinc-900/80 hover:border-fuchsia-500/50 hover:shadow-[0_0_45px_-12px_rgba(217,70,239,0.55)]"
      }`}
      initial={{ opacity: 0, filter: "blur(6px)", y: 36, scale: 0.96 }}
      whileInView={{ opacity: soldOut ? 0.75 : 1, filter: "blur(0px)", y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: 0.85,
        delay: (index % 2) * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {/* Nube de humo que se disipa al enfocar (solo si hay stock) */}
      {!soldOut && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle,rgba(255,255,255,0.42)_0%,rgba(217,70,239,0.12)_45%,transparent_75%)]"
          initial={{ opacity: 1, scale: 1.2 }}
          whileInView={{ opacity: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 1.3, delay: 0.1, ease: "easeOut" }}
        />
      )}

      <Link href={`/producto/${p.id}`} className="block flex-1">
        <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black">
          {p.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.image_url}
              alt={p.name}
              className={`absolute inset-0 h-full w-full object-cover transition duration-500 ${
                soldOut ? "grayscale opacity-40" : "group-hover:scale-105"
              }`}
            />
          ) : (
            <div className={`grid h-full w-full place-items-center text-5xl ${soldOut ? "grayscale opacity-40" : ""}`}>
              💨
            </div>
          )}
          {second && !soldOut && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={second}
              alt=""
              loading="lazy"
              className="absolute inset-0 hidden h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100 md:block"
            />
          )}

          {/* Cartel grande de AGOTADO sobre la imagen */}
          {soldOut && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 backdrop-blur-[1px]">
              <span className="-rotate-12 rounded-xl border-2 border-red-500/80 bg-black/85 px-4 py-1.5 text-sm font-black uppercase tracking-widest text-red-400 shadow-xl sm:px-5 sm:py-2 sm:text-base">
                Agotado
              </span>
            </div>
          )}

          {/* Badges izquierda: estado (solo cuando hay stock) */}
          {!soldOut && (
            <div className="absolute left-2.5 top-2.5 z-20 flex flex-col items-start gap-1.5">
              {isNew && (
                <span className="rounded-full bg-fuchsia-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide sm:px-3 sm:py-1 sm:text-[11px]">
                  Nuevo
                </span>
              )}
              {lowStock && (
                <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold text-black sm:px-3 sm:py-1 sm:text-[11px]">
                  ¡Últimas {p.stock}!
                </span>
              )}
            </div>
          )}

          {/* Badges derecha: puffs y galería */}
          {(puffs || extraCount > 0) && (
            <div className="absolute right-2.5 top-2.5 z-20 flex flex-col items-end gap-1.5">
              {puffs && (
                <span className="rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-zinc-100 backdrop-blur-sm">
                  {puffs}
                </span>
              )}
              {extraCount > 0 && !soldOut && (
                <span className="rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[10px] font-medium text-zinc-300 backdrop-blur-sm">
                  +{extraCount} 📷
                </span>
              )}
            </div>
          )}
        </div>

        <div className="p-4 pb-2">
          {(p.brand || p.category) && (
            <p className="text-xs uppercase tracking-wide text-zinc-500">{p.brand ?? p.category}</p>
          )}
          <h3 className={`mt-1 line-clamp-2 text-base font-semibold leading-tight sm:text-lg ${soldOut ? "text-zinc-400" : "text-white"}`}>
            {p.name}
          </h3>
        </div>
      </Link>

      <div className="mt-auto flex flex-col gap-2.5 p-4 pt-2">
        <span className={`text-xl font-bold sm:text-2xl ${soldOut ? "text-zinc-500 line-through" : "text-fuchsia-400"}`}>
          {money(p.price)}
        </span>

        {soldOut ? (
          <button
            type="button"
            disabled
            className="w-full cursor-not-allowed rounded-full border border-white/10 bg-zinc-900 px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-zinc-500 sm:text-sm"
          >
            Sin stock
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={handleBuyNow}
              className="flex-1 rounded-full bg-gradient-to-r from-fuchsia-600 to-cyan-500 px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-white shadow-lg shadow-fuchsia-600/20 transition hover:brightness-110 sm:text-sm"
            >
              Comprar
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={handleAdd}
              title="Agregar al carrito"
              aria-label="Agregar al carrito"
              className={`grid h-10 w-11 shrink-0 place-items-center rounded-full border text-sm font-bold transition ${
                added
                  ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
                  : "border-white/15 bg-white/5 text-white hover:border-fuchsia-500/50 hover:bg-white/10"
              }`}
            >
              {added ? "✓" : "+🛒"}
            </motion.button>
          </div>
        )}
      </div>
    </motion.div>
  );
}