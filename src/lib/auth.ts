import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "fs_evry_admin_session";

export interface AdminSessionPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
}

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET || "fs-evry-91000-bras-de-fer-fallback-dev-secret-key-min-32-chars";
  return new TextEncoder().encode(secret);
}

/**
 * Signe un JWT HS256 valable 12h pour la session administrateur.
 */
export async function signAdminJwt(payload: AdminSessionPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getJwtSecretKey());
}

/**
 * Vérifie et décode un JWT HS256. Retourne null si invalide ou expiré.
 */
export async function verifyAdminJwt(token: string): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub || typeof payload.email !== "string") {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : "Admin",
      role: typeof payload.role === "string" ? payload.role : "ADMIN",
    };
  } catch {
    return null;
  }
}

/**
 * Récupère la session Admin côté serveur (Server Components / Route Handlers).
 */
export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminJwt(token);
}

/**
 * Vérifie la session Admin à partir d'un objet NextRequest (Middleware / Route Handlers).
 */
export async function getAdminSessionFromRequest(req: NextRequest): Promise<AdminSessionPayload | null> {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminJwt(token);
}
