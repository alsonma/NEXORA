
import {
  Schema,
  Document,
  Connection,
  Types
} from "mongoose";

export interface IDesignation extends Document {
  name: string;
  code: string;
  departmentId?: Types.ObjectId;
  level: number;
  description?: string;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
}

const designationSchema = new Schema<IDesignation>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      maxlength: 20
    },

    departmentId: {
      type: Schema.Types.ObjectId,
      ref: "Department",
      default: null
    },

    level: {
      type: Number,
      required: true,
      min: 1,
      default: 1
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active"
    }
  },
  {
    timestamps: true
  }
);

designationSchema.index(
  { code: 1 },
  { unique: true }
);

designationSchema.index({
  departmentId: 1,
  status: 1
});

export const getDesignationModel = (
  connection: Connection
) => {
  return (
    connection.models.Designation ||
    connection.model<IDesignation>(
      "Designation",
      designationSchema
    )
  );
};
