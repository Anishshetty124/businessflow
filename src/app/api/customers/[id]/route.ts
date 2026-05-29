import { NextResponse, type NextRequest } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { Customer } from "@/models/Customer";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = (await request.json()) as {
      name?: string;
      mobile?: string;
      balance?: number;
    };

    const update: Record<string, unknown> = {};
    if (typeof body.name === "string" && body.name.trim()) update.name = body.name.trim();
    if (typeof body.mobile === "string") update.mobile = body.mobile.trim();
    if (typeof body.balance === "number" && Number.isFinite(body.balance) && body.balance >= 0) {
      update.balance = body.balance;
    }

    await dbConnect();
    const customer = await Customer.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();

    if (!customer) {
      return NextResponse.json({ success: false, error: "Customer not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, customer });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Unable to update customer." }, { status: 400 });
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    await dbConnect();
    const customer = await Customer.findByIdAndDelete(id).lean();

    if (!customer) {
      return NextResponse.json({ success: false, error: "Customer not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Unable to delete customer." }, { status: 400 });
  }
}
