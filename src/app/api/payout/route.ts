import { NextResponse, type NextRequest } from "next/server";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/dbConnect";
import { buildRateLimitKey, takeRateLimitSlot } from "@/lib/rateLimit";
import { getMerchantSessionFromRequest } from "@/lib/auth";
import { Transaction, type TransactionType } from "@/models/Transaction";
import { Worker } from "@/models/Worker";

export const runtime = "nodejs";

const transactionTypes = ["Wage", "Advance"] as const satisfies readonly TransactionType[];
const signatureDataUrlPattern = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;

function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

type PayoutRequestBody = {
  workerId: string;
  type: TransactionType;
  amount: number;
  signatureImg: string;
};

type PayoutSuccessResponse = {
  success: true;
  message: string;
  transaction: {
    id: string;
    merchantId: string;
    workerId: string;
    type: TransactionType;
    amount: number;
    date: string;
  };
};

type PayoutErrorResponse = {
  success: false;
  error: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsePayoutBody(body: unknown): PayoutRequestBody {
  if (!isRecord(body)) {
    throw new Error("Request body must be a JSON object.");
  }

  const { workerId, type, amount, signatureImg } = body;

  if (typeof workerId !== "string" || !Types.ObjectId.isValid(workerId)) {
    throw new Error("A valid workerId is required.");
  }

  if (typeof type !== "string" || !transactionTypes.includes(type as TransactionType)) {
    throw new Error("type must be either Wage or Advance.");
  }

  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("amount must be a positive number.");
  }

  if (typeof signatureImg !== "string" || !signatureDataUrlPattern.test(signatureImg)) {
    throw new Error("signatureImg must be a valid Base64 data URL string.");
  }

  return {
    workerId,
    type: type as TransactionType,
    amount,
    signatureImg,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = parsePayoutBody((await request.json()) as unknown);
    const merchant = await getMerchantSessionFromRequest(request);

    if (!merchant) {
      return NextResponse.json<PayoutErrorResponse>(
        { success: false, error: "Please sign in to submit payouts." },
        { status: 401 }
      );
    }

    const merchantObjectId = new Types.ObjectId(merchant.merchantId);

    const worker = await Worker.findOne({
      _id: new Types.ObjectId(body.workerId),
      merchantId: merchantObjectId,
      active: true,
    });

    if (!worker) {
      return NextResponse.json<PayoutErrorResponse>(
        {
          success: false,
          error: "That worker does not belong to the current merchant.",
        },
        { status: 404 }
      );
    }

    const rateLimit = takeRateLimitSlot(
      buildRateLimitKey(
        merchant.merchantId,
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        "/api/payout"
      ),
      12,
      60_000
    );

    if (!rateLimit.allowed) {
      const retryAfterSeconds = Math.max(
        Math.ceil((rateLimit.resetAt - Date.now()) / 1000),
        1
      );

      return NextResponse.json<PayoutErrorResponse>(
        {
          success: false,
          error: "Too many payout submissions. Please wait and try again.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfterSeconds),
          },
        }
      );
    }

    await dbConnect();

    const transaction = await Transaction.create({
      merchantId: merchantObjectId,
      workerId: new Types.ObjectId(body.workerId),
      type: body.type,
      amount: body.amount,
      signatureImg: body.signatureImg,
      date: new Date(),
    });

    const currentTotalDue = safeNumber(worker.totalDue, safeNumber(worker.openingBalance));
    await Worker.updateOne(
      { _id: worker._id, merchantId: merchantObjectId },
      { $set: { totalDue: Math.max(0, currentTotalDue - body.amount) } }
    );

    const response: PayoutSuccessResponse = {
      success: true,
      message: "Payout log created successfully.",
      transaction: {
        id: transaction._id.toString(),
        merchantId: transaction.merchantId.toString(),
        workerId: transaction.workerId.toString(),
        type: transaction.type,
        amount: transaction.amount,
        date: transaction.date.toISOString(),
      },
    };

    return NextResponse.json<PayoutSuccessResponse>(response, { status: 201 });
  } catch (error) {
    const response: PayoutErrorResponse = {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unable to create the payout log.",
    };

    return NextResponse.json<PayoutErrorResponse>(response, { status: 400 });
  }
}