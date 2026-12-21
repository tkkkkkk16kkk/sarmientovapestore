"use client";
import { useMemo, useState } from "react";
import ProductCard, { type Product } from "./ProductCard";

const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const select =
  "w-full rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-fuchsia-500";

export default function Catalog({ products }: { products: Product[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [brand, setBrand] = useState("Todas");
  const [sort, setSort] = useState("nuevos");
  const [onlyStock, setOnlyStock] = useState(false);

  const categories = useMemo(
    () => ["Todas", ...Array.from(new Set(products.map((p) => p.category).filter(Boolean) as string[])).sort()],
    [products]
  );
  const brands = useMemo(
    () => ["Todas", ...Array.from(new Set(products.map((p) => p.brand).filter(Boolean) as string[])).sort()],
    [products]
  );

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    let list = products.filter((p) => {
      if (category !== "Todas" && p.category !== category) return false;
      if (brand !== "Todas" && p.brand !== brand) return false;
      if (onlyStock && p.stock <= 0) return false;
      if (!q) return true;
      return norm([p.name, p.description ?? "", p.brand ?? "", p.category ?? ""].join(" ")).includes(q);
    });

    // Primero aplica el orden seleccionado
    if (sort === "menor") list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "mayor") list = [...list].sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === "az") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "es"));

    // Siempre manda los que están sin stock al final del todo
    list = [...list].sort((a, b) => {
      const aOut = a.stock <= 0 ? 1 : 0;
      const bOut = b.stock <= 0 ? 1 : 0;
      return aOut - bOut;
    });

    return list;
  }, [products, query, category, brand, sort, onlyStock]);

  const hasFilters = query || category !== "Todas" || brand !== "Todas" || onlyStock || sort !== "nuevos";

  function clear() {
    setQuery("");
    setCategory("Todas");
    setBrand("Todas");
    setSort("nuevos");
    setOnlyStock(false);
  }

  return (
    <div>
      {/* Buscador */}
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500">🔍</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por sabor, marca o puffs..."
          className="w-full rounded-2xl border border-white/10 bg-zinc-900/90 py-3 pl-11 pr-4 text-white outline-none focus:border-fuchsia-500"
        />
      </div>

      {/* Categorías + píldora Solo con stock */}
      <div className="mt-3.5 flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setOnlyStock((v) => !v)}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
            onlyStock
              ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
              : "border-white/10 bg-zinc-900/70 text-zinc-300 hover:border-white/25"
          }`}
        >
          {onlyStock ? "✓ Con stock" : "Solo con stock"}
        </button>

        {categories.length > 1 &&
          categories.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition sm:text-sm ${
                category === c
                  ? "border-fuchsia-500 bg-fuchsia-500/15 text-white"
                  : "border-white/10 bg-zinc-900/70 text-zinc-300 hover:border-white/25"
              }`}
            >
              {c}
            </button>
          ))}
      </div>

      {/* Selects compactos lado a lado en móvil */}
      <div className={`mt-3 grid gap-2.5 ${brands.length > 2 ? "grid-cols-2" : "grid-cols-1"} sm:flex sm:flex-wrap sm:items-center`}>
        {brands.length > 2 && (
          <select className={`${select} sm:w-auto`} value={brand} onChange={(e) => setBrand(e.target.value)}>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b === "Todas" ? "Todas las marcas" : b}
              </option>
            ))}
          </select>
        )}
        <select className={`${select} sm:w-auto`} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="nuevos">Más nuevos</option>
          <option value="menor">Precio: menor a mayor</option>
          <option value="mayor">Precio: mayor a menor</option>
          <option value="az">Nombre A-Z</option>
        </select>
      </div>

      <div className="mb-5 mt-3.5 flex items-center justify-between text-xs text-zinc-400 sm:text-sm">
        <span>
          {filtered.length} {filtered.length === 1 ? "producto" : "productos"}
        </span>
        {hasFilters && (
          <button type="button" onClick={clear} className="font-medium text-fuchsia-400 underline">
            Limpiar filtros
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center text-zinc-400">
          <p className="text-lg">No encontramos productos con esos filtros.</p>
          <button type="button" onClick={clear} className="mt-3 text-fuchsia-400 underline">
            Ver todos
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-3">
          {filtered.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}