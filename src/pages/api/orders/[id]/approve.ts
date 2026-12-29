import type { NextApiRequest, NextApiResponse } from "next";
import { ensureDbReady, pool } from "@/lib/db";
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
    const result = demoStore.approveReviewOrder(orderId, admin.email);
    if ("error" in result) {
      return res.status(result.status).json({ detail: result.error });
    }
    return res.status(200).json(result);
  }

  await ensureDbReady();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderRes = await client.query<{ id: string; status: string }>(
      "SELECT id, status FROM orders WHERE id = $1 FOR UPDATE",
      [orderId]
    );

    if (orderRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ detail: "Pedido não encontrado." });
    }

    if (orderRes.rows[0].status !== "PENDING_REVIEW") {
      await client.query("ROLLBACK");
      return res.status(400).json({
        detail: `Apenas pedidos em vistoria podem ser aprovados (status atual: ${orderRes.rows[0].status}).`,
      });
    }

    const itemsRes = await client.query<{
      product_id: string | null;
      product_name: string;
      quantity: number;
    }>(
      "SELECT product_id, product_name, quantity FROM order_items WHERE order_id = $1",
      [orderId]
    );

    // Baixa de estoque atômica com lock FOR UPDATE
    for (const item of itemsRes.rows) {
      if (!item.product_id) continue;
      const prodRes = await client.query<{ stock: number }>(
        "SELECT stock FROM product WHERE id = $1 FOR UPDATE",
        [item.product_id]
      );
      if (prodRes.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          detail: `Produto "${item.product_name}" não existe mais no catálogo.`,
        });
      }
      if (prodRes.rows[0].stock < item.quantity) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          detail: `Estoque insuficiente para "${item.product_name}" (disponível: ${prodRes.rows[0].stock}).`,
        });
      }

      await client.query(
        "UPDATE product SET stock = stock - $1, updated_at = NOW() WHERE id = $2",
        [item.quantity, item.product_id]
      );
    }

    await client.query(
      `
      UPDATE orders
      SET status = 'APPROVED',
          approved_by = $1,
          approved_at = NOW(),
          updated_at = NOW()
      WHERE id = $2
      `,
      [admin.email, orderId]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      message: "Pedido aprovado e estoque atualizado com sucesso!",
      status: "APPROVED",
      approved_by: admin.email,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Erro ao aprovar pedido:", error);
    return res.status(500).json({ detail: "Erro ao aprovar pedido." });
  } finally {
    client.release();
  }
}
