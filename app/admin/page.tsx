"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  cost_price: number | null;
  image_url: string | null;
  extra_images: string[] | null;
  category: string | null;
  brand: string | null;
  stock: number;
  active: boolean;
};

async function compressImage(file: File, maxSize = 1400, quality = 0.82): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || file.type === "image/gif") {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

async function uploadImage(original: File) {
  const file = await compressImage(original);
  const ext = file.name.split(".").pop();
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("products").upload(path, file);
  if (error) throw error;
  return supabase.storage.from("products").getPublicUrl(path).data.publicUrl;
}

const money = (n: number) =>
  "$" + Number(n || 0).toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const input =
  "w-full rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-white outline-none focus:border-fuchsia-500";
const small = "mt-1 block rounded-lg border border-white/10 bg-zinc-900 px-2 py-1 text-white";
const button =
  "rounded-xl bg-fuchsia-600 px-5 py-3 font-semibold text-white transition hover:bg-fuchsia-500";
const card = "rounded-3xl border border-white/10 bg-white/5 p-6";

export default function AdminPage() {
  const [logged, setLogged] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const [products, setProducts] = useState<Product[]>([]);

  const [storeName, setStoreName] = useState("");
  const [tagline, setTagline] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [price, setPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [stock, setStock] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);

  const categories = Array.from(new Set(products.map((p) => p.category).filter(Boolean))) as string[];
  const brands = Array.from(new Set(products.map((p) => p.brand).filter(Boolean))) as string[];

  const load = useCallback(async () => {
    const { data: p } = await supabase
      .from("products")
      .select("*")
      .order("brand", { ascending: true, nullsFirst: false })
      .order("name", { ascending: true });
    setProducts((p as Product[]) ?? []);
    const { data: s } = await supabase.from("settings").select("*").eq("id", 1).single();
    if (s) {
      setStoreName(s.store_name ?? "");
      setTagline(s.tagline ?? "");
      setLogoUrl(s.logo_url);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setLogged(!!data.session);
      if (data.session) load();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setLogged(!!session);
      if (session) load();
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMsg("❌ " + error.message);
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setMsg("Guardando...");
    try {
      let url = logoUrl;
      if (logoFile) url = await uploadImage(logoFile);
      const { error } = await supabase
        .from("settings")
        .update({ store_name: storeName, tagline, logo_url: url })
        .eq("id", 1);
      if (error) throw error;
      setLogoUrl(url);
      setLogoFile(null);
      setMsg("✅ Datos de la tienda guardados");
    } catch (err) {
      setMsg("❌ " + (err as Error).message);
    }
  }

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    const formEl = e.currentTarget as HTMLFormElement;
    setMsg("Guardando...");
    try {
      let image_url: string | null = null;
      if (imageFile) image_url = await uploadImage(imageFile);
      const extra_images: string[] = [];
      for (const f of extraFiles) extra_images.push(await uploadImage(f));

      const { error } = await supabase.from("products").insert({
        name,
        description,
        category: category.trim() || null,
        brand: brand.trim() || null,
        price: Number(price),
        cost_price: Number(costPrice || 0),
        stock: Number(stock || 0),
        image_url,
        extra_images,
      });
      if (error) throw error;

      setName("");
      setDescription("");
      setCategory("");
      setBrand("");
      setPrice("");
      setCostPrice("");
      setStock("");
      setImageFile(null);
      setExtraFiles([]);
      formEl.reset();
      setMsg("✅ Producto agregado");
      load();
    } catch (err) {
      setMsg("❌ " + (err as Error).message);
    }
  }

  async function updateProduct(id: string, fields: Partial<Product>) {
    const { error } = await supabase.from("products").update(fields).eq("id", id);
    if (error) setMsg("❌ " + error.message);
    else {
      setMsg("✅ Actualizado");
      load();
    }
  }

  async function addPhotos(p: Product, files: FileList | null) {
    if (!files || files.length === 0) return;
    setMsg("Subiendo fotos...");
    try {
      const urls: string[] = [];
      for (const f of Array.from(files)) urls.push(await uploadImage(f));
      if (!p.image_url) {
        await updateProduct(p.id, {
          image_url: urls[0],
          extra_images: [...(p.extra_images ?? []), ...urls.slice(1)],
        });
      } else {
        await updateProduct(p.id, { extra_images: [...(p.extra_images ?? []), ...urls] });
      }
    } catch (err) {
      setMsg("❌ " + (err as Error).message);
    }
  }

  async function deleteProduct(id: string) {
    if (!confirm("¿Seguro que querés borrar este producto?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) setMsg("❌ " + error.message);
    else {
      setMsg("✅ Producto borrado");
      load();
    }
  }

  const previewProfit =
    price !== "" ? Number(price) - Number(costPrice || 0) : null;

  if (logged === null) {
    return <main className="grid min-h-screen place-items-center bg-zinc-950 text-zinc-400">Cargando...</main>;
  }

  if (!logged) {
    return (
      <main className="grid min-h-screen place-items-center bg-zinc-950 px-6 text-white">
        <form onSubmit={login} className={`${card} w-full max-w-sm space-y-4`}>
          <h1 className="text-2xl font-bold">Panel de administración</h1>
          <input className={input} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className={input} type="password" placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button className={`${button} w-full`}>Entrar</button>
          {msg && <p className="text-sm text-red-400">{msg}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">Panel de administración</h1>
          <div className="flex gap-3">
            <a href="/admin/pedidos" className="rounded-xl border border-fuchsia-500/50 bg-fuchsia-500/10 px-4 py-2 text-sm font-semibold text-fuchsia-300 hover:bg-fuchsia-500/20">
              Pedidos y Ganancias
            </a>
            <a href="/" className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5">Ver tienda</a>
            <button onClick={() => supabase.auth.signOut()} className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5">
              Salir
            </button>
          </div>
        </div>

        {msg && <p className="rounded-xl bg-white/5 px-4 py-3 text-sm">{msg}</p>}

        {/* DATOS DE LA TIENDA */}
        <form onSubmit={saveSettings} className={`${card} space-y-4`}>
          <h2 className="text-xl font-semibold">Datos de la tienda</h2>
          <input className={input} placeholder="Nombre de la tienda" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
          <input className={input} placeholder="Frase principal de la portada" value={tagline} onChange={(e) => setTagline(e.target.value)} />
          <div className="flex items-center gap-4">
            {logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="Logo" className="h-16 w-16 rounded-xl object-contain" />
            )}
            <label className="text-sm text-zinc-400">
              Logo (imagen)
              <input type="file" accept="image/*" className="mt-1 block" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          <button className={button}>Guardar datos</button>
        </form>

        {/* AGREGAR PRODUCTO */}
        <form onSubmit={addProduct} className={`${card} space-y-4`}>
          <h2 className="text-xl font-semibold">Agregar producto</h2>
          <input className={input} placeholder="Nombre" value={name} onChange={(e) => setName(e.target.value)} required />
          <textarea className={input} placeholder="Descripción" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <input className={input} list="lista-categorias" placeholder="Categoría (ej: Descartables)" value={category} onChange={(e) => setCategory(e.target.value)} />
            <input className={input} list="lista-marcas" placeholder="Marca" value={brand} onChange={(e) => setBrand(e.target.value)} />
          </div>
          <datalist id="lista-categorias">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          <datalist id="lista-marcas">{brands.map((b) => <option key={b} value={b} />)}</datalist>

          <div className="grid gap-4 sm:grid-cols-3">
            <input className={input} type="number" step="0.01" min="0" placeholder="Precio venta ($)" value={price} onChange={(e) => setPrice(e.target.value)} required />
            <input className={input} type="number" step="0.01" min="0" placeholder="Precio costo ($)" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} />
            <input className={input} type="number" min="0" placeholder="Stock" value={stock} onChange={(e) => setStock(e.target.value)} />
          </div>

          {previewProfit !== null && (
            <p className="text-xs text-zinc-300">
              Ganancia estimada por unidad:{" "}
              <span className={previewProfit >= 0 ? "font-bold text-emerald-400" : "font-bold text-red-400"}>
                {money(previewProfit)}
              </span>
              {Number(price) > 0 && ` (${Math.round((previewProfit / Number(price)) * 100)}% margen)`}
            </p>
          )}

          <label className="block text-sm text-zinc-400">
            Foto principal
            <input type="file" accept="image/*" className="mt-1 block" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} />
          </label>
          <label className="block text-sm text-zinc-400">
            Más fotos (podés elegir varias)
            <input type="file" accept="image/*" multiple className="mt-1 block" onChange={(e) => setExtraFiles(Array.from(e.target.files ?? []))} />
          </label>
          <button className={button}>Agregar producto</button>
        </form>

        {/* LISTA DE PRODUCTOS */}
        <div className={`${card} space-y-4`}>
          <h2 className="text-xl font-semibold">Mis productos ({products.length})</h2>
          {products.length === 0 && <p className="text-zinc-400">Todavía no cargaste productos.</p>}
          {products.map((p) => {
            const unitProfit = Number(p.price) - Number(p.cost_price || 0);
            return (
              <div key={p.id} className="space-y-3 rounded-2xl border border-white/10 p-4">
                <div className="flex flex-wrap items-center gap-4">
                  {p.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image_url} alt={p.name} className="h-16 w-16 rounded-xl object-cover" />
                  )}
                  <div className="min-w-[140px] flex-1">
                    <p className="font-semibold">{p.name}</p>
                    <p className={`text-xs ${p.active ? "text-emerald-400" : "text-zinc-500"}`}>
                      {p.active ? "Visible en la tienda" : "Oculto"} · {1 + (p.extra_images?.length ?? 0)} foto(s) · Ganancia:{" "}
                      <span className={unitProfit >= 0 ? "font-semibold text-emerald-400" : "font-semibold text-red-400"}>
                        {money(unitProfit)}
                      </span>
                    </p>
                  </div>
                  <button onClick={() => updateProduct(p.id, { active: !p.active })} className="rounded-lg border border-white/10 px-3 py-2 text-xs hover:bg-white/5">
                    {p.active ? "Ocultar" : "Mostrar"}
                  </button>
                  <button onClick={() => deleteProduct(p.id)} className="rounded-lg border border-red-500/40 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10">
                    Borrar
                  </button>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <label className="text-xs text-zinc-400">
                    Título
                    <input
                      className={`${small} w-64`}
                      type="text"
                      defaultValue={p.name}
                      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                      onBlur={(e) => {
                        const trimmed = e.target.value.trim();
                        if (trimmed && trimmed !== p.name) {
                          updateProduct(p.id, { name: trimmed });
                        } else {
                          e.target.value = p.name;
                        }
                      }}
                    />
                  </label>
                  <label className="text-xs text-zinc-400">
                    Precio venta
                    <input
                      className={`${small} w-28`}
                      type="number"
                      step="0.01"
                      defaultValue={p.price}
                      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                      onBlur={(e) => Number(e.target.value) !== Number(p.price) && updateProduct(p.id, { price: Number(e.target.value) })}
                    />
                  </label>
                  <label className="text-xs text-zinc-400">
                    Costo
                    <input
                      className={`${small} w-28`}
                      type="number"
                      step="0.01"
                      defaultValue={p.cost_price ?? 0}
                      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                      onBlur={(e) => Number(e.target.value) !== Number(p.cost_price ?? 0) && updateProduct(p.id, { cost_price: Number(e.target.value) })}
                    />
                  </label>
                  <label className="text-xs text-zinc-400">
                    Stock
                    <input
                      className={`${small} w-20`}
                      type="number"
                      defaultValue={p.stock}
                      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                      onBlur={(e) => Number(e.target.value) !== p.stock && updateProduct(p.id, { stock: Number(e.target.value) })}
                    />
                  </label>
                  <label className="text-xs text-zinc-400">
                    Categoría
                    <input
                      className={`${small} w-32`}
                      list="lista-categorias"
                      defaultValue={p.category ?? ""}
                      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                      onBlur={(e) => (e.target.value.trim() || null) !== p.category && updateProduct(p.id, { category: e.target.value.trim() || null })}
                    />
                  </label>
                  <label className="text-xs text-zinc-400">
                    Marca
                    <input
                      className={`${small} w-28`}
                      list="lista-marcas"
                      defaultValue={p.brand ?? ""}
                      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                      onBlur={(e) => (e.target.value.trim() || null) !== p.brand && updateProduct(p.id, { brand: e.target.value.trim() || null })}
                    />
                  </label>
                  <label className="cursor-pointer rounded-lg border border-white/10 px-3 py-2 text-xs hover:bg-white/5">
                    ＋ Agregar fotos
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addPhotos(p, e.target.files)} />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}