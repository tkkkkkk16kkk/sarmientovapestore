"use client";
import { motion } from "framer-motion";
import { BENEFITS } from "@/lib/config";

export default function Benefits() {
  return (
    <section className="border-y border-white/10 bg-zinc-950/70 px-4 py-8 backdrop-blur sm:px-6">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 lg:grid-cols-4">
        {BENEFITS.map((b, i) => (
          <motion.div
            key={b.title}
            className="flex items-center gap-3"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1, duration: 0.5 }}
          >
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/10 bg-gradient-to-br from-fuchsia-500/20 to-cyan-500/20 text-xl">
              {b.icon}
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight">{b.title}</p>
              <p className="text-xs text-zinc-400">{b.text}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}