import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from "mongoose";

export interface IWorker {
  merchantId: Types.ObjectId;
  name: string;
  dailyWageRate: number;
  openingBalance: number;
  totalDue: number;
  active: boolean;
  createdAt: Date;
}

export type WorkerDocument = HydratedDocument<IWorker>;

const WorkerSchema = new Schema<IWorker>(
  {
    merchantId: {
      type: Schema.Types.ObjectId,
      ref: "Merchant",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    dailyWageRate: {
      type: Number,
      required: true,
      min: 0,
    },
    openingBalance: {
      type: Number,
      required: true,
      default: 0,
    },
    totalDue: {
      type: Number,
      required: true,
      default: 0,
    },
    active: {
      type: Boolean,
      required: true,
      default: true,
      index: true,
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

export const Worker: Model<IWorker> =
  mongoose.models.Worker ?? mongoose.model<IWorker>("Worker", WorkerSchema);