import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from "mongoose";

export interface IAttendance {
  merchantId: Types.ObjectId;
  workerId: Types.ObjectId;
  dateKey: string;
  present: boolean;
  createdAt: Date;
}

export type AttendanceDocument = HydratedDocument<IAttendance>;

const AttendanceSchema = new Schema<IAttendance>(
  {
    merchantId: {
      type: Schema.Types.ObjectId,
      ref: "Merchant",
      required: true,
      index: true,
    },
    workerId: {
      type: Schema.Types.ObjectId,
      ref: "Worker",
      required: true,
      index: true,
    },
    dateKey: {
      type: String,
      required: true,
      index: true,
    },
    present: {
      type: Boolean,
      required: true,
      default: true,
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

AttendanceSchema.index({ merchantId: 1, workerId: 1, dateKey: 1 }, { unique: true });

export const Attendance: Model<IAttendance> =
  mongoose.models.Attendance ??
  mongoose.model<IAttendance>("Attendance", AttendanceSchema);