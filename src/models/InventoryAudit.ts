import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export interface IInventoryAuditItem {
  itemName: string;
  unopenedCount: number;
}

export interface IInventoryAudit {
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

export const InventoryAudit: Model<IInventoryAudit> =
  mongoose.models.InventoryAudit ??
  mongoose.model<IInventoryAudit>("InventoryAudit", InventoryAuditSchema);