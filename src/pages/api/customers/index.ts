import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";
import type { User } from "@/types";

interface UserRow {
  id: string | number;
  name: string;
  email: string;
  user_type: "customer" | "admin";
}

function mapUser(row: UserRow): User {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    user_type: row.user_type,
  };
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "GET") {
    try {
      const result = await query<UserRow>(
        `
        SELECT id, name, email, user_type
        FROM users
        WHERE user_type = 'customer' AND deleted_at IS NULL
        ORDER BY id DESC
        `
      );
      return res.status(200).json(result.rows.map(mapUser));
    } catch (error) {
      console.error("Erro ao listar clientes:", error);
      return res.status(500).json({ detail: "Erro ao listar clientes" });
    }
  }

  if (req.method === "POST") {
    try {
      const { name, email } = req.body ?? {};
      if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim()) {
        return res.status(400).json({ detail: "Nome e e-mail são obrigatórios" });
      }

      const result = await query<UserRow>(
        `
        INSERT INTO users (name, email, user_type)
        VALUES ($1, $2, 'customer')
        RETURNING id, name, email, user_type
        `,
        [name.trim(), email.trim()]
      );

      return res.status(201).json(mapUser(result.rows[0]));
    } catch (error) {
      console.error("Erro ao criar cliente:", error);
      return res.status(500).json({ detail: "Erro ao criar cliente" });
    }
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({ detail: "Method not allowed" });
}
