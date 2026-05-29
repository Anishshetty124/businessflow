import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export interface ICustomer {
  name: string;
  mobile?: string;
  balance: number;
  createdAt: Date;
}

export type CustomerDocument = HydratedDocument<ICustomer>;

const CustomerSchema = new Schema<ICustomer>(
  {
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: false, trim: true },
    balance: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

export const Customer: Model<ICustomer> =
  mongoose.models.Customer ?? mongoose.model<ICustomer>("Customer", CustomerSchema);
