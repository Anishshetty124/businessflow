import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import {
  createMerchantSessionToken,
  setMerchantSessionCookie,
} from "@/lib/auth";
import { Merchant } from "@/models/Merchant";

export const runtime = "nodejs";

type LoginRequestBody = {
  email: string;
  password: string;
};

type AuthMerchant = {
  id: string;
  shopName: string;
  email: string;
};

type LoginSuccessResponse = {
  success: true;
  message: string;
  merchant: AuthMerchant;
};

type LoginErrorResponse = {
  success: false;
  error: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function parseLoginBody(body: unknown): LoginRequestBody {
  if (!isRecord(body)) {
    throw new Error("Request body must be a JSON object.");
  }

  const { email, password } = body;

  if (typeof email !== "string" || !isValidEmail(email.trim().toLowerCase())) {
    throw new Error("Provide a valid email address.");
  }

  if (typeof password !== "string" || password.length < 8) {
    throw new Error("Password must be at least 8 characters long.");
  }

  return {
    email: email.trim().toLowerCase(),
    password,
  };
}

function toAuthMerchant(merchant: { _id: { toString(): string }; shopName: string; email: string }): AuthMerchant {
  return {
    id: merchant._id.toString(),
    shopName: merchant.shopName,
    email: merchant.email,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = parseLoginBody((await request.json()) as unknown);

    await dbConnect();

    const merchant = await Merchant.findOne({ email: body.email }).select(
      "+password"
    );

    if (!merchant) {
      return NextResponse.json<LoginErrorResponse>(
        { success: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const passwordMatches = await bcrypt.compare(body.password, merchant.password);

    if (!passwordMatches) {
      return NextResponse.json<LoginErrorResponse>(
        { success: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = await createMerchantSessionToken({
      merchantId: merchant._id.toString(),
      shopName: merchant.shopName,
      email: merchant.email,
    });

    const response = NextResponse.json<LoginSuccessResponse>(
      {
        success: true,
        message: "Signed in successfully.",
        merchant: toAuthMerchant(merchant),
      },
      { status: 200 }
    );

    setMerchantSessionCookie(response, token);
    return response;
  } catch (error) {
    return NextResponse.json<LoginErrorResponse>(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Unable to sign in right now.",
      },
      { status: 400 }
    );
  }
}