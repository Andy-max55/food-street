import { NextRequest, NextResponse } from "next/server";
import { getStaffSessionFromRequest, isManagerRole } from "@/lib/auth";

const MANAGER_ONLY_PAGES = [
  "/dashboard",
  "/rapports",
  "/catalogue",
  "/stocks",
  "/livraisons",
  "/marketing",
  "/equipe",
  "/maintenance",
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname === "/login" ||
    pathname === "/api/auth/login" ||
    pathname === "/api/auth/logout"
  ) {
    const session = await getStaffSessionFromRequest(req);
    if (session && pathname === "/login") {
      return NextResponse.redirect(
        new URL(isManagerRole(session.role) ? "/dashboard" : "/pos", req.url)
      );
    }
    return NextResponse.next();
  }

  const session = await getStaffSessionFromRequest(req);

  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Contrôle RBAC strict : un CASHIER ne peut ni voir les pages Manager ni appeler /api/manager/* ou /api/maintenance/*
  const isManagerApi =
    pathname.startsWith("/api/manager") || pathname.startsWith("/api/maintenance");
  const isManagerPage = MANAGER_ONLY_PAGES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if ((isManagerApi || isManagerPage) && !isManagerRole(session.role)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Accès interdit (403 Forbidden). Rôle MANAGER ou SUPER_ADMIN requis." },
        { status: 403 }
      );
    }
    return NextResponse.redirect(new URL("/pos", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/pos/:path*",
    "/commandes/:path*",
    "/dashboard/:path*",
    "/rapports/:path*",
    "/catalogue/:path*",
    "/stocks/:path*",
    "/livraisons/:path*",
    "/marketing/:path*",
    "/equipe/:path*",
    "/maintenance/:path*",
    "/api/:path*",
  ],
};
