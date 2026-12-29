import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";
import { demoStore, isDemoMode } from "@/lib/demoStore";
import type { Brand } from "@/types";

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "GET") {
    if (isDemoMode()) {
      return res.status(200).json(demoStore.getBrands());
    }
    try {
      const result = await query<{
        id: string | number;
        name: string;
        slug: string;
        product_count: string;
      }>(`
        SELECT b.id, b.name, b.slug, COUNT(p.id)::text AS product_count
        FROM brands b
        LEFT JOIN product p ON p.brand_id = b.id
        GROUP BY b.id, b.name, b.slug
        ORDER BY b.name ASC
      `);

      const brands: Brand[] = result.rows.map((row) => ({
        id: Number(row.id),
        name: row.name,
        slug: row.slug,
        product_count: Number(row.product_count),
      }));

      return res.status(200).json(brands);
    } catch (error) {
      console.error("Erro ao listar marcas:", error);
      return res.status(500).json({ detail: "Erro ao listar marcas." });
    }
  }

  if (req.method === "POST") {
    try {
      const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
      if (!name) {
        return res.status(400).json({ detail: "Nome da marca é obrigatório." });
      }
      const slug = slugify(name);

      const result = await query<{ id: string | number; name: string; slug: string }>(
        `
        INSERT INTO brands (name, slug)
        VALUES ($1, $2)
        ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
        RETURNING id, name, slug
        `,
        [name, slug]
      );

      const row = result.rows[0];
      return res.status(201).json({
        id: Number(row.id),
        name: row.name,
        slug: row.slug,
      });
    } catch (error) {
      console.error("Erro ao criar marca:", error);
      return res.status(500).json({ detail: "Erro ao criar marca." });
    }
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({ detail: "Method not allowed" });
}
