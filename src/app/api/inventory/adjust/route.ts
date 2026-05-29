import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { InventoryAudit } from "@/models/InventoryAudit";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { itemName, delta } = body as { itemName: string; delta: number };

    if (!itemName || !Number.isFinite(delta)) {
      return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
    }

    await dbConnect();

    const today = new Date();
    const dateOnly = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

    const audit = await InventoryAudit.findOne({ date: { $gte: dateOnly } }) || new InventoryAudit({ date: dateOnly, items: [] });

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
