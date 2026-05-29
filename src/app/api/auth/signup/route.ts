import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import {
  createMerchantSessionToken,
  setMerchantSessionCookie,
} from "@/lib/auth";
import { Merchant } from "@/models/Merchant";

export const runtime = "nodejs";

type SignupRequestBody = {
  shopName: string;
  email: string;
  password: string;
};

type AuthMerchant = {
  id: string;
  shopName: string;
  email: string;
};

type SignupSuccessResponse = {
  success: true;
  message: string;
  merchant: AuthMerchant;
};

type SignupErrorResponse = {
  success: false;
  error: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function parseSignupBody(body: unknown): SignupRequestBody {
  if (!isRecord(body)) {
    throw new Error("Request body must be a JSON object.");
  }

  const { shopName, email, password } = body;

  if (typeof shopName !== "string" || shopName.trim().length < 2) {
    throw new Error("shopName must be at least 2 characters long.");
  }

  if (typeof email !== "string" || !isValidEmail(email.trim().toLowerCase())) {
    throw new Error("Provide a valid email address.");
  }

  if (typeof password !== "string" || password.length < 8) {
    throw new Error("Password must be at least 8 characters long.");
  }

  return {
    shopName: shopName.trim(),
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
    const body = parseSignupBody((await request.json()) as unknown);

    await dbConnect();

    const existingMerchant = await Merchant.findOne({ email: body.email });
    if (existingMerchant) {
      return NextResponse.json<SignupErrorResponse>(
        { success: false, error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(body.password, 12);

    const merchant = await Merchant.create({
      shopName: body.shopName,
      email: body.email,
      password: hashedPassword,
    });

    const token = await createMerchantSessionToken({
      merchantId: merchant._id.toString(),
      shopName: merchant.shopName,
      email: merchant.email,
    });

    const response = NextResponse.json<SignupSuccessResponse>(
      {
        success: true,
        message: "Merchant account created successfully.",
        merchant: toAuthMerchant(merchant),
      },
      { status: 201 }
    );

    setMerchantSessionCookie(response, token);
    return response;
  } catch (error) {
    return NextResponse.json<SignupErrorResponse>(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Unable to create account.",
      },
      { status: 400 }
    );
  }
}