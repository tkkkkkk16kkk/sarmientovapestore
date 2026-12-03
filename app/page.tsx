import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { whatsappLink } from "@/lib/config";
import ShopShell from "@/components/ShopShell";
import AgeGate from "@/components/AgeGate";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Catalog from "@/components/Catalog";
import SceneBackground from "@/components/SceneBackground";

async function Content() {
  const [{ data: settings }, { data: products }] = await Promise.all([
    supabase.from("settings").select("*").eq("id", 1).single(),
    supabase.from("products").select("*").order("created_at", { ascending: false }),
  ]);

  const storeName = settings?.store_name ?? "Mi Tienda";
  const tagline = settings?.tagline ?? "";

  return (
    <>
      <Navbar storeName={storeName} logoUrl={settings?.logo_url ?? null} />
      <Hero storeName={storeName} tagline={tagline} />

      <section
        id="productos"
        className="bg-gradient-to-b from-transparent via-zinc-950/50 to-zinc-950/80 px-4 py-24 sm:px-6"
      >
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-10 text-center text-3xl font-bold sm:text-4xl">Productos</h2>
          <Catalog products={products ?? []} />
        </div>
      </section>

      <footer id="contacto" className="border-t border-white/10 bg-zinc-950/80 px-6 py-14 text-center">
        <p className="text-lg font-semibold text-white">{storeName}</p>
        <p className="mt-2 text-sm text-zinc-400">¿Dudas o querés hacer un pedido? Escribinos.</p>
        <a
          href={whatsappLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-block rounded-full bg-[#25D366] px-8 py-3 font-semibold text-black transition hover:scale-105"
        >
          Hablar por WhatsApp
        </a>
      </footer>
    </>
  );
}

export default function Home() {
  return (
    <ShopShell>
      <main className="relative min-h-dvh overflow-x-hidden bg-zinc-950 text-white">
        <SceneBackground />
        <div className="relative z-10">
          <AgeGate />
          <Suspense
            fallback={<div className="grid min-h-dvh place-items-center text-zinc-400">Cargando...</div>}
          >
            <Content />
          </Suspense>
        </div>
      </main>
    </ShopShell>
  );
}