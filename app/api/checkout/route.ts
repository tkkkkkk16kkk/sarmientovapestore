import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type InItem = { id: string; qty: number };

export async function POST(req: Request) {
  const { name, phone, email, address, method, items } = (await req.json()) as {
    name: string;
    phone: string;
    email: string;
    address: string;
    method: string;
    items: InItem[];
  };

  if (
    !name || !phone || !email || !address ||
    !["mercadopago", "efectivo"].includes(method) ||
    !Array.isArray(items) || items.length === 0 || items.length > 30
  ) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // precios y stock REALES desde la base de datos
  const { data: products } = await admin
    .from("products")
    .select("id,name,price,stock,active")
    .in("id", items.map((i) => i.id));

  const lines: { id: string; name: string; price: number; qty: number }[] = [];
  let total = 0;
  for (const it of items) {
    const qty = Math.floor(Number(it.qty));
    const p = products?.find((x) => x.id === it.id);
    if (!p || !p.active || qty < 1 || qty > 50) {
      return NextResponse.json({ error: "Un producto ya no está disponible." }, { status: 400 });
    }
    if (p.stock < qty) {
      return NextResponse.json({ error: `No hay stock suficiente de ${p.name}.` }, { status: 409 });
    }
    lines.push({ id: p.id, name: p.name, price: Number(p.price), qty });
    total += Number(p.price) * qty;
  }
  total = Math.round(total * 100) / 100;

  const id = crypto.randomUUID();
  const { error } = await admin.from("orders").insert({
    id,
    customer_name: name,
    phone,
    email,
    address,
    items: lines,
    total,
    payment_method: method,
    status: method === "efectivo" ? "efectivo" : "pendiente_pago",
  });
  if (error) {
    return NextResponse.json({ error: "No se pudo registrar el pedido." }, { status: 500 });
  }

  if (method === "efectivo") {
    return NextResponse.json({ orderId: id, total, lines });
  }

  // Mercado Pago
  const site = process.env.NEXT_PUBLIC_SITE_URL!;
  const https = site.startsWith("https");
  const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      items: lines.map((l) => ({
        id: l.id,
        title: l.name,
        quantity: l.qty,
        unit_price: l.price,
        currency_id: "ARS",
      })),
      payer: { name, email },
      external_reference: id,
      back_urls: {
        success: `${site}/gracias?estado=ok`,
        failure: `${site}/gracias?estado=error`,
        pending: `${site}/gracias?estado=pendiente`,
      },
      ...(https ? { auto_return: "approved", notification_url: `${site}/api/mp-webhook` } : {}),
    }),
  });

  if (!res.ok) {
    await admin.from("orders").delete().eq("id", id);
    return NextResponse.json({ error: "No se pudo generar el link de pago." }, { status: 502 });
  }

  const pref = await res.json();
  return NextResponse.json({ orderId: id, total, url: pref.init_point });
}