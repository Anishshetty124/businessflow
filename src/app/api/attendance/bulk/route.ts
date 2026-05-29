import { NextResponse, type NextRequest } from "next/server";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/dbConnect";
import { getMerchantSessionFromRequest } from "@/lib/auth";
import { Attendance } from "@/models/Attendance";
import { Worker } from "@/models/Worker";

export const runtime = "nodejs";

type AttendanceEntry = {
  workerId: string;
  present: boolean;
};

type BulkAttendanceRequestBody = {
  dateKey: string;
  entries: AttendanceEntry[];
};

type BulkAttendanceResponse = {
  success: true;
  message: string;
  savedCount: number;
};

type BulkAttendanceErrorResponse = {
  success: false;
  error: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function parseBulkAttendanceBody(body: unknown): BulkAttendanceRequestBody {
  if (!isRecord(body)) {
    throw new Error("Request body must be a JSON object.");
  }

  const { dateKey, entries } = body;

  if (typeof dateKey !== "string" || !isDateKey(dateKey)) {
    throw new Error("dateKey must use YYYY-MM-DD format.");
  }

  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error("entries must contain at least one worker attendance item.");
  }

  const parsedEntries = entries.map((entry) => {
    if (!isRecord(entry)) {
      throw new Error("Each attendance entry must be a JSON object.");
    }

    const { workerId, present } = entry;

    if (typeof workerId !== "string" || !Types.ObjectId.isValid(workerId)) {
      throw new Error("Each attendance entry requires a valid workerId.");
    }

    if (typeof present !== "boolean") {
      throw new Error("Each attendance entry requires a boolean present flag.");
    }

    return { workerId, present };
  });

  return {
    dateKey,
    entries: parsedEntries,
  };
}

export async function POST(request: NextRequest) {
  try {
    const merchant = await getMerchantSessionFromRequest(request);

    if (!merchant) {
      return NextResponse.json<BulkAttendanceErrorResponse>(
        { success: false, error: "Please sign in to save attendance." },
        { status: 401 }
      );
    }

    const body = parseBulkAttendanceBody((await request.json()) as unknown);

    await dbConnect();

    const merchantObjectId = new Types.ObjectId(merchant.merchantId);
    const workerIds = body.entries.map((entry) => new Types.ObjectId(entry.workerId));

    const existingAttendance = await Attendance.find({
      merchantId: merchantObjectId,
      workerId: { $in: workerIds },
      dateKey: body.dateKey,
    }).lean();

    const previousAttendanceMap = new Map(
      existingAttendance.map((entry) => [entry.workerId.toString(), entry.present])
    );

    const allowedWorkers = await Worker.find({
      merchantId: merchantObjectId,
      _id: { $in: workerIds },
      active: true,
    }).select({ _id: 1, dailyWageRate: 1, openingBalance: 1, totalDue: 1 });

    if (allowedWorkers.length !== body.entries.length) {
      return NextResponse.json<BulkAttendanceErrorResponse>(
        {
          success: false,
          error: "One or more workers do not belong to the current merchant.",
        },
        { status: 403 }
      );
    }

    const result = await Attendance.bulkWrite(
      body.entries.map((entry) => ({
        updateOne: {
          filter: {
            merchantId: merchantObjectId,
            workerId: new Types.ObjectId(entry.workerId),
            dateKey: body.dateKey,
          },
          update: {
            $set: {
              merchantId: merchantObjectId,
              workerId: new Types.ObjectId(entry.workerId),
              dateKey: body.dateKey,
              present: entry.present,
            },
          },
          upsert: true,
        },
      }))
    );

    await Promise.all(
      body.entries.map(async (entry) => {
        const previousPresent = previousAttendanceMap.get(entry.workerId);
        if (previousPresent === entry.present) {
          return;
        }

        const worker = await Worker.findOne({
          _id: new Types.ObjectId(entry.workerId),
          merchantId: merchantObjectId,
          active: true,
        }).select({ dailyWageRate: 1, openingBalance: 1, totalDue: 1 });

        if (!worker) {
          return;
        }

        const currentTotalDue = safeNumber(worker.totalDue, safeNumber(worker.openingBalance));
        const nextTotalDue = Math.max(
          0,
          currentTotalDue + (entry.present ? safeNumber(worker.dailyWageRate) : -safeNumber(worker.dailyWageRate))
        );

        await Worker.updateOne(
          { _id: worker._id, merchantId: merchantObjectId },
          { $set: { totalDue: nextTotalDue } }
        );
      })
    );

    return NextResponse.json<BulkAttendanceResponse>(
      {
        success: true,
        message: "Attendance saved successfully.",
        savedCount: result.modifiedCount + result.upsertedCount,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json<BulkAttendanceErrorResponse>(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Unable to save attendance.",
      },
      { status: 400 }
    );
  }
}