import { NextRequest, NextResponse } from "next/server";
import {
  getStaffSessionFromRequest,
  isManagerRole,
  verifyMaintenanceUnlockedFromRequest,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session || !isManagerRole(session.role)) {
    return NextResponse.json(
      { error: "Accès interdit (403 Forbidden)." },
      { status: 403 }
    );
  }

  const unlocked = await verifyMaintenanceUnlockedFromRequest(req);
  if (!unlocked) {
    return NextResponse.json(
      { error: "Espace Maintenance verrouillé." },
      { status: 403 }
    );
  }

  try {
    const [
      menuItems,
      orders,
      cashSessions,
      staffUsers,
      leads,
      promoCodes,
      promotionConfigs,
      miniGames,
      importLogs,
    ] = await Promise.all([
      prisma.menuItem.findMany(),
      prisma.order.findMany({ include: { items: true } }),
      prisma.cashRegisterSession.findMany(),
      prisma.staffUser.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      }),
      prisma.customerLead.findMany(),
      prisma.promoCode.findMany(),
      prisma.promotionConfig.findMany(),
      prisma.miniGameConfig.findMany(),
      prisma.importLog.findMany(),
    ]);

    const backupPayload = {
      exportedAt: new Date().toISOString(),
      exportedBy: session.email,
      restaurant: "Food Street Évry — 14 Place du 19 Mars 1962",
      counts: {
        menuItems: menuItems.length,
        orders: orders.length,
        cashSessions: cashSessions.length,
        staffUsers: staffUsers.length,
        leads: leads.length,
        promoCodes: promoCodes.length,
      },
      data: {
        menuItems,
        orders,
        cashSessions,
        staffUsers,
        leads,
        promoCodes,
        promotionConfigs,
        miniGames,
        importLogs,
      },
    };

    return new NextResponse(JSON.stringify(backupPayload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="foodstreet-evry-backup-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
      },
    });
  } catch (err) {
    console.error("Erreur backup JSON :", err);
    return NextResponse.json({ error: "Impossible de générer le backup." }, { status: 500 });
  }
}
