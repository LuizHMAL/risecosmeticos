import type { NextApiRequest, NextApiResponse } from "next";
import { toNodeHandler } from "better-auth/node";
import { auth } from "@/lib/auth";
import { ensureDbReady } from "@/lib/db";
import { isDemoMode } from "@/lib/demoStore";
import { checkRateLimit } from "@/lib/rateLimit";

export const config = {
  api: {
    bodyParser: false,
  },
};

const authHandler = toNodeHandler(auth);

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (
    !checkRateLimit(req, res, {
      key: "auth",
      limit: 60,
      windowMs: 60_000,
    })
  ) {
    return;
  }

  if (isDemoMode()) {
    if (req.url?.includes("/ok")) {
      return res.status(200).json({ status: "ok", mode: "demo" });
    }
    if (req.url?.includes("/get-session")) {
      return res.status(200).json(null);
    }
    return res.status(503).json({
      detail:
        "Configure DATABASE_URL (Supabase) e GOOGLE_CLIENT_ID na Vercel para ativar o login.",
    });
  }

  await ensureDbReady();
  return authHandler(req, res);
}
