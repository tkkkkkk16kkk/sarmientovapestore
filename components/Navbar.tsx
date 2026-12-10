"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "./CartProvider";
import { whatsappLink } from "@/lib/config";

const links = [
  { href: "/#inicio", label: "Inicio" },
  { href: "/#productos", label: "Productos" },
  { href: whatsappLink(), label: "Contacto" },
];

const isExternal = (href: string) => href.startsWith("http");

export default function Navbar({ storeName, logoUrl }: { storeName: string; logoUrl: string | null }) {
  const [open, setOpen] = useState(false);
  const { count, open: openCart } = useCart();

  return (
    <motion.header
      className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-black/80 md:bg-black/40 md:backdrop-blur-xl"
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <a href="/#inicio" className="flex min-w-0 items-center gap-3">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={storeName} className="h-10 w-10 shrink-0 rounded-xl object-contain" />
          ) : (
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-cyan-400 font-black text-black">
              {storeName.charAt(0)}
            </div>
          )}
          <span className="truncate text-lg font-bold tracking-tight">{storeName}</span>
        </a>

        <ul className="hidden gap-8 md:flex">
          {links.map((l) => (
            <li key={l.label}>
              <a
                href={l.href}
                target={isExternal(l.href) ? "_blank" : undefined}
                rel={isExternal(l.href) ? "noopener noreferrer" : undefined}
                className="text-sm text-zinc-300 transition hover:text-fuchsia-400"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <button
            onClick={openCart}
            className="relative grid h-10 w-10 place-items-center rounded-lg border border-white/10 text-lg"
            aria-label="Carrito"
          >
            🛒
            {count > 0 && (
              <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-fuchsia-600 px-1 text-xs font-bold">
                {count}
              </span>
            )}
          </button>
          <button
            className="grid h-10 w-10 place-items-center rounded-lg border border-white/10 md:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Menú"
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.ul
            className="flex flex-col gap-4 border-t border-white/10 px-6 py-5 md:hidden"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            {links.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  target={isExternal(l.href) ? "_blank" : undefined}
                  rel={isExternal(l.href) ? "noopener noreferrer" : undefined}
                  onClick={() => setOpen(false)}
                  className="text-zinc-200"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.header>
  );
}