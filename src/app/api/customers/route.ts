import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { Customer } from "@/models/Customer";

export async function GET() {
  try {
    await dbConnect();
    const customers = await Customer.find().select("name mobile balance createdAt").sort({ name: 1 }).lean();
    return NextResponse.json({ success: true, customers });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, mobile, initialCredit } = body as { name: string; mobile?: string; initialCredit?: number };

    if (!name) return NextResponse.json({ success: false, error: "Name required" }, { status: 400 });

    await dbConnect();
    const customer = new Customer({ name, mobile, balance: Number(initialCredit) || 0 });
    await customer.save();

    return NextResponse.json({ success: true, customer });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
