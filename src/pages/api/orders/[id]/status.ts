import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";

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
  if (req.method !== "PUT") {
    res.setHeader("Allow", ["PUT"]);
    return res.status(405).json({ detail: "Method not allowed" });
  }

  const orderId = parseId(req.query.id);
  const status = req.body?.order_status ?? req.query.status;

  if (!orderId) {
    return res.status(400).json({ detail: "ID de pedido inválido" });
  }

  if (typeof status !== "string" || !ALLOWED_STATUSES.has(status)) {
    return res.status(400).json({ detail: "Status inválido para pedido." });
  }

  try {
    await query(
      "UPDATE order_products SET status = $1 WHERE order_id = $2",
      [status, orderId]
    );

    return res.status(200).json({ message: "Status do pedido atualizado com sucesso" });
  } catch (error) {
    console.error("Erro ao atualizar status do pedido:", error);
    return res.status(500).json({ detail: "Erro ao atualizar status do pedido" });
  }
}
