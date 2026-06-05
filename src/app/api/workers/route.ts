import { NextResponse, type NextRequest } from "next/server";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/dbConnect";
import { getMerchantSessionFromRequest } from "@/lib/auth";
import { Attendance } from "@/models/Attendance";
import { Worker } from "@/models/Worker";

export const runtime = "nodejs";

type WorkerListItem = {
  id: string;
  name: string;
  dailyWageRate: number;
  openingBalance: number;
  totalDue: number;
  presentDays: number;
  active: boolean;
};

type WorkersErrorResponse = {
  success: false;
  error: string;
};

type WorkerCreateRequestBody = {
  name: string;
  dailyWageRate: number;
  openingBalance: number;
};

type WorkerCreateResponse = {
  success: true;
  message: string;
  worker: WorkerListItem;
};

type WorkersListResponse = WorkerListItem[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function toWorkerListItem(worker: {
  _id: { toString(): string };
  name: string;
  dailyWageRate: number;
  openingBalance: number;
  totalDue?: number;
  active: boolean;
  presentDays?: number;
}): WorkerListItem {
  return {
    id: worker._id.toString(),
    name: worker.name,
    dailyWageRate: worker.dailyWageRate,
    openingBalance: safeNumber(worker.openingBalance),
    totalDue: safeNumber(worker.totalDue, safeNumber(worker.openingBalance)),
    presentDays: safeNumber(worker.presentDays),
    active: worker.active,
  };
}

function getUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function getUtcMonthRange(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();

  const monthStart = new Date(Date.UTC(year, month, 1));
  const nextMonthStart = new Date(Date.UTC(year, month + 1, 1));

  return {
    monthStartKey: getUtcDateKey(monthStart),
    nextMonthStartKey: getUtcDateKey(nextMonthStart),
  };
}

function parseWorkerCreateBody(body: unknown): WorkerCreateRequestBody {
  if (!isRecord(body)) {
    throw new Error("Request body must be a JSON object.");
  }

  const { name, dailyWageRate, openingBalance } = body;

  if (typeof name !== "string" || name.trim().length === 0) {
    throw new Error("name must be a non-empty string.");
  }

  if (
    typeof dailyWageRate !== "number" ||
    !Number.isFinite(dailyWageRate) ||
    dailyWageRate < 0
  ) {
    throw new Error("dailyWageRate must be a non-negative number.");
  }

  if (
    typeof openingBalance !== "number" ||
    !Number.isFinite(openingBalance) ||
    openingBalance < 0
  ) {
    throw new Error("openingBalance must be a non-negative number.");
  }

  return {
    name: name.trim(),
    dailyWageRate,
    openingBalance,
  };
}

export async function GET(request: NextRequest) {
  try {
    const merchant = await getMerchantSessionFromRequest(request);
    if (!merchant) {
      return NextResponse.json<WorkersErrorResponse>(
        { success: false, error: "Please sign in to view workers." },
        { status: 401 }
      );
    }

    await dbConnect();

    const merchantObjectId = new Types.ObjectId(merchant.merchantId);
    const { monthStartKey, nextMonthStartKey } = getUtcMonthRange();

    const [workers, monthlyAttendance] = await Promise.all([
      Worker.find({
        merchantId: merchantObjectId,
        active: true,
      }).select("name dailyWageRate openingBalance totalDue active").sort({ name: 1 }).lean(),
      Attendance.aggregate<{ _id: Types.ObjectId; presentDays: number }>([
        {
          $match: {
            merchantId: merchantObjectId,
            dateKey: { $gte: monthStartKey, $lt: nextMonthStartKey },
          },
        },
        {
          $group: {
            _id: "$workerId",
            presentDays: {
              $sum: { $cond: [{ $eq: ["$present", true] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const presentDaysMap = new Map(
      monthlyAttendance.map((entry) => [entry._id.toString(), entry.presentDays])
    );

    return NextResponse.json<WorkersListResponse>(
      workers.map((worker) =>
        toWorkerListItem({
          ...worker,
          presentDays: presentDaysMap.get(worker._id.toString()) ?? 0,
        })
      ),
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json<WorkersErrorResponse>(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Unable to load workers.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = parseWorkerCreateBody((await request.json()) as unknown);
    const merchant = await getMerchantSessionFromRequest(request);

    if (!merchant) {
      return NextResponse.json<WorkersErrorResponse>(
        { success: false, error: "Please sign in to add workers." },
        { status: 401 }
      );
    }

    await dbConnect();

    const worker = await Worker.create({
      merchantId: new Types.ObjectId(merchant.merchantId),
      name: body.name,
      dailyWageRate: body.dailyWageRate,
      openingBalance: body.openingBalance,
      totalDue: body.openingBalance,
      active: true,
    });

    return NextResponse.json<WorkerCreateResponse>(
      {
        success: true,
        message: "Worker created successfully.",
        worker: toWorkerListItem(worker.toObject()),
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json<WorkersErrorResponse>(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Unable to create worker.",
      },
      { status: 400 }
    );
  }
}