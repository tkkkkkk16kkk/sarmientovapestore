"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const MIN_AGE = 21; // cambialo según el país donde vendas

export default function AgeGate() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("age_ok") !== "yes") setShow(true);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="max-w-md rounded-3xl border border-white/10 bg-zinc-900 p-8 text-center"
            initial={{ scale: 0.8, y: 40 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 120 }}
          >
            <h2 className="text-3xl font-bold">Verificación de edad</h2>
            <p className="mt-3 text-zinc-400">
              Este sitio es solo para mayores de {MIN_AGE} años.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button
                className="rounded-xl bg-fuchsia-600 py-3 font-semibold hover:bg-fuchsia-500 transition"
                onClick={() => {
                  localStorage.setItem("age_ok", "yes");
                  setShow(false);
                }}
              >
                Tengo {MIN_AGE} años o más
              </button>
              <button
                className="rounded-xl bg-zinc-800 py-3 text-zinc-300 hover:bg-zinc-700 transition"
                onClick={() => (window.location.href = "https://www.google.com")}
              >
                Soy menor
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}