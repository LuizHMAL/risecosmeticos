import type { NextApiRequest, NextApiResponse } from "next";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "./auth";
import { ensureDbReady } from "./db";
import { isDemoMode } from "./demoStore";

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string;
  role: string;
}

export function isAdminProtectionEnforced(): boolean {
  if (isDemoMode()) return false;
  if (process.env.AUTH_ENFORCE_ADMIN === "true") return true;
  return Boolean(
    process.env.ADMIN_EMAILS?.trim() && process.env.GOOGLE_CLIENT_ID?.trim()
  );
}

export async function getRequestSession(req: NextApiRequest) {
  if (isDemoMode()) return null;
  try {
    await ensureDbReady();
    return await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
  } catch {
    return null;
  }
}

export async function requireAdmin(
  req: NextApiRequest,
  res: NextApiResponse
): Promise<AuthenticatedAdmin | null> {
  if (!isAdminProtectionEnforced()) {
    return {
      id: "local-admin",
      email: "admin@risesousabeauty.local",
      name: "Equipe Rise Sousa Beauty",
      role: "admin",
    };
  }

  const session = await getRequestSession(req);
  if (!session?.user) {
    res.status(401).json({ detail: "Autenticação obrigatória." });
    return null;
  }

  const role = (session.user as { role?: string }).role ?? "customer";
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const isAdmin =
    role === "admin" ||
    adminEmails.includes((session.user.email ?? "").toLowerCase());

  if (!isAdmin) {
    res.status(403).json({ detail: "Acesso restrito à equipe administrativa." });
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role: "admin",
  };
}
