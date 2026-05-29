import mongoose, { Schema, type HydratedDocument, type Model, type Types } from "mongoose";

export type TransactionType = "Wage" | "Advance";

export interface ITransaction {
  merchantId: Types.ObjectId;
  workerId: Types.ObjectId;
  type: TransactionType;
  amount: number;
  signatureImg: string;
  date: Date;
}

export type TransactionDocument = HydratedDocument<ITransaction>;

const TransactionSchema = new Schema<ITransaction>(
  {
    merchantId: {
      type: Schema.Types.ObjectId,
      ref: "Merchant",
      required: true,
      trim: true,
      index: true,
    },
    workerId: {
      type: Schema.Types.ObjectId,
      ref: "Worker",
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["Wage", "Advance"],
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    signatureImg: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

export const Transaction: Model<ITransaction> =
  mongoose.models.Transaction ??
  mongoose.model<ITransaction>("Transaction", TransactionSchema);