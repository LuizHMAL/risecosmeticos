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
  const adminId = parseId(req.query.id);
  if (!adminId) {
    return res.status(400).json({ detail: "ID de admin inválido" });
  }

  if (req.method === "GET") {
    try {
      const result = await query(
        `
        SELECT id, name, email, user_type
        FROM users
        WHERE id = $1 AND user_type = 'admin' AND deleted_at IS NULL
        `,
        [adminId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ detail: "Admin não encontrado" });
      }

      const row = result.rows[0];
      return res.status(200).json({
        id: Number(row.id),
        name: row.name,
        email: row.email,
        user_type: row.user_type,
      });
    } catch (error) {
      console.error("Erro ao buscar admin:", error);
      return res.status(500).json({ detail: "Erro ao buscar admin" });
    }
  }

  if (req.method === "DELETE") {
    try {
      const result = await query(
        `
        UPDATE users
        SET deleted_at = CURRENT_TIMESTAMP
        WHERE id = $1 AND user_type = 'admin' AND deleted_at IS NULL
        RETURNING id
        `,
        [adminId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ detail: "Admin não encontrado ou não pôde ser removido" });
      }

      return res.status(200).json({ detail: "Admin removido com sucesso" });
    } catch (error) {
      console.error("Erro ao remover admin:", error);
      return res.status(500).json({ detail: "Erro ao remover admin" });
    }
  }

  res.setHeader("Allow", ["GET", "DELETE"]);
  return res.status(405).json({ detail: "Method not allowed" });
}
