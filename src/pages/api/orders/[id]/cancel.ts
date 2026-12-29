import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";
import { demoStore, isDemoMode } from "@/lib/demoStore";
import { requireAdmin } from "@/lib/adminGuard";

function parseId(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ detail: "Method not allowed" });
  }

  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const orderId = parseId(req.query.id);
  if (!orderId) {
    return res.status(400).json({ detail: "ID de pedido inválido." });
  }

  if (isDemoMode()) {
    const result = demoStore.cancelReviewOrder(orderId);
    if ("error" in result) {
      return res.status(result.status).json({ detail: result.error });
    }
    return res.status(200).json(result);
  }

  try {
    const updated = await query<{ id: string }>(
      `
      UPDATE orders
      SET status = 'CANCELED', updated_at = NOW()
      WHERE id = $1 AND status IN ('PENDING_REVIEW', 'APPROVED')
      RETURNING id
      `,
      [orderId]
    );

    if (updated.rows.length === 0) {
      return res.status(404).json({
        detail: "Pedido não encontrado ou não pode ser cancelado.",
      });
    }

    return res.status(200).json({
      message: "Pedido cancelado com sucesso.",
      status: "CANCELED",
    });
  } catch (error) {
    console.error("Erro ao cancelar pedido:", error);
    return res.status(500).json({ detail: "Erro ao cancelar pedido." });
  }
}
