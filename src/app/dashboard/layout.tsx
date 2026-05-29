import React from "react";
import { cookies } from "next/headers";
import { MERCHANT_SESSION_COOKIE_NAME, verifyMerchantSessionToken } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";
import { Merchant } from "@/models/Merchant";
import DashboardShellClient from "./dashboard-shell-client";

export const revalidate = 0;

async function getShopName() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(MERCHANT_SESSION_COOKIE_NAME)?.value ?? null;
    if (!token) return "BusinessFlow";

    const session = await verifyMerchantSessionToken(token);
    if (!session) return "BusinessFlow";

    await dbConnect();
    const merchant = await Merchant.findById(session.merchantId).lean();
    return merchant?.shopName ?? "BusinessFlow";
  } catch (e) {
    return "BusinessFlow";
  }
}

async function isAuthenticated() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(MERCHANT_SESSION_COOKIE_NAME)?.value ?? null;

    if (!token) {
      return false;
    }

    return Boolean(await verifyMerchantSessionToken(token));
  } catch {
    return false;
  }
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const shopName = await getShopName();
  const authenticated = await isAuthenticated();

  return (
    <DashboardShellClient shopName={shopName} authenticated={authenticated}>
      {children}
    </DashboardShellClient>
  );
}
