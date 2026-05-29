import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export interface IMerchant {
  shopName: string;
  email: string;
  password: string;
  createdAt: Date;
}

export type MerchantDocument = HydratedDocument<IMerchant>;

const MerchantSchema = new Schema<IMerchant>(
  {
    shopName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
      trim: true,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
    versionKey: false,
  }
);

export const Merchant: Model<IMerchant> =
  mongoose.models.Merchant ?? mongoose.model<IMerchant>("Merchant", MerchantSchema);