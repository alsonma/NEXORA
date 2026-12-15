
import {
  Schema,
  Document,
  Types,
  Connection
} from "mongoose";

// Attendance status
export type AttendanceStatus =
  | "PRESENT"
  | "LATE"
  | "HALF_DAY"
  | "ABSENT";

// Break information
export interface IAttendanceBreak {
  startedAt: Date;
  endedAt: Date | null;
}

// Attendance record
export interface IAttendance extends Document {
  employeeId: Types.ObjectId;
  dateKey: string;
  checkInAt: Date | null;
  checkOutAt: Date | null;
  breaks: IAttendanceBreak[];
  totalBreakMinutes: number;
  workedMinutes: number;
  lateByMinutes: number;
  earlyDepartureMinutes: number;
  status: AttendanceStatus;
  source: "SELF" | "MANUAL";
  remarks?: string;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

// Break schema
const attendanceBreakSchema = new Schema<IAttendanceBreak>(
  {
    startedAt: {
      type: Date,
      required: true
    },
    endedAt: {
      type: Date,
      default: null
    }
  },
  { _id: false }
);

// Attendance schema
const attendanceSchema = new Schema<IAttendance>(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true
    },

    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/
    },

    checkInAt: {
      type: Date,
      default: null
    },

    checkOutAt: {
      type: Date,
      default: null
    },

    breaks: {
      type: [attendanceBreakSchema],
      default: []
    },

    totalBreakMinutes: {
      type: Number,
      default: 0,
      min: 0
    },

    workedMinutes: {
      type: Number,
      default: 0,
      min: 0
    },

    lateByMinutes: {
      type: Number,
      default: 0,
      min: 0
    },

    earlyDepartureMinutes: {
      type: Number,
      default: 0,
      min: 0
    },

    status: {
      type: String,
      enum: ["PRESENT", "LATE", "HALF_DAY", "ABSENT"],
      default: "PRESENT",
      required: true
    },

    source: {
      type: String,
      enum: ["SELF", "MANUAL"],
      default: "SELF",
      required: true
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 500
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      required: true
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      default: null
    }
  },
  { timestamps: true }
);

// Prevent duplicate attendance for the same employee and date
attendanceSchema.index(
  { employeeId: 1, dateKey: 1 },
  { unique: true }
);

attendanceSchema.index({ dateKey: 1, status: 1 });
attendanceSchema.index({ employeeId: 1, dateKey: -1 });

// Tenant-specific attendance model
export const getAttendanceModel = (connection: Connection) =>
  connection.models.Attendance ||
  connection.model<IAttendance>(
    "Attendance",
    attendanceSchema
  );

// ==========================================
// ATTENDANCE POLICY
// ==========================================

export interface IAttendancePolicy extends Document {
  key: string;
  timezone: string;
  workStartTime: string;
  workEndTime: string;
  lateGraceMinutes: number;
  halfDayMinimumMinutes: number;
  fullDayMinimumMinutes: number;
  allowEmployeeCheckIn: boolean;
  allowEmployeeCheckOut: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Company attendance settings
const attendancePolicySchema = new Schema<IAttendancePolicy>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "DEFAULT"
    },

    timezone: {
      type: String,
      required: true,
      default: "Asia/Kolkata"
    },

    workStartTime: {
      type: String,
      required: true,
      default: "09:00"
    },

    workEndTime: {
      type: String,
      required: true,
      default: "18:00"
    },

    lateGraceMinutes: {
      type: Number,
      min: 0,
      max: 180,
      default: 10
    },

    halfDayMinimumMinutes: {
      type: Number,
      min: 0,
      max: 1439,
      default: 240
    },

    fullDayMinimumMinutes: {
      type: Number,
      min: 1,
      max: 1440,
      default: 480
    },

    allowEmployeeCheckIn: {
      type: Boolean,
      default: true
    },

    allowEmployeeCheckOut: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// Tenant-specific attendance policy model
export const getAttendancePolicyModel = (
  connection: Connection
) =>
  connection.models.AttendancePolicy ||
  connection.model<IAttendancePolicy>(
    "AttendancePolicy",
    attendancePolicySchema
  );
