import React from "react";
import { isMaintenanceUnlockedServer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MaintenanceClient } from "@/components/MaintenanceClient";

export const dynamic = "force-dynamic";

export default async function MaintenancePage() {
  const unlocked = await isMaintenanceUnlockedServer();

  const [
    menuItemsCount,
    ordersCount,
    staffCount,
    leadsCount,
    cashSessionsCount,
    importLogs,
  ] = await Promise.all([
    prisma.menuItem.count(),
    prisma.order.count(),
    prisma.staffUser.count(),
    prisma.customerLead.count(),
    prisma.cashRegisterSession.count(),
    prisma.importLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  return (
    <MaintenanceClient
      initiallyUnlocked={unlocked}
      dbHealth={{
        connected: true,
        menuItemsCount,
        ordersCount,
        staffCount,
        leadsCount,
        cashSessionsCount,
      }}
      importLogs={importLogs.map((l) => ({
        id: l.id,
        importedBy: l.importedBy,
        fileName: l.fileName,
        itemsCreated: l.itemsCreated,
        itemsUpdated: l.itemsUpdated,
        createdAt: l.createdAt.toISOString(),
      }))}
    />
  );
}
