import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { MERCHANT_SESSION_COOKIE_NAME, verifyMerchantSessionToken } from "@/lib/auth";
import AccountClient from "./account-client";

export default async function AccountPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(MERCHANT_SESSION_COOKIE_NAME)?.value ?? null;

  if (!token) {
    redirect("/login");
  }

  const session = await verifyMerchantSessionToken(token);
  if (!session) {
    redirect("/login");
  }

  return (
    <AccountClient shopName={session.shopName} email={session.email} />
  );
}
