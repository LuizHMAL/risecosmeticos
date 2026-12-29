import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";

function parseId(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const orderId = parseId(req.query.id);
  if (!orderId) {
    return res.status(400).json({ detail: "ID de pedido inválido" });
  }

  if (req.method !== "DELETE") {
    res.setHeader("Allow", ["DELETE"]);
    return res.status(405).json({ detail: "Method not allowed" });
  }

  try {
    const deleted = await query<{ id: string }>(
      "DELETE FROM orders WHERE id = $1 RETURNING id",
      [orderId]
    );

    if (deleted.rows.length === 0) {
      return res.status(404).json({ detail: "Pedido não encontrado" });
    }

    return res.status(200).json({ message: "Pedido removido com sucesso" });
  } catch (error) {
    console.error("Erro ao remover pedido:", error);
    return res.status(500).json({ detail: "Erro ao remover pedido" });
  }
}
