import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { Customer } from "@/models/Customer";

export async function POST(req: Request) {
  try {
    const { customerId, amount } = await req.json();
    if (!customerId || !Number.isFinite(Number(amount))) {
      return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
    }

    await dbConnect();
    const customer = await Customer.findById(customerId);
    if (!customer) return NextResponse.json({ success: false, error: "Customer not found" }, { status: 404 });

    customer.balance = Math.max(0, customer.balance - Number(amount));
    await customer.save();

    return NextResponse.json({ success: true, customer });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
