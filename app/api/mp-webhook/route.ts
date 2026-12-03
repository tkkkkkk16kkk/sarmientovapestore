import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  const url = new URL(req.url);
  let paymentId = url.searchParams.get("data.id") || url.searchParams.get("id");
  let kind = url.searchParams.get("type") || url.searchParams.get("topic");

  try {
    const body = await req.json();
    if (!paymentId && body?.data?.id) paymentId = String(body.data.id);
    if (!kind && body?.type) kind = body.type;
  } catch {}

  if (!paymentId || (kind && kind !== "payment")) {
    return NextResponse.json({ ok: true });
  }

  // se consulta el pago directamente a Mercado Pago
  const r = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` },
  });
  if (!r.ok) return NextResponse.json({ error: "No se pudo verificar" }, { status: 502 }); // MP reintenta

  const pay = await r.json();
  if (pay.status !== "approved" || !pay.external_reference) {
    return NextResponse.json({ ok: true });
  }

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: current } = await admin
    .from("orders")
    .select("*")
    .eq("id", pay.external_reference)
    .single();

  if (!current || current.status !== "pendiente_pago") return NextResponse.json({ ok: true });
  if (Math.abs(Number(current.total) - Number(pay.transaction_amount)) > 0.01) {
    return NextResponse.json({ ok: true }); // el monto no coincide: no se marca como pagado
  }

  // solo pasa de "pendiente_pago" a "pagado" una vez
  const { data: order } = await admin
    .from("orders")
    .update({ status: "pagado", payment_id: String(pay.id), paid_at: new Date().toISOString() })
    .eq("id", current.id)
    .eq("status", "pendiente_pago")
    .select()
    .single();

  if (order) {
    for (const it of order.items as { id: string; qty: number }[]) {
      await admin.rpc("decrement_stock", { p_id: it.id, p_qty: it.qty });
    }
  }

  return NextResponse.json({ ok: true });
}