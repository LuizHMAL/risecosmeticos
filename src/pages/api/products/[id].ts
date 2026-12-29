import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";
import { demoStore, isDemoMode } from "@/lib/demoStore";
import { requireAdmin } from "@/lib/adminGuard";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  mapProductRow,
  PRODUCT_SELECT_SQL,
  resolveBrandId,
  resolveCategoryId,
  type ProductRow,
} from "./index";

function parseId(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const productId = parseId(req.query.id);
  if (!productId) {
    return res.status(400).json({ detail: "ID de produto inválido." });
  }

  if (req.method === "GET") {
    if (isDemoMode()) {
      const demoProd = demoStore.getProduct(productId);
      if (!demoProd) {
        return res.status(404).json({ detail: "Produto não encontrado." });
      }
      return res.status(200).json(demoProd);
    }
    try {
      const result = await query<ProductRow>(
        `${PRODUCT_SELECT_SQL} WHERE p.id = $1`,
        [productId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ detail: "Produto não encontrado." });
      }

      return res.status(200).json(mapProductRow(result.rows[0]));
    } catch (error) {
      console.error("Erro ao buscar produto:", error);
      return res.status(500).json({ detail: "Erro ao buscar produto." });
    }
  }

  if (req.method === "PUT" || req.method === "PATCH") {
    if (!checkRateLimit(req, res, { key: "products-write", limit: 40, windowMs: 60_000 })) {
      return;
    }
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    if (isDemoMode()) {
      const current = demoStore.getProduct(productId);
      if (!current) {
        return res.status(404).json({ detail: "Produto não encontrado." });
      }
      const body = (req.body ?? {}) as Record<string, unknown>;
      const nextName = body.name !== undefined ? String(body.name).trim() : current.name;
      if (!nextName) {
        return res.status(400).json({ detail: "Nome do produto é obrigatório." });
      }
      const nextPrice = body.price !== undefined ? Number(body.price) : current.price;
      if (!Number.isFinite(nextPrice) || nextPrice < 0) {
        return res.status(400).json({ detail: "Preço deve ser um número maior ou igual a zero." });
      }
      const nextStock = body.stock !== undefined ? Number(body.stock) : current.stock;
      if (!Number.isInteger(nextStock) || nextStock < 0) {
        return res.status(400).json({ detail: "Estoque deve ser um número inteiro maior ou igual a zero." });
      }
      const updatedDemo = demoStore.updateProduct(productId, {
        name: nextName,
        description: body.description !== undefined ? String(body.description).trim() : current.description,
        price: nextPrice,
        stock: nextStock,
        image_url: body.image_url !== undefined ? String(body.image_url).trim() : current.image_url,
        brand_id:
          body.brand_id !== undefined
            ? body.brand_id === null || body.brand_id === ""
              ? null
              : Number(body.brand_id)
            : current.brand_id,
        category_id:
          body.category_id !== undefined
            ? body.category_id === null || body.category_id === ""
              ? null
              : Number(body.category_id)
            : current.category_id,
      });
      return res.status(200).json(updatedDemo);
    }
    try {
      const existing = await query<ProductRow>(
        `${PRODUCT_SELECT_SQL} WHERE p.id = $1`,
        [productId]
      );

      if (existing.rows.length === 0) {
        return res.status(404).json({ detail: "Produto não encontrado." });
      }

      const current = existing.rows[0];
      const body = (req.body ?? {}) as Record<string, unknown>;

      const nextName =
        body.name !== undefined ? String(body.name).trim() : current.name;
      if (!nextName) {
        return res.status(400).json({ detail: "Nome do produto é obrigatório." });
      }

      const nextDescription =
        body.description !== undefined
          ? String(body.description).trim()
          : current.description ?? "";

      const nextPrice =
        body.price !== undefined ? Number(body.price) : Number(current.price);
      if (!Number.isFinite(nextPrice) || nextPrice < 0) {
        return res
          .status(400)
          .json({ detail: "Preço deve ser um número maior ou igual a zero." });
      }

      const nextStock =
        body.stock !== undefined ? Number(body.stock) : Number(current.stock);
      if (!Number.isInteger(nextStock) || nextStock < 0) {
        return res
          .status(400)
          .json({ detail: "Estoque deve ser um número inteiro maior ou igual a zero." });
      }

      const nextImageUrl =
        body.image_url !== undefined
          ? String(body.image_url).trim()
          : current.image_url ?? "";

      const hasBrandField =
        body.brand_id !== undefined ||
        body.brand_slug !== undefined ||
        body.brand_name !== undefined;
      const nextBrandId = hasBrandField
        ? await resolveBrandId(body)
        : current.brand_id !== null
          ? Number(current.brand_id)
          : null;

      const hasCategoryField =
        body.category_id !== undefined ||
        body.category_slug !== undefined ||
        body.category_name !== undefined;
      const nextCategoryId = hasCategoryField
        ? await resolveCategoryId(body)
        : current.category_id !== null
          ? Number(current.category_id)
          : null;

      await query(
        `
        UPDATE product
        SET name = $1,
            description = $2,
            price = $3,
            stock = $4,
            image_url = $5,
            brand_id = $6,
            category_id = $7,
            updated_at = NOW()
        WHERE id = $8
        `,
        [
          nextName,
          nextDescription,
          nextPrice,
          nextStock,
          nextImageUrl,
          nextBrandId,
          nextCategoryId,
          productId,
        ]
      );

      const updated = await query<ProductRow>(
        `${PRODUCT_SELECT_SQL} WHERE p.id = $1`,
        [productId]
      );

      return res.status(200).json(mapProductRow(updated.rows[0]));
    } catch (error) {
      console.error("Erro ao atualizar produto:", error);
      return res.status(500).json({ detail: "Erro ao atualizar produto." });
    }
  }

  if (req.method === "DELETE") {
    if (!checkRateLimit(req, res, { key: "products-write", limit: 40, windowMs: 60_000 })) {
      return;
    }
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    if (isDemoMode()) {
      if (!demoStore.deleteProduct(productId)) {
        return res.status(404).json({ detail: "Produto não encontrado." });
      }
      return res.status(200).json({ message: "Produto removido com sucesso" });
    }
    try {
      const deleted = await query<{ id: string }>(
        "DELETE FROM product WHERE id = $1 RETURNING id",
        [productId]
      );

      if (deleted.rows.length === 0) {
        return res.status(404).json({ detail: "Produto não encontrado." });
      }

      return res.status(200).json({ message: "Produto removido com sucesso" });
    } catch (error) {
      console.error("Erro ao remover produto:", error);
      return res.status(500).json({ detail: "Erro ao remover produto." });
    }
  }

  res.setHeader("Allow", ["GET", "PUT", "PATCH", "DELETE"]);
  return res.status(405).json({ detail: "Method not allowed" });
}
