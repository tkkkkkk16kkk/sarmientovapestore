"use client";
import { useEffect, useRef, useState } from "react";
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
  const cardRef = useRef<HTMLDivElement>(null);
  const soldOut = p.stock <= 0;
  const lowStock = !soldOut && p.stock <= 5;
  const second = p.extra_images?.[0];

  const [isNew, setIsNew] = useState(false);

  useEffect(() => {
    if (!p.created_at) return;
    setIsNew(Date.now() - new Date(p.created_at).getTime() < 14 * 24 * 3600 * 1000);
  }, [p.created_at]);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("is-visible");
          observer.disconnect();
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px 30px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={cardRef}
      style={{ transitionDelay: `${(index % 2) * 75}ms` }}
      className="card-reveal group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-zinc-900 hover:border-fuchsia-500/50 hover:shadow-[0_0_45px_-12px_rgba(217,70,239,0.55)]"
    >
      <Link href={`/producto/${p.id}`} className="block flex-1">
        <div className="relative aspect-square overflow-hidden bg-zinc-950">
          {p.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.image_url}
              alt={p.name}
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
    </div>
  );
}