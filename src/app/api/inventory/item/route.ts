import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { InventoryAudit } from "@/models/InventoryAudit";

function getTodayRange() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}

export async function PUT(req: Request) {
  try {
    const { originalName, itemName, unopenedCount } = (await req.json()) as {
      originalName: string;
      itemName: string;
      unopenedCount: number;
    };

    if (!originalName || !itemName || !Number.isFinite(unopenedCount) || unopenedCount < 0) {
      return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
    }

    await dbConnect();
    const { start, end } = getTodayRange();
    const audit = await InventoryAudit.findOne({ date: { $gte: start, $lt: end } });

    if (!audit) {
      return NextResponse.json({ success: false, error: "Inventory not found." }, { status: 404 });
    }

    const item = audit.items.find((entry) => entry.itemName.toLowerCase() === originalName.toLowerCase());
    if (!item) {
      return NextResponse.json({ success: false, error: "Item not found." }, { status: 404 });
    }

    item.itemName = itemName.trim();
    item.unopenedCount = unopenedCount;
    await audit.save();

    return NextResponse.json({ success: true, items: audit.items });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Unable to update stock item." }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { itemName } = (await req.json()) as { itemName: string };
    if (!itemName) {
      return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
    }

    await dbConnect();
    const { start, end } = getTodayRange();
    const audit = await InventoryAudit.findOne({ date: { $gte: start, $lt: end } });

    if (!audit) {
      return NextResponse.json({ success: false, error: "Inventory not found." }, { status: 404 });
    }

    audit.items = audit.items.filter((entry) => entry.itemName.toLowerCase() !== itemName.toLowerCase());
    await audit.save();

    return NextResponse.json({ success: true, items: audit.items });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Unable to delete stock item." }, { status: 400 });
  }
}
