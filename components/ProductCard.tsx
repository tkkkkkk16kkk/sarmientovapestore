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

export default function ProductCard({ product: p, index = 0 }: { product: Product; index?: number }) {
  const { add } = useCart();
  const soldOut = p.stock <= 0;
  const lowStock = !soldOut && p.stock <= 5;
  const second = p.extra_images?.[0];

  const [mobile, setMobile] = useState(false);
  const [isNew, setIsNew] = useState(false);

  useEffect(() => {
    setMobile(window.matchMedia("(max-width: 768px)").matches);
  }, []);

  useEffect(() => {
    if (!p.created_at) return;
    setIsNew(Date.now() - new Date(p.created_at).getTime() < 14 * 24 * 3600 * 1000);
  }, [p.created_at]);

  const hidden = mobile
    ? { opacity: 0, y: 24 }
    : { opacity: 0, filter: "blur(18px)", y: 50, scale: 0.95 };
  const shown = mobile
    ? { opacity: 1, y: 0 }
    : { opacity: 1, filter: "blur(0px)", y: 0, scale: 1 };

  return (
    <motion.div
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/70 transition duration-300 hover:border-fuchsia-500/50 hover:shadow-[0_0_45px_-12px_rgba(217,70,239,0.55)]"
      initial={hidden}
      whileInView={shown}
      viewport={{ once: true, amount: 0.15 }}
      transition={
        mobile
          ? { duration: 0.4, ease: "easeOut" }
          : { duration: 1, delay: (index % 3) * 0.1, ease: "easeOut" }
      }
    >
      {/* nube de humo que se disipa (solo en computadora) */}
      {!mobile && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle,rgba(255,255,255,0.45),transparent_70%)] blur-xl"
          initial={{ opacity: 1 }}
          whileInView={{ opacity: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 1.8, delay: 0.2 }}
        />
      )}

      <Link href={`/producto/${p.id}`} className="block flex-1">
        <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black">
          {p.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.image_url}
              alt={p.name}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-5xl">💨</div>
          )}
          {second && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={second}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 hidden h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100 md:block"
            />
          )}

          <div className="absolute left-3 top-3 z-20 flex flex-col items-start gap-2">
            {isNew && !soldOut && (
              <span className="rounded-full bg-fuchsia-600 px-3 py-1 text-[11px] font-bold uppercase tracking-wide">
                Nuevo
              </span>
            )}
            {lowStock && (
              <span className="rounded-full bg-amber-500 px-3 py-1 text-[11px] font-bold text-black">
                ¡Últimas {p.stock}!
              </span>
            )}
            {soldOut && (
              <span className="rounded-full bg-black/70 px-3 py-1 text-[11px] font-semibold">Agotado</span>
            )}
          </div>
        </div>

        <div className="p-4 pb-2">
          {(p.brand || p.category) && (
            <p className="text-xs uppercase tracking-wide text-zinc-500">{p.brand ?? p.category}</p>
          )}
          <h3 className="mt-1 text-base font-semibold leading-tight sm:text-lg">{p.name}</h3>
        </div>
      </Link>

      <div className="flex flex-col gap-3 p-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xl font-bold text-fuchsia-400 sm:text-2xl">{money(p.price)}</span>
        {soldOut ? (
          <span className="text-sm text-zinc-500">Sin stock</span>
        ) : (
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() =>
              add({ id: p.id, name: p.name, price: p.price, image_url: p.image_url, stock: p.stock })
            }
            className="rounded-full bg-fuchsia-600 px-5 py-2 text-sm font-semibold transition hover:bg-fuchsia-500"
          >
            Agregar
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}