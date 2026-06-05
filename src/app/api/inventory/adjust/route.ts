import { NextResponse, type NextRequest } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { getMerchantSessionFromRequest } from "@/lib/auth";
import { InventoryAudit } from "@/models/InventoryAudit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { itemName, delta } = body as { itemName: string; delta: number };

    if (!itemName || !Number.isFinite(delta)) {
      return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
    }

    await dbConnect();

    const merchant = await getMerchantSessionFromRequest(req);
    if (!merchant) {
      return NextResponse.json({ success: false, error: "Please sign in to update stock." }, { status: 401 });
    }

    const today = new Date();
    const dateOnly = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    const merchantId = new (await import("mongoose")).Types.ObjectId(merchant.merchantId);

    const audit = await InventoryAudit.findOne({ merchantId, date: { $gte: dateOnly } }) || new InventoryAudit({ merchantId, date: dateOnly, items: [] });

    const existing = audit.items.find((i) => i.itemName.toLowerCase() === itemName.toLowerCase());

    if (existing) {
      existing.unopenedCount = Math.max(0, existing.unopenedCount + delta);
    } else {
      audit.items.push({ itemName, unopenedCount: Math.max(0, delta) });
    }

    await audit.save();

    return NextResponse.json({ success: true, audit });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
