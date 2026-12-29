import type { NextApiRequest, NextApiResponse } from "next";
import { z } from "zod";
import { ensureDbReady, pool } from "@/lib/db";
import { demoStore, isDemoMode } from "@/lib/demoStore";
import { checkRateLimit } from "@/lib/rateLimit";
import { getRequestSession } from "@/lib/adminGuard";

const CheckoutSchema = z.object({
  customer_name: z.string().trim().min(2, "Informe seu nome completo.").max(120),
  customer_email: z
    .string()
    .trim()
    .email("Informe um e-mail válido.")
    .optional()
    .or(z.literal("")),
  customer_phone: z
    .string()
    .trim()
    .min(10, "Informe seu WhatsApp com DDD.")
    .max(25),
  delivery_address: z
    .string()
    .trim()
    .min(5, "Informe o endereço ou bairro para entrega em MG.")
    .max(300),
  notes: z.string().trim().max(500).optional().default(""),
  items: z
    .array(
      z.object({
        product_id: z.number().int().positive(),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1, "O carrinho está vazio."),
});

function buildOrderCode(id: number): string {
  const year = new Date().getFullYear();
  return `RSB-${year}-${String(id).padStart(4, "0")}`;
}

function buildWhatsappUrl(params: {
  orderCode: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
  items: { product_name: string; quantity: number; unit_price: number; subtotal: number }[];
  totalAmount: number;
}): string {
  const storePhone = (
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "5531999999999"
  ).replace(/\D/g, "");

  const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const lines = [
    `Olá, Rise Sousa Beauty! Acabei de fazer o pedido *#${params.orderCode}* pelo site:`,
    "",
    ...params.items.map(
      (i) => `• ${i.quantity}x ${i.product_name} — ${brl.format(i.subtotal)}`
    ),
    "",
    `*Total:* ${brl.format(params.totalAmount)}`,
    `*Cliente:* ${params.customerName}`,
    `*WhatsApp:* ${params.customerPhone}`,
    `*Entrega:* ${params.deliveryAddress}`,
  ];

  if (params.notes) {
    lines.push(`*Obs:* ${params.notes}`);
  }

  lines.push("", "Aguardo a confirmação e vistoria do pedido!");

  return `https://wa.me/${storePhone}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ detail: "Method not allowed" });
  }

  if (
    !checkRateLimit(req, res, {
      key: "checkout",
      limit: 15,
      windowMs: 60_000,
    })
  ) {
    return;
  }

  const parsed = CheckoutSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return res.status(400).json({
      detail: firstIssue?.message ?? "Dados do pedido inválidos.",
    });
  }

  const data = parsed.data;

  // Modo Demo (Vercel sem banco externo)
  if (isDemoMode()) {
    const created = demoStore.createReviewOrder(data);
    if ("error" in created) {
      return res.status(400).json({ detail: created.error });
    }
    const whatsapp_url = buildWhatsappUrl({
      orderCode: created.order_code,
      customerName: created.customer_name,
      customerPhone: created.customer_phone,
      deliveryAddress: created.delivery_address,
      notes: created.notes,
      items: created.items,
      totalAmount: created.total_amount,
    });
    return res.status(201).json({ order: created, whatsapp_url });
  }

  const session = await getRequestSession(req);
  await ensureDbReady();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const resolvedItems: {
      product_id: number;
      product_name: string;
      product_ncm: string;
      unit_price: number;
      quantity: number;
      subtotal: number;
    }[] = [];

    let totalAmount = 0;

    // Anti-adulteração: sempre busca preço, nome, NCM e estoque direto do banco
    for (const reqItem of data.items) {
      const prodRes = await client.query<{
        id: string;
        name: string;
        price: string;
        stock: number;
        ncm: string;
      }>("SELECT id, name, price, stock, ncm FROM product WHERE id = $1", [
        reqItem.product_id,
      ]);

      if (prodRes.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({
          detail: `Produto #${reqItem.product_id} não encontrado no catálogo.`,
        });
      }

      const prod = prodRes.rows[0];
      if (prod.stock < reqItem.quantity) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          detail: `Estoque insuficiente para "${prod.name}" (disponível: ${prod.stock}).`,
        });
      }

      const unitPrice = Number(prod.price);
      const subtotal = Number((unitPrice * reqItem.quantity).toFixed(2));
      totalAmount = Number((totalAmount + subtotal).toFixed(2));

      resolvedItems.push({
        product_id: Number(prod.id),
        product_name: prod.name,
        product_ncm: prod.ncm || "33049990",
        unit_price: unitPrice,
        quantity: reqItem.quantity,
        subtotal,
      });
    }

    const orderInsert = await client.query<{ id: string; created_at: Date }>(
      `
      INSERT INTO orders (
        auth_user_id,
        customer_name,
        customer_email,
        customer_phone,
        delivery_address,
        notes,
        status,
        total_amount
      )
      VALUES ($1, $2, $3, $4, $5, $6, 'PENDING_REVIEW', $7)
      RETURNING id, created_at
      `,
      [
        session?.user?.id ?? null,
        data.customer_name,
        data.customer_email || session?.user?.email || "",
        data.customer_phone,
        data.delivery_address,
        data.notes ?? "",
        totalAmount,
      ]
    );

    const orderId = Number(orderInsert.rows[0].id);
    const orderCode = buildOrderCode(orderId);

    await client.query("UPDATE orders SET order_code = $1 WHERE id = $2", [
      orderCode,
      orderId,
    ]);

    for (const item of resolvedItems) {
      await client.query(
        `
        INSERT INTO order_items (
          order_id, product_id, product_name, product_ncm, unit_price, quantity, subtotal
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        `,
        [
          orderId,
          item.product_id,
          item.product_name,
          item.product_ncm,
          item.unit_price,
          item.quantity,
          item.subtotal,
        ]
      );
    }

    await client.query("COMMIT");

    const order = {
      id: orderId,
      order_code: orderCode,
      customer_name: data.customer_name,
      customer_email: data.customer_email || session?.user?.email || "",
      customer_phone: data.customer_phone,
      delivery_address: data.delivery_address,
      notes: data.notes ?? "",
      status: "PENDING_REVIEW" as const,
      total_amount: totalAmount,
      approved_by: null,
      approved_at: null,
      created_at: new Date(orderInsert.rows[0].created_at).toISOString(),
      items: resolvedItems,
      invoice: null,
    };

    const whatsapp_url = buildWhatsappUrl({
      orderCode,
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      deliveryAddress: order.delivery_address,
      notes: order.notes,
      items: resolvedItems,
      totalAmount,
    });

    return res.status(201).json({ order, whatsapp_url });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Erro no checkout:", error);
    return res.status(500).json({ detail: "Erro ao registrar pedido." });
  } finally {
    client.release();
  }
}
