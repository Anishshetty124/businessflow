import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import {
  createMerchantSessionToken,
  getMerchantSessionFromRequest,
  setMerchantSessionCookie,
} from "@/lib/auth";
import { Merchant } from "@/models/Merchant";

export const runtime = "nodejs";

type ProfileUpdateBody = {
  shopName: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseBody(body: unknown): ProfileUpdateBody {
  if (!isRecord(body)) {
    throw new Error("Request body must be a JSON object.");
  }

  const { shopName } = body;

  if (typeof shopName !== "string" || shopName.trim().length < 2) {
    throw new Error("Shop name must be at least 2 characters long.");
  }

  return { shopName: shopName.trim() };
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getMerchantSessionFromRequest(request);

    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = parseBody((await request.json()) as unknown);

    await dbConnect();

    const merchant = await Merchant.findByIdAndUpdate(
      session.merchantId,
      { $set: { shopName: body.shopName } },
      { new: true, runValidators: true }
    );

    if (!merchant) {
      return NextResponse.json({ success: false, error: "Merchant not found." }, { status: 404 });
    }

    const response = NextResponse.json({
      success: true,
      message: "Shop name updated successfully.",
      merchant: {
        id: merchant._id.toString(),
        shopName: merchant.shopName,
        email: merchant.email,
      },
    });

    const token = await createMerchantSessionToken({
      merchantId: merchant._id.toString(),
      shopName: merchant.shopName,
      email: merchant.email,
    });

    setMerchantSessionCookie(response, token);
    return response;
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unable to update shop name.",
      },
      { status: 400 }
    );
  }
}