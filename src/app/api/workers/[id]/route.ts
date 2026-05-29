import { NextResponse, type NextRequest } from "next/server";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/dbConnect";
import { getMerchantSessionFromRequest } from "@/lib/auth";
import { Worker } from "@/models/Worker";

type Params = {
  params: Promise<{ id: string }>;
};

function isValidNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const merchant = await getMerchantSessionFromRequest(request);
    if (!merchant) {
      return NextResponse.json({ success: false, error: "Please sign in to update workers." }, { status: 401 });
    }

    const { id } = await params;
    const body = (await request.json()) as {
      name?: string;
      dailyWageRate?: number;
      openingBalance?: number;
      totalDue?: number;
      active?: boolean;
    };

    const update: Record<string, unknown> = {};
    if (typeof body.name === "string" && body.name.trim()) update.name = body.name.trim();
    if (isValidNumber(body.dailyWageRate)) update.dailyWageRate = body.dailyWageRate;
    if (isValidNumber(body.openingBalance)) update.openingBalance = body.openingBalance;
    if (typeof body.active === "boolean") update.active = body.active;
    if (isValidNumber(body.totalDue)) update.totalDue = body.totalDue;

    await dbConnect();

    const existingWorker = await Worker.findOne({
      _id: new Types.ObjectId(id),
      merchantId: new Types.ObjectId(merchant.merchantId),
    }).lean();

    if (!existingWorker) {
      return NextResponse.json({ success: false, error: "Worker not found." }, { status: 404 });
    }

    const updateSet: Record<string, unknown> = { ...update };

    if (typeof body.openingBalance === "number" && Number.isFinite(body.openingBalance) && body.openingBalance >= 0) {
      const openingBalanceDelta = body.openingBalance - safeNumber(existingWorker.openingBalance);
      const currentTotalDue = safeNumber(existingWorker.totalDue, safeNumber(existingWorker.openingBalance));
      updateSet.totalDue = Math.max(0, currentTotalDue + openingBalanceDelta);
    }

    const worker = await Worker.findOneAndUpdate(
      { _id: new Types.ObjectId(id), merchantId: new Types.ObjectId(merchant.merchantId) },
      { $set: updateSet },
      { new: true }
    ).lean();

    if (!worker) {
      return NextResponse.json({ success: false, error: "Worker not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, worker });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Unable to update worker." }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const merchant = await getMerchantSessionFromRequest(request);
    if (!merchant) {
      return NextResponse.json({ success: false, error: "Please sign in to delete workers." }, { status: 401 });
    }

    const { id } = await params;
    await dbConnect();

    const worker = await Worker.findOneAndDelete({
      _id: new Types.ObjectId(id),
      merchantId: new Types.ObjectId(merchant.merchantId),
    }).lean();

    if (!worker) {
      return NextResponse.json({ success: false, error: "Worker not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Unable to delete worker." }, { status: 400 });
  }
}
