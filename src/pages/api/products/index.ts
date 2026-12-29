import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";
import { demoStore, isDemoMode } from "@/lib/demoStore";
import { requireAdmin } from "@/lib/adminGuard";
import { checkRateLimit } from "@/lib/rateLimit";
import type { Product } from "@/types";

export interface ProductRow {
  id: string | number;
  name: string;
  description: string;
  price: string | number;
  stock: number;
  image_url: string;
  brand_id: string | number | null;
  brand_name: string | null;
  brand_slug: string | null;
  category_id: string | number | null;
  category_name: string | null;
  category_slug: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export const PRODUCT_SELECT_SQL = `
  SELECT
    p.id,
    p.name,
    p.description,
    p.price,
    p.stock,
    p.image_url,
    p.brand_id,
    b.name AS brand_name,
    b.slug AS brand_slug,
    p.category_id,
    c.name AS category_name,
    c.slug AS category_slug,
    p.created_at,
    p.updated_at
  FROM product p
  LEFT JOIN brands b ON b.id = p.brand_id
  LEFT JOIN categories c ON c.id = p.category_id
`;

export function mapProductRow(row: ProductRow): Product {
  return {
    id: Number(row.id),
    name: row.name,
    description: row.description ?? "",
    price: Number(row.price),
    stock: Number(row.stock),
    image_url: row.image_url ?? "",
    brand_id: row.brand_id !== null ? Number(row.brand_id) : null,
    brand_name: row.brand_name ?? null,
    brand_slug: row.brand_slug ?? null,
    category_id: row.category_id !== null ? Number(row.category_id) : null,
    category_name: row.category_name ?? null,
    category_slug: row.category_slug ?? null,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
  };
}

function parseOptionalInt(val: unknown): number | null {
  if (val === undefined || val === null || val === "") return null;
  const num = Number(val);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export async function resolveBrandId(body: Record<string, unknown>): Promise<number | null> {
  const byId = parseOptionalInt(body.brand_id);
  if (byId) return byId;

  const slugOrName =
    typeof body.brand_slug === "string" && body.brand_slug.trim()
      ? body.brand_slug.trim()
      : typeof body.brand_name === "string" && body.brand_name.trim()
        ? body.brand_name.trim()
        : null;

  if (!slugOrName) return null;

  const found = await query<{ id: string | number }>(
    "SELECT id FROM brands WHERE slug = LOWER($1) OR name ILIKE $1 LIMIT 1",
    [slugOrName]
  );
  return found.rows[0] ? Number(found.rows[0].id) : null;
}

export async function resolveCategoryId(body: Record<string, unknown>): Promise<number | null> {
  const byId = parseOptionalInt(body.category_id);
  if (byId) return byId;

  const slugOrName =
    typeof body.category_slug === "string" && body.category_slug.trim()
      ? body.category_slug.trim()
      : typeof body.category_name === "string" && body.category_name.trim()
        ? body.category_name.trim()
        : null;

  if (!slugOrName) return null;

  const found = await query<{ id: string | number }>(
    "SELECT id FROM categories WHERE slug = LOWER($1) OR name ILIKE $1 LIMIT 1",
    [slugOrName]
  );
  return found.rows[0] ? Number(found.rows[0].id) : null;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "GET") {
    try {
      const rawPage = Number(req.query.page ?? 1);
      const rawSize = Number(req.query.size ?? 12);
      const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
      const brand = typeof req.query.brand === "string" ? req.query.brand.trim() : "";
      const category = typeof req.query.category === "string" ? req.query.category.trim() : "";

      const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
      const size = Number.isInteger(rawSize) && rawSize > 0 && rawSize <= 100 ? rawSize : 12;

      if (isDemoMode()) {
        return res.status(200).json(
          demoStore.listProducts({ page, size, search, brand, category })
        );
      }

      const offset = (page - 1) * size;

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (search) {
        params.push(`%${search}%`);
        const idx = params.length;
        conditions.push(
          `(p.name ILIKE $${idx} OR p.description ILIKE $${idx} OR COALESCE(b.name, '') ILIKE $${idx} OR COALESCE(c.name, '') ILIKE $${idx})`
        );
      }

      if (brand) {
        if (/^\d+$/.test(brand)) {
          params.push(Number(brand));
          conditions.push(`p.brand_id = $${params.length}`);
        } else {
          params.push(brand);
          const idx = params.length;
          conditions.push(`(b.slug = LOWER($${idx}) OR b.name ILIKE $${idx})`);
        }
      }

      if (category) {
        if (/^\d+$/.test(category)) {
          params.push(Number(category));
          conditions.push(`p.category_id = $${params.length}`);
        } else {
          params.push(category);
          const idx = params.length;
          conditions.push(`(c.slug = LOWER($${idx}) OR c.name ILIKE $${idx})`);
        }
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      const countResult = await query<{ count: string }>(
        `
        SELECT COUNT(*)::text AS count
        FROM product p
        LEFT JOIN brands b ON b.id = p.brand_id
        LEFT JOIN categories c ON c.id = p.category_id
        ${whereClause}
        `,
        params
      );
      const total = Number(countResult.rows[0]?.count ?? 0);

      const listParams = [...params, size, offset];
      const limitIdx = params.length + 1;
      const offsetIdx = params.length + 2;

      const listResult = await query<ProductRow>(
        `
        ${PRODUCT_SELECT_SQL}
        ${whereClause}
        ORDER BY p.id DESC
        LIMIT $${limitIdx} OFFSET $${offsetIdx}
        `,
        listParams
      );

      return res.status(200).json({
        page,
        size,
        total,
        totalPages: Math.max(1, Math.ceil(total / size)),
        data: listResult.rows.map(mapProductRow),
      });
    } catch (error) {
      console.error("Erro ao listar produtos:", error);
      return res.status(500).json({ detail: "Erro ao listar produtos." });
    }
  }

  if (req.method === "POST") {
    if (!checkRateLimit(req, res, { key: "products-write", limit: 40, windowMs: 60_000 })) {
      return;
    }
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const { name, description = "", price, stock, image_url = "" } = body;

      if (typeof name !== "string" || name.trim().length === 0) {
        return res.status(400).json({ detail: "Nome do produto é obrigatório." });
      }

      const parsedPrice = Number(price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({ detail: "Preço deve ser um número maior ou igual a zero." });
      }

      const parsedStock = Number(stock);
      if (!Number.isInteger(parsedStock) || parsedStock < 0) {
        return res.status(400).json({ detail: "Estoque deve ser um número inteiro maior ou igual a zero." });
      }

      if (isDemoMode()) {
        const createdDemo = demoStore.createProduct({
          name: name.trim(),
          description: typeof description === "string" ? description.trim() : "",
          price: parsedPrice,
          stock: parsedStock,
          image_url: typeof image_url === "string" ? image_url.trim() : "",
          brand_id: parseOptionalInt(body.brand_id),
          category_id: parseOptionalInt(body.category_id),
        });
        return res.status(201).json(createdDemo);
      }

      const brandId = await resolveBrandId(body);
      const categoryId = await resolveCategoryId(body);

      const inserted = await query<{ id: string | number }>(
        `
        INSERT INTO product (name, description, price, stock, image_url, brand_id, category_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
        `,
        [
          name.trim(),
          typeof description === "string" ? description.trim() : "",
          parsedPrice,
          parsedStock,
          typeof image_url === "string" ? image_url.trim() : "",
          brandId,
          categoryId,
        ]
      );

      const created = await query<ProductRow>(
        `${PRODUCT_SELECT_SQL} WHERE p.id = $1`,
        [inserted.rows[0].id]
      );

      return res.status(201).json(mapProductRow(created.rows[0]));
    } catch (error) {
      console.error("Erro ao criar produto:", error);
      return res.status(500).json({ detail: "Erro ao criar produto." });
    }
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({ detail: "Method not allowed" });
}
