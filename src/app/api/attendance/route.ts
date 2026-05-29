import { NextResponse, type NextRequest } from "next/server";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/dbConnect";
import { getMerchantSessionFromRequest } from "@/lib/auth";
import { Attendance } from "@/models/Attendance";

export const runtime = "nodejs";

type AttendanceEntry = {
  workerId: string;
  present: boolean;
};

type AttendanceListResponse = {
  success: true;
  dateKey: string;
  entries: AttendanceEntry[];
};

type AttendanceErrorResponse = {
  success: false;
  error: string;
};

function isDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export async function GET(request: NextRequest) {
  try {
    const merchant = await getMerchantSessionFromRequest(request);

    if (!merchant) {
      return NextResponse.json<AttendanceErrorResponse>(
        { success: false, error: "Please sign in to view attendance." },
        { status: 401 }
      );
    }

    const dateKey = request.nextUrl.searchParams.get("dateKey") ?? new Date().toISOString().slice(0, 10);

    if (!isDateKey(dateKey)) {
      return NextResponse.json<AttendanceErrorResponse>(
        { success: false, error: "dateKey must use YYYY-MM-DD format." },
        { status: 400 }
      );
    }

    await dbConnect();

    const entries = await Attendance.find({
      merchantId: new Types.ObjectId(merchant.merchantId),
      dateKey,
    })
      .select({ workerId: 1, present: 1, _id: 0 })
      .lean();

    return NextResponse.json<AttendanceListResponse>(
      {
        success: true,
        dateKey,
        entries: entries.map((entry) => ({
          workerId: entry.workerId.toString(),
          present: entry.present,
        })),
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json<AttendanceErrorResponse>(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unable to load attendance.",
      },
      { status: 400 }
    );
  }
}