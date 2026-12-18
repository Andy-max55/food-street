import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

export const STAFF_COOKIE_NAME = "fs_manager_pos_session";
export const MAINTENANCE_COOKIE_NAME = "fs_maintenance_unlocked";

export type StaffRoleType = "CASHIER" | "MANAGER" | "SUPER_ADMIN";

export interface StaffSessionPayload {
  sub: string;
  email: string;
  name: string;
  role: StaffRoleType;
}

function getJwtSecretKey(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "fs-evry-91000-bras-de-fer-fallback-dev-secret-key-min-32-chars";
  return new TextEncoder().encode(secret);
}

export async function signStaffJwt(payload: StaffSessionPayload): Promise<string> {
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

export async function verifyStaffJwt(token: string): Promise<StaffSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub || typeof payload.email !== "string" || typeof payload.role !== "string") {
      return null;
    }
    const role = payload.role as StaffRoleType;
    if (!["CASHIER", "MANAGER", "SUPER_ADMIN"].includes(role)) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : "Staff",
      role,
    };
  } catch {
    return null;
  }
}

export async function getStaffSession(): Promise<StaffSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyStaffJwt(token);
}

export async function getStaffSessionFromRequest(
  req: NextRequest
): Promise<StaffSessionPayload | null> {
  const token = req.cookies.get(STAFF_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyStaffJwt(token);
}

export async function signMaintenanceJwt(staffId: string): Promise<string> {
  return new SignJWT({ unlocked: true })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(staffId)
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(getJwtSecretKey());
}

export async function verifyMaintenanceUnlockedFromRequest(
  req: NextRequest
): Promise<boolean> {
  const token = req.cookies.get(MAINTENANCE_COOKIE_NAME)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      algorithms: ["HS256"],
    });
    return payload.unlocked === true;
  } catch {
    return false;
  }
}

export async function isMaintenanceUnlockedServer(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(MAINTENANCE_COOKIE_NAME)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      algorithms: ["HS256"],
    });
    return payload.unlocked === true;
  } catch {
    return false;
  }
}

export function isManagerRole(role: StaffRoleType): boolean {
  return role === "MANAGER" || role === "SUPER_ADMIN";
}
