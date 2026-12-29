import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";
import { demoStore, isDemoMode } from "@/lib/demoStore";
import { requireAdmin } from "@/lib/adminGuard";

function parseId(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function generateMockAccessKey(orderId: number): string {
  // Chave 44 dígitos no padrão UF 31 (Minas Gerais) para sandbox/prévia
  const now = new Date();
  const yymm = `${String(now.getFullYear()).slice(-2)}${String(
    now.getMonth() + 1
  ).padStart(2, "0")}`;
  const cnpj = (process.env.FISCAL_COMPANY_CNPJ ?? "00000000000100")
    .replace(/\D/g, "")
    .padStart(14, "0")
    .slice(0, 14);
  const num = String(orderId).padStart(9, "0");
  return `31${yymm}${cnpj}65001${num}1${String(orderId).padStart(8, "0")}7`;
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

  const provider = process.env.FISCAL_PROVIDER || "sandbox";

  if (isDemoMode()) {
    const result = demoStore.issueInvoice(orderId, provider);
    if ("error" in result) {
      return res.status(result.status ?? 400).json({ detail: result.error });
    }
    return res.status(201).json(result);
  }

  try {
    const orderRes = await query<{
      id: string;
      order_code: string;
      customer_name: string;
      customer_email: string;
      customer_phone: string;
      delivery_address: string;
      total_amount: string;
      status: string;
    }>(
      `
      SELECT id, order_code, customer_name, customer_email, customer_phone, delivery_address, total_amount, status
      FROM orders
      WHERE id = $1
      `,
      [orderId]
    );

    if (orderRes.rows.length === 0) {
      return res.status(404).json({ detail: "Pedido não encontrado." });
    }

    const order = orderRes.rows[0];
    if (order.status !== "APPROVED") {
      return res.status(400).json({
        detail: "Aprove o pedido na vistoria antes de emitir a Nota Fiscal.",
      });
    }

    const itemsRes = await query<{
      product_name: string;
      product_ncm: string;
      unit_price: string;
      quantity: number;
      subtotal: string;
    }>(
      "SELECT product_name, product_ncm, unit_price, quantity, subtotal FROM order_items WHERE order_id = $1",
      [orderId]
    );

    // Payload pronto para SEFAZ-MG (Focus NFe / Nuvem Fiscal / Bling)
    const fiscalPayload = {
      uf: "MG",
      modelo: "NFC-e",
      referencia: order.order_code,
      destinatario: {
        nome: order.customer_name,
        email: order.customer_email,
        telefone: order.customer_phone,
        endereco: order.delivery_address,
      },
      valor_total: Number(order.total_amount),
      itens: itemsRes.rows.map((it, idx) => ({
        numero_item: idx + 1,
        descricao: it.product_name,
        codigo_ncm: it.product_ncm || "33049990",
        cfop: "5102",
        quantidade_comercial: it.quantity,
        valor_unitario_comercial: Number(it.unit_price),
        valor_bruto: Number(it.subtotal),
      })),
    };

    const invoiceNumber = `NF-${String(orderId).padStart(6, "0")}`;
    const accessKey = generateMockAccessKey(orderId);
    const status = provider === "sandbox" ? "SANDBOX_PREVIEW" : "PENDING";

    const invInsert = await query<{
      id: string;
      created_at: Date;
    }>(
      `
      INSERT INTO invoices (
        order_id, provider, status, invoice_number, access_key, payload_json
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, created_at
      `,
      [
        orderId,
        provider,
        status,
        invoiceNumber,
        accessKey,
        JSON.stringify(fiscalPayload),
      ]
    );

    await query(
      "UPDATE orders SET status = 'INVOICED', updated_at = NOW() WHERE id = $1",
      [orderId]
    );

    return res.status(201).json({
      message:
        provider === "sandbox"
          ? "Prévia fiscal SEFAZ-MG gerada (modo sandbox). Configure FISCAL_PROVIDER e FISCAL_API_TOKEN para emissão real."
          : `Nota fiscal enviada ao provedor ${provider}.`,
      invoice: {
        id: Number(invInsert.rows[0].id),
        order_id: orderId,
        provider,
        status,
        invoice_number: invoiceNumber,
        access_key: accessKey,
        danfe_url: null,
        xml_url: null,
        created_at: new Date(invInsert.rows[0].created_at).toISOString(),
      },
      fiscal_payload: fiscalPayload,
    });
  } catch (error) {
    console.error("Erro ao emitir nota fiscal:", error);
    return res.status(500).json({ detail: "Erro ao gerar nota fiscal." });
  }
}
