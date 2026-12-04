import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import ShopShell from "@/components/ShopShell";
import AgeGate from "@/components/AgeGate";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Benefits from "@/components/Benefits";
import Catalog from "@/components/Catalog";
import Footer from "@/components/Footer";
import SceneBackground from "@/components/SceneBackground";
import ScrollTop from "@/components/ScrollTop";
import PageSkeleton from "@/components/PageSkeleton";

async function Content() {
  const [{ data: settings }, { data: products }] = await Promise.all([
    supabase.from("settings").select("*").eq("id", 1).single(),
    supabase.from("products").select("*").order("created_at", { ascending: false }),
  ]);

  const storeName = settings?.store_name ?? "Mi Tienda";
  const tagline = settings?.tagline ?? "";
  const logoUrl = settings?.logo_url ?? null;

  return (
    <>
      <Navbar storeName={storeName} logoUrl={logoUrl} />
      <Hero storeName={storeName} tagline={tagline} />
      <Benefits />

      <section
        id="productos"
        className="bg-gradient-to-b from-transparent via-zinc-950/50 to-zinc-950/80 px-4 py-24 sm:px-6"
      >
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">Productos</h2>
            <div className="mx-auto mt-4 h-1 w-16 rounded-full bg-gradient-to-r from-fuchsia-500 to-cyan-500" />
            <p className="mt-4 text-zinc-400">Elegí el tuyo</p>
          </div>
          <Catalog products={products ?? []} />
        </div>
      </section>

      <Footer storeName={storeName} logoUrl={logoUrl} tagline={tagline} />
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
          <Suspense fallback={<PageSkeleton />}>
            <Content />
          </Suspense>
        </div>
        <ScrollTop />
      </main>
    </ShopShell>
  );
}