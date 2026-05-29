import { cookies } from "next/headers";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/dbConnect";
import {
  MERCHANT_SESSION_COOKIE_NAME,
  verifyMerchantSessionToken,
} from "@/lib/auth";
import { Attendance } from "@/models/Attendance";
import { InventoryAudit } from "@/models/InventoryAudit";
import { Transaction } from "@/models/Transaction";
import { Worker } from "@/models/Worker";
import DashboardOverviewClient from "./dashboard-overview-client";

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

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

async function loadDashboardData(merchantId: string): Promise<{
  currentDateKey: string;
  workers: Array<{ id: string; name: string; dailyWageRate: number; totalDue: number }>;
  attendance: Array<{ id: string; name: string; present: boolean }>;
  stockItems: Array<{ name: string; count: number }>;
}> {
  await dbConnect();

  const merchantObjectId = new Types.ObjectId(merchantId);
  const currentDateKey = getUtcDateKey();
  const { monthStartKey, nextMonthStartKey } = getUtcMonthRange();

  const [workers, monthlyAttendance, payoutTotals, todayAttendance, inventoryAudit] = await Promise.all([
    Worker.find({ merchantId: merchantObjectId, active: true }).sort({ name: 1 }).lean(),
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
    Transaction.aggregate<{ _id: Types.ObjectId; totalPaid: number }>([
      {
        $match: {
          merchantId: merchantObjectId,
        },
      },
      {
        $group: {
          _id: "$workerId",
          totalPaid: { $sum: "$amount" },
        },
      },
    ]),
    Attendance.find({ merchantId: merchantObjectId, dateKey: currentDateKey }).lean(),
    InventoryAudit.findOne({ date: { $gte: new Date(`${currentDateKey}T00:00:00.000Z`), $lt: new Date(`${currentDateKey}T23:59:59.999Z`) } }).lean(),
  ]);

  const attendanceMap = new Map(todayAttendance.map((entry) => [entry.workerId.toString(), entry.present]));
  const monthlyPresentMap = new Map(monthlyAttendance.map((entry) => [entry._id.toString(), entry.presentDays]));
  const payoutTotalsMap = new Map(payoutTotals.map((entry) => [entry._id.toString(), entry.totalPaid]));

  const workerCards = workers.map((worker) => {
    const presentDays = monthlyPresentMap.get(worker._id.toString()) ?? 0;
    const totalPaid = payoutTotalsMap.get(worker._id.toString()) ?? 0;
    const calculatedDue = safeNumber(worker.openingBalance) + presentDays * safeNumber(worker.dailyWageRate) - totalPaid;
    return {
      id: worker._id.toString(),
      name: worker.name,
      dailyWageRate: safeNumber(worker.dailyWageRate),
      totalDue: safeNumber(worker.totalDue, calculatedDue),
    };
  });

  const attendanceCards = workers.map((worker) => ({
    id: worker._id.toString(),
    name: worker.name,
    present: attendanceMap.get(worker._id.toString()) ?? true,
  }));

  const stockItems = inventoryAudit?.items.map((item) => ({
    name: item.itemName,
    count: safeNumber(item.unopenedCount),
  })) ?? [];

  return {
    currentDateKey,
    workers: workerCards,
    attendance: attendanceCards,
    stockItems,
  };
}

function getPublicDashboardData(): Awaited<ReturnType<typeof loadDashboardData>> {
  return {
    currentDateKey: getUtcDateKey(),
    workers: [],
    attendance: [],
    stockItems: [],
  };
}

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(MERCHANT_SESSION_COOKIE_NAME)?.value ?? null;

  if (!sessionToken) {
    return <DashboardOverviewClient shopName="BusinessFlow" data={getPublicDashboardData()} authenticated={false} />;
  }

  const session = await verifyMerchantSessionToken(sessionToken);

  if (!session) {
    return <DashboardOverviewClient shopName="BusinessFlow" data={getPublicDashboardData()} authenticated={false} />;
  }

  const data = await loadDashboardData(session.merchantId);

  return <DashboardOverviewClient shopName={session.shopName} data={data} authenticated={true} />;
}
