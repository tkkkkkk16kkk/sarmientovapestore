import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type InItem = { id: string; qty: number };

const SHIPPING_COST = 1000;

export async function POST(req: Request) {
  const { name, phone, delivery, address, method, items } = (await req.json()) as {
    name: string;
    phone: string;
    delivery?: "retiro" | "envio";
    address?: string;
    method: string;
    items: InItem[];
  };

  const isDelivery = delivery === "envio";
  const finalAddress = isDelivery ? (address ?? "").trim() : "Retiro en el local";

  if (
    !name?.trim() ||
    !phone?.trim() ||
    (isDelivery && !finalAddress) ||
    !["mercadopago", "efectivo"].includes(method) ||
    !Array.isArray(items) ||
    items.length === 0 ||
    items.length > 30
  ) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { error: "Faltan variables de entorno de Supabase en Vercel." },
      { status: 500 }
    );
  }

  const admin = createClient(supabaseUrl, serviceKey);

  // precios, costos y stock REALES desde la base de datos
  const { data: products, error: prodError } = await admin
    .from("products")
    .select("id,name,price,cost_price,stock,active")
    .in("id", items.map((i) => i.id));

  if (prodError) {
    return NextResponse.json(
      { error: `Error Supabase: ${prodError.message}` },
      { status: 500 }
    );
  }

  const lines: { id: string; name: string; price: number; cost_price: number; qty: number }[] = [];
  let total = 0;
  for (const it of items) {
    const qty = Math.floor(Number(it.qty));
    const p = products?.find((x) => x.id === it.id);
    if (!p) {
      return NextResponse.json(
        { error: `Producto no encontrado en DB (ID carrito: ${it.id}). Vaciá el carrito y agregalo de nuevo.` },
        { status: 400 }
      );
    }
    if (p.active === false) {
      return NextResponse.json(
        { error: `El producto ${p.name} está desactivado (active=false).` },
        { status: 400 }
      );
    }
    if (qty < 1 || qty > 50) {
      return NextResponse.json({ error: "Cantidad inválida." }, { status: 400 });
    }
    if (p.stock < qty) {
      return NextResponse.json({ error: `No hay stock suficiente de ${p.name}.` }, { status: 409 });
    }
    lines.push({
      id: p.id,
      name: p.name,
      price: Number(p.price),
      cost_price: Number(p.cost_price || 0),
      qty,
    });
    total += Number(p.price) * qty;
  }

  if (isDelivery) {
    lines.push({ id: "envio", name: "Envío a domicilio", price: SHIPPING_COST, cost_price: SHIPPING_COST, qty: 1 });
    total += SHIPPING_COST;
  }

  total = Math.round(total * 100) / 100;

  const id = crypto.randomUUID();
  const { error } = await admin.from("orders").insert({
    id,
    customer_name: name.trim(),
    phone: phone.trim(),
    email: "",
    address: finalAddress,
    items: lines,
    total,
    payment_method: method,
    status: method === "efectivo" ? "efectivo" : "pendiente_pago",
  });
  if (error) {
    return NextResponse.json({ error: `Error al guardar pedido: ${error.message}` }, { status: 500 });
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
      payer: { name: name.trim() },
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
    return NextResponse.json({ error: "No se pudo generar el link de pago en Mercado Pago." }, { status: 502 });
  }

  const pref = await res.json();
  return NextResponse.json({ orderId: id, total, url: pref.init_point });
}