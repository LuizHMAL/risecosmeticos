import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";
import type { OrderStatus } from "@/types";

const ALLOWED_STATUSES: ReadonlySet<string> = new Set([
  "Cart",
  "OnBuying",
  "Finished",
  "Canceled",
]);

function parseId(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).json({ detail: "Method not allowed" });
  }

  const orderId = parseId(req.query.id);
  const status = Array.isArray(req.query.status)
    ? req.query.status[0]
    : req.query.status;

  if (!orderId) {
    return res.status(400).json({ detail: "ID de pedido inválido" });
  }

  if (!status || !ALLOWED_STATUSES.has(status)) {
    return res.status(400).json({ detail: "Status inválido para pedido." });
  }

  try {
    const result = await query<{
      order_id: string | number;
      customer_id: string | number;
      total_amount: string | number;
      product_id: string | number | null;
      quantity: number | null;
      product_name: string | null;
      product_price: string | number | null;
    }>(
      `
      SELECT
        o.id AS order_id,
        o.customer_id,
        o.total_amount,
        op.product_id,
        op.quantity,
        p.name AS product_name,
        p.price AS product_price
      FROM orders o
      LEFT JOIN order_products op
        ON o.id = op.order_id
        AND op.status = $1
      LEFT JOIN product p
        ON op.product_id = p.id
      WHERE o.id = $2
      `,
      [status, orderId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ detail: "Pedido não encontrado" });
    }

    const first = result.rows[0];
    const products = result.rows
      .filter((r) => r.product_id !== null)
      .map((r) => ({
        product_id: Number(r.product_id),
        quantity: Number(r.quantity),
        name: r.product_name ?? "",
        price: Number(r.product_price ?? 0),
      }));

    return res.status(200).json({
      order_id: Number(first.order_id),
      customer_id: Number(first.customer_id),
      total_amount: Number(first.total_amount),
      products,
      status: status as OrderStatus,
    });
  } catch (error) {
    console.error("Erro ao buscar pedido:", error);
    return res.status(500).json({ detail: "Erro ao buscar pedido" });
  }
}
