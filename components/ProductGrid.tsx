"use client";
import { motion } from "framer-motion";
import { useCart } from "./CartProvider";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  stock: number;
};

export default function ProductGrid({ products }: { products: Product[] }) {
  const { add } = useCart();

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p, i) => (
        <motion.div
          key={p.id}
          className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 backdrop-blur"
          initial={{ opacity: 0, filter: "blur(18px)", y: 50, scale: 0.95 }}
          whileInView={{ opacity: 1, filter: "blur(0px)", y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 1.1, delay: (i % 3) * 0.12, ease: "easeOut" }}
          whileHover={{ y: -6 }}
        >
          {/* capa de humo que se disipa */}
          <motion.div
            className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle,rgba(255,255,255,0.45),transparent_70%)] blur-xl"
            initial={{ opacity: 1 }}
            whileInView={{ opacity: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 1.8, delay: 0.2 }}
          />

          <div className="overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.image_url ?? ""}
              alt={p.name}
              className="aspect-square w-full object-cover transition duration-500 group-hover:scale-110"
            />
          </div>
          <div className="p-5">
            <h3 className="text-lg font-semibold">{p.name}</h3>
            <p className="mt-1 line-clamp-2 text-sm text-zinc-400">{p.description}</p>
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-2xl font-bold text-fuchsia-400">${Number(p.price).toFixed(2)}</span>
              {p.stock > 0 ? (
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  onClick={() =>
                    add({ id: p.id, name: p.name, price: p.price, image_url: p.image_url, stock: p.stock })
                  }
                  className="rounded-full bg-fuchsia-600 px-5 py-2 text-sm font-semibold transition hover:bg-fuchsia-500"
                >
                  Agregar
                </motion.button>
              ) : (
                <span className="rounded-full border border-white/10 px-4 py-2 text-sm text-zinc-500">Agotado</span>
              )}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}