
import {
  Schema,
  Document,
  Types,
  Connection
} from "mongoose";

export type EmployeeDocumentType =
  | "RESUME"
  | "IDENTITY"
  | "EDUCATION"
  | "EXPERIENCE"
  | "OFFER_LETTER"
  | "CONTRACT"
  | "OTHER";

export interface IEmployeeDocument extends Document {
  employeeId: Types.ObjectId;
  documentType: EmployeeDocumentType;
  documentName: string;
  originalName: string;
  storageKey: string;
  mimeType: string;
  fileSize: number;
  expiryDate?: Date | null;
  uploadedBy: Types.ObjectId;
  status: "active" | "deleted";
  createdAt: Date;
  updatedAt: Date;
}

const employeeDocumentSchema =
  new Schema<IEmployeeDocument>(
    {
      employeeId: {
        type: Schema.Types.ObjectId,
        ref: "Employee",
        required: true
      },

      documentType: {
        type: String,
        enum: [
          "RESUME",
          "IDENTITY",
          "EDUCATION",
          "EXPERIENCE",
          "OFFER_LETTER",
          "CONTRACT",
          "OTHER"
        ],
        required: true
      },

      documentName: {
        type: String,
        required: true,
        trim: true
      },

      originalName: {
        type: String,
        required: true
      },

      storageKey: {
        type: String,
        required: true
      },

      mimeType: {
        type: String,
        required: true
      },

      fileSize: {
        type: Number,
        required: true,
        min: 1
      },

      expiryDate: {
        type: Date,
        default: null
      },

      uploadedBy: {
        type: Schema.Types.ObjectId,
        required: true
      },

      status: {
        type: String,
        enum: ["active", "deleted"],
        default: "active"
      }
    },
    {
      timestamps: true
    }
  );

employeeDocumentSchema.index({
  employeeId: 1,
  status: 1
});

employeeDocumentSchema.index({
  documentType: 1,
  status: 1
});

employeeDocumentSchema.index({
  expiryDate: 1,
  status: 1
});

export const getEmployeeDocumentModel = (
  connection: Connection
) => {
  return (
    connection.models.EmployeeDocument ||
    connection.model<IEmployeeDocument>(
      "EmployeeDocument",
      employeeDocumentSchema
    )
  );
};
