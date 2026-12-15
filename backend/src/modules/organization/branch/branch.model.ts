
import {
  Schema,
  Document,
  Connection
} from "mongoose";

export interface IBranch extends Document {
  name: string;
  code: string;
  isHeadOffice: boolean;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  phone?: string;
  email?: string;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
}

const branchSchema = new Schema<IBranch>(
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

    isHeadOffice: {
      type: Boolean,
      default: false
    },

    address: {
      type: String,
      trim: true
    },

    city: {
      type: String,
      trim: true
    },

    state: {
      type: String,
      trim: true
    },

    country: {
      type: String,
      trim: true
    },

    postalCode: {
      type: String,
      trim: true
    },

    phone: {
      type: String,
      trim: true
    },

    email: {
      type: String,
      lowercase: true,
      trim: true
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


branchSchema.index(
  { code: 1 },
  { unique: true }
);

branchSchema.index(
  { isHeadOffice: 1 },
  {
    unique: true,
    partialFilterExpression: {
      isHeadOffice: true,
      status: "active"
    }
  }
);


export const getBranchModel = (
  connection: Connection
) => {
  return (
    connection.models.Branch ||
    connection.model<IBranch>(
      "Branch",
      branchSchema
    )
  );
};
