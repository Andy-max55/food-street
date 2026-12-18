import React from "react";
import { prisma } from "@/lib/prisma";
import { LoginClient } from "@/components/LoginClient";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  let staffList: { id: string; name: string; email: string; role: string }[] = [];
  try {
    staffList = await prisma.staffUser.findMany({
      where: { isActive: true },
      select: { id: true, name: true, email: true, role: true },
      orderBy: { role: "asc" },
    });
  } catch {
    staffList = [
      {
        id: "demo-caisse",
        name: "Caissier #1 (Bras de Fer)",
        email: "caisse1@foodstreet-evry.fr",
        role: "CASHIER",
      },
      {
        id: "demo-gerant",
        name: "Gérant Food Street Évry",
        email: "gerant@foodstreet-evry.fr",
        role: "MANAGER",
      },
    ];
  }

  return <LoginClient staffList={staffList} />;
}
