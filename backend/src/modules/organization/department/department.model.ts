
import {
  Schema,
  Document,
  Connection
} from "mongoose";

export interface IDepartment extends Document {
  name: string;
  code: string;
  description?: string;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
}

const departmentSchema = new Schema<IDepartment>(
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

// Department codes must be unique within each company
departmentSchema.index(
  { code: 1 },
  { unique: true }
);

export const getDepartmentModel = (
  connection: Connection
) => {
  return (
    connection.models.Department ||
    connection.model<IDepartment>(
      "Department",
      departmentSchema
    )
  );
};
