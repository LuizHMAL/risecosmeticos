import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ detail: "Method not allowed" });
  }

  try {
    const customerId = Number(req.body?.customer_id);
    if (!Number.isInteger(customerId) || customerId <= 0) {
      return res.status(400).json({ detail: "customer_id inválido" });
    }

    const result = await query<{
      id: string | number;
      customer_id: string | number;
      total_amount: string | number;
    }>(
      `
      INSERT INTO orders (customer_id, total_amount)
      VALUES ($1, 0)
      RETURNING id, customer_id, total_amount
      `,
      [customerId]
    );

    const row = result.rows[0];
    return res.status(201).json({
      order_id: Number(row.id),
      customer_id: Number(row.customer_id),
      total_amount: Number(row.total_amount),
      order_status: "Cart",
    });
  } catch (error) {
    console.error("Erro ao criar pedido:", error);
    return res.status(500).json({ detail: "Erro ao criar pedido" });
  }
}
