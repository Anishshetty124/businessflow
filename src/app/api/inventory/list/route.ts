import { NextResponse, type NextRequest } from "next/server";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/dbConnect";
import { getMerchantSessionFromRequest } from "@/lib/auth";
import { InventoryAudit } from "@/models/InventoryAudit";

export async function GET(req: NextRequest) {
  try {
    await dbConnect();

    const merchant = await getMerchantSessionFromRequest(req);
    if (!merchant) {
      return NextResponse.json({ success: false, error: "Please sign in to view stock." }, { status: 401 });
    }

    const today = new Date();
    const dateOnly = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    const merchantId = new Types.ObjectId(merchant.merchantId);

    const audit = await InventoryAudit.findOne({ merchantId, date: { $gte: dateOnly } }).select("items date").lean();

    if (!audit) {
      // default sample items for immediate UI
      return NextResponse.json({ success: true, items: [
        { itemName: 'Cement', unopenedCount: 120 },
        { itemName: 'Steel', unopenedCount: 40 },
        { itemName: 'Sand (bags)', unopenedCount: 200 },
      ] });
    }

    return NextResponse.json({ success: true, items: audit.items });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
