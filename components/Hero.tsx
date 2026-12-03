"use client";
import { motion } from "framer-motion";

export default function Hero({ storeName, tagline }: { storeName: string; tagline: string }) {
  return (
    <section
      id="inicio"
      className="relative flex min-h-dvh items-end justify-center px-6 pb-24 pt-28 md:items-center md:justify-start md:pb-0"
    >
      <div className="mx-auto w-full max-w-6xl text-center md:text-left">
        <motion.h1
          className="bg-gradient-to-r from-fuchsia-400 via-white to-cyan-400 bg-clip-text text-5xl font-extrabold tracking-tight text-transparent sm:text-7xl"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          {storeName}
        </motion.h1>
        <motion.p
          className="mx-auto mt-5 max-w-xl text-lg text-zinc-300 md:mx-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.8 }}
        >
          {tagline}
        </motion.p>
        <motion.a
          href="#productos"
          className="mt-8 inline-block rounded-full bg-gradient-to-r from-fuchsia-600 to-cyan-500 px-8 py-3 font-semibold text-white shadow-lg shadow-fuchsia-500/30"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
        >
          Ver productos
        </motion.a>
        <motion.p
          className="mt-10 text-sm text-zinc-500"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          Bajá ↓
        </motion.p>
      </div>
    </section>
  );
}