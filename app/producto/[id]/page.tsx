import { Suspense } from "react";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ShopShell from "@/components/ShopShell";
import AgeGate from "@/components/AgeGate";
import Navbar from "@/components/Navbar";
import ProductDetail from "@/components/ProductDetail";
import ProductCard from "@/components/ProductCard";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [{ data: settings }, { data: product }] = await Promise.all([
    supabase.from("settings").select("*").eq("id", 1).single(),
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
  ]);

  if (!product) notFound();

  let relatedQuery = supabase
    .from("products")
    .select("*")
    .neq("id", product.id)
    .order("created_at", { ascending: false })
    .limit(3);
  if (product.category) relatedQuery = relatedQuery.eq("category", product.category);
  const { data: related } = await relatedQuery;

  return (
    <>
      <Navbar storeName={settings?.store_name ?? "Mi Tienda"} logoUrl={settings?.logo_url ?? null} />
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-28 sm:px-6">
        <ProductDetail product={product} />

        {related && related.length > 0 && (
          <section className="mt-20">
            <h2 className="mb-6 text-2xl font-bold">También te puede gustar</h2>
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
              {related.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <ShopShell>
      <main className="min-h-dvh overflow-x-hidden bg-gradient-to-b from-zinc-950 via-zinc-950 to-black text-white">
        <AgeGate />
        <Suspense fallback={<div className="grid min-h-dvh place-items-center text-zinc-400">Cargando...</div>}>
          <Detail params={params} />
        </Suspense>
      </main>
    </ShopShell>
  );
}