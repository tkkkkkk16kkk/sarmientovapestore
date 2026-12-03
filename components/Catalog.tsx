"use client";
import { useMemo, useState } from "react";
import ProductCard, { type Product } from "./ProductCard";

const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const select =
  "rounded-xl border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-fuchsia-500";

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
    if (sort === "menor") list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "mayor") list = [...list].sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === "az") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "es"));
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
          placeholder="Buscar productos..."
          className="w-full rounded-2xl border border-white/10 bg-zinc-900/80 py-3 pl-11 pr-4 text-white outline-none backdrop-blur focus:border-fuchsia-500"
        />
      </div>

      {/* Categorías */}
      {categories.length > 1 && (
        <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm transition ${
                category === c ? "border-fuchsia-500 bg-fuchsia-500/10" : "border-white/10 text-zinc-300"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {/* Filtros */}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {brands.length > 2 && (
          <select className={select} value={brand} onChange={(e) => setBrand(e.target.value)}>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b === "Todas" ? "Todas las marcas" : b}
              </option>
            ))}
          </select>
        )}
        <select className={select} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="nuevos">Más nuevos</option>
          <option value="menor">Precio: menor a mayor</option>
          <option value="mayor">Precio: mayor a menor</option>
          <option value="az">Nombre A-Z</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-zinc-300">
          <input type="checkbox" checked={onlyStock} onChange={(e) => setOnlyStock(e.target.checked)} />
          Solo con stock
        </label>
        {hasFilters && (
          <button onClick={clear} className="text-sm text-fuchsia-400 underline">
            Limpiar filtros
          </button>
        )}
      </div>

      <p className="mb-6 mt-4 text-sm text-zinc-500">
        {filtered.length} {filtered.length === 1 ? "producto" : "productos"}
      </p>

      {filtered.length === 0 ? (
        <div className="py-16 text-center text-zinc-400">
          <p className="text-lg">No encontramos productos con esos filtros.</p>
          <button onClick={clear} className="mt-3 text-fuchsia-400 underline">
            Ver todos
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {filtered.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}