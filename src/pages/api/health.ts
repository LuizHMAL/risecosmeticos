import type { NextApiRequest, NextApiResponse } from "next";
import { query } from "@/lib/db";
import { isDemoMode } from "@/lib/demoStore";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).json({ detail: "Method not allowed" });
  }

  if (isDemoMode()) {
    return res.status(200).json({
      message: "API rodando",
      database: "demo",
      timestamp: new Date().toISOString(),
    });
  }

  try {
    const result = await query<{ now: string }>("SELECT NOW()::text AS now");
    return res.status(200).json({
      message: "API rodando",
      database: "connected",
      timestamp: result.rows[0]?.now ?? null,
    });
  } catch (error) {
    console.error("Health check error:", error);
    return res.status(503).json({
      message: "Erro ao conectar ao banco de dados",
      database: "disconnected",
    });
  }
}
