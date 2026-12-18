import React from "react";
import { prisma } from "@/lib/prisma";
import { EquipeClient, StaffMemberDTO } from "@/components/EquipeClient";

export const dynamic = "force-dynamic";

export default async function EquipePage() {
  const staff = await prisma.staffUser.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  const formatted: StaffMemberDTO[] = staff.map((s) => ({
    id: s.id,
    name: s.name,
    email: s.email,
    role: s.role,
    isActive: s.isActive,
    createdAt: s.createdAt.toISOString(),
  }));

  return <EquipeClient initialStaff={formatted} />;
}
