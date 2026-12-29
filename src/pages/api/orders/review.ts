import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";
import { demoStore, isDemoMode } from "@/lib/demoStore";
import { requireAdmin } from "@/lib/adminGuard";
import type { ReviewOrder } from "@/types";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).json({ detail: "Method not allowed" });
  }

  const admin = await requireAdmin(req, res);
  if (!admin) return;

  if (isDemoMode()) {
    return res.status(200).json(demoStore.listReviewOrders());
  }

  try {
    const statusFilter =
      typeof req.query.status === "string" ? req.query.status.trim() : "";

    const where = statusFilter
      ? "WHERE o.order_code IS NOT NULL AND o.status = $1"
      : "WHERE o.order_code IS NOT NULL";
    const params = statusFilter ? [statusFilter] : [];

    const ordersRes = await query<{
      id: string;
      order_code: string;
      customer_name: string;
      customer_email: string;
      customer_phone: string;
      delivery_address: string;
      notes: string;
      status: ReviewOrder["status"];
      total_amount: string;
      approved_by: string | null;
      approved_at: Date | null;
      created_at: Date;
    }>(
      `
      SELECT
        o.id, o.order_code, o.customer_name, o.customer_email,
        o.customer_phone, o.delivery_address, o.notes, o.status,
        o.total_amount, o.approved_by, o.approved_at, o.created_at
      FROM orders o
      ${where}
      ORDER BY o.id DESC
      LIMIT 100
      `,
      params
    );

    if (ordersRes.rows.length === 0) {
      return res.status(200).json([]);
    }

    const orderIds = ordersRes.rows.map((r) => Number(r.id));

    const [itemsRes, invoicesRes] = await Promise.all([
      query<{
        id: string;
        order_id: string;
        product_id: string | null;
        product_name: string;
        product_ncm: string;
        unit_price: string;
        quantity: number;
        subtotal: string;
      }>(
        `
        SELECT id, order_id, product_id, product_name, product_ncm, unit_price, quantity, subtotal
        FROM order_items
        WHERE order_id = ANY($1::bigint[])
        ORDER BY id ASC
        `,
        [orderIds]
      ),
      query<{
        id: string;
        order_id: string;
        provider: string;
        status: string;
        invoice_number: string | null;
        access_key: string | null;
        danfe_url: string | null;
        xml_url: string | null;
        created_at: Date;
      }>(
        `
        SELECT id, order_id, provider, status, invoice_number, access_key, danfe_url, xml_url, created_at
        FROM invoices
        WHERE order_id = ANY($1::bigint[])
        ORDER BY id DESC
        `,
        [orderIds]
      ),
    ]);

    const itemsByOrder = new Map<number, ReviewOrder["items"]>();
    for (const item of itemsRes.rows) {
      const oid = Number(item.order_id);
      const list = itemsByOrder.get(oid) ?? [];
      list.push({
        id: Number(item.id),
        product_id: item.product_id ? Number(item.product_id) : null,
        product_name: item.product_name,
        product_ncm: item.product_ncm,
        unit_price: Number(item.unit_price),
        quantity: Number(item.quantity),
        subtotal: Number(item.subtotal),
      });
      itemsByOrder.set(oid, list);
    }

    const invoiceByOrder = new Map<number, ReviewOrder["invoice"]>();
    for (const inv of invoicesRes.rows) {
      const oid = Number(inv.order_id);
      if (!invoiceByOrder.has(oid)) {
        invoiceByOrder.set(oid, {
          id: Number(inv.id),
          order_id: oid,
          provider: inv.provider,
          status: inv.status,
          invoice_number: inv.invoice_number,
          access_key: inv.access_key,
          danfe_url: inv.danfe_url,
          xml_url: inv.xml_url,
          created_at: new Date(inv.created_at).toISOString(),
        });
      }
    }

    const result: ReviewOrder[] = ordersRes.rows.map((o) => {
      const oid = Number(o.id);
      return {
        id: oid,
        order_code: o.order_code,
        customer_name: o.customer_name,
        customer_email: o.customer_email,
        customer_phone: o.customer_phone,
        delivery_address: o.delivery_address,
        notes: o.notes,
        status: o.status,
        total_amount: Number(o.total_amount),
        approved_by: o.approved_by,
        approved_at: o.approved_at ? new Date(o.approved_at).toISOString() : null,
        created_at: new Date(o.created_at).toISOString(),
        items: itemsByOrder.get(oid) ?? [],
        invoice: invoiceByOrder.get(oid) ?? null,
      };
    });

    return res.status(200).json(result);
  } catch (error) {
    console.error("Erro ao listar pedidos para vistoria:", error);
    return res.status(500).json({ detail: "Erro ao listar pedidos." });
  }
}
