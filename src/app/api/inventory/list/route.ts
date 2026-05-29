import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { InventoryAudit } from "@/models/InventoryAudit";

export async function GET() {
  try {
    await dbConnect();

    const today = new Date();
    const dateOnly = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

    const audit = await InventoryAudit.findOne({ date: { $gte: dateOnly } }).lean();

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
