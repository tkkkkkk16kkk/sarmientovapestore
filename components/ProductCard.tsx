"use client";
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
};

export default function ProductCard({ product: p, index = 0 }: { product: Product; index?: number }) {
  const { add } = useCart();
  const soldOut = p.stock <= 0;

  return (
    <motion.div
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/5 backdrop-blur"
      initial={{ opacity: 0, filter: "blur(18px)", y: 50, scale: 0.95 }}
      whileInView={{ opacity: 1, filter: "blur(0px)", y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 1, delay: (index % 3) * 0.1, ease: "easeOut" }}
    >
      {/* capa de humo que se disipa */}
      <motion.div
        className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle,rgba(255,255,255,0.45),transparent_70%)] blur-xl"
        initial={{ opacity: 1 }}
        whileInView={{ opacity: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 1.8, delay: 0.2 }}
      />

      <Link href={`/producto/${p.id}`} className="block flex-1">
        <div className="relative overflow-hidden">
          {p.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.image_url}
              alt={p.name}
              className="aspect-square w-full object-cover transition duration-500 group-hover:scale-110"
            />
          ) : (
            <div className="grid aspect-square w-full place-items-center bg-zinc-900 text-5xl">💨</div>
          )}
          {soldOut && (
            <span className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold">
              Agotado
            </span>
          )}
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