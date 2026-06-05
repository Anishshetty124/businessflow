import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export interface IInventoryAuditItem {
  itemName: string;
  unopenedCount: number;
}

export interface IInventoryAudit {
  merchantId: mongoose.Types.ObjectId;
  date: Date;
  items: IInventoryAuditItem[];
}

export type InventoryAuditDocument = HydratedDocument<IInventoryAudit>;

const InventoryAuditItemSchema = new Schema<IInventoryAuditItem>(
  {
    itemName: {
      type: String,
      required: true,
      trim: true,
    },
    unopenedCount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const InventoryAuditSchema = new Schema<IInventoryAudit>(
  {
    merchantId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    items: {
      type: [InventoryAuditItemSchema],
      required: true,
      default: [],
    },
  },
  {
    versionKey: false,
  }
);

InventoryAuditSchema.index({ merchantId: 1, date: -1 });

export const InventoryAudit: Model<IInventoryAudit> =
  mongoose.models.InventoryAudit ??
  mongoose.model<IInventoryAudit>("InventoryAudit", InventoryAuditSchema);