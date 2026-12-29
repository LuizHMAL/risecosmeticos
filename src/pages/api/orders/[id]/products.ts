import type { NextApiRequest, NextApiResponse } from "next";
import { ensureDbReady, pool } from "@/lib/db";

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

  const productId = Number(req.body?.product_id);
  const quantity = Number(req.body?.quantity);
  if (
    !Number.isInteger(productId) ||
    productId <= 0 ||
    !Number.isInteger(quantity) ||
    quantity <= 0
  ) {
    return res.status(400).json({ detail: "product_id e quantity devem ser inteiros positivos" });
  }

  await ensureDbReady();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    if (req.method === "POST") {
      const priceRes = await client.query<{ price: string }>(
        "SELECT price FROM product WHERE id = $1",
        [productId]
      );
      if (priceRes.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({ detail: "Produto não encontrado" });
      }
      const price = Number(priceRes.rows[0].price);

      const existing = await client.query<{ quantity: number }>(
        "SELECT quantity FROM order_products WHERE order_id = $1 AND product_id = $2",
        [orderId, productId]
      );

      if (existing.rows.length > 0) {
        await client.query(
          "UPDATE order_products SET quantity = quantity + $1 WHERE order_id = $2 AND product_id = $3",
          [quantity, orderId, productId]
        );
      } else {
        await client.query(
          "INSERT INTO order_products (order_id, product_id, quantity, status) VALUES ($1, $2, $3, 'Cart')",
          [orderId, productId, quantity]
        );
      }

      await client.query(
        "UPDATE orders SET total_amount = COALESCE(total_amount, 0) + $1 WHERE id = $2",
        [price * quantity, orderId]
      );

      await client.query("COMMIT");
      return res.status(200).json({ message: "Produto adicionado ao pedido com sucesso" });
    }

    if (req.method === "DELETE") {
      const existing = await client.query<{ quantity: number }>(
        "SELECT quantity FROM order_products WHERE order_id = $1 AND product_id = $2",
        [orderId, productId]
      );
      if (existing.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({ detail: "Produto não existe no pedido" });
      }

      const priceRes = await client.query<{ price: string }>(
        "SELECT price FROM product WHERE id = $1",
        [productId]
      );
      if (priceRes.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({ detail: "Produto não encontrado" });
      }

      const currentQuantity = Number(existing.rows[0].quantity);
      const price = Number(priceRes.rows[0].price);
      let removedQuantity: number;

      if (quantity >= currentQuantity) {
        await client.query(
          "DELETE FROM order_products WHERE order_id = $1 AND product_id = $2",
          [orderId, productId]
        );
        removedQuantity = currentQuantity;
      } else {
        await client.query(
          "UPDATE order_products SET quantity = quantity - $1 WHERE order_id = $2 AND product_id = $3",
          [quantity, orderId, productId]
        );
        removedQuantity = quantity;
      }

      await client.query(
        "UPDATE orders SET total_amount = GREATEST(COALESCE(total_amount, 0) - $1, 0) WHERE id = $2",
        [price * removedQuantity, orderId]
      );

      await client.query("COMMIT");
      return res.status(200).json({ message: "Produto removido do pedido com sucesso" });
    }

    await client.query("ROLLBACK");
    res.setHeader("Allow", ["POST", "DELETE"]);
    return res.status(405).json({ detail: "Method not allowed" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Erro ao atualizar produtos do pedido:", error);
    return res.status(500).json({ detail: "Erro ao processar produto no pedido" });
  } finally {
    client.release();
  }
}
