import mongoose, { Schema, type Document } from 'mongoose';

/**
 * A physical wall sign that a visitor can scan.
 *
 * The QR payload is only the opaque checkpoint ID. Coordinates and routing
 * nodes are resolved server-side, so a scanned code can never inject an
 * arbitrary location into the navigation graph.
 */
export interface IQrCheckpoint extends Document {
  checkpointId: string;
  hospitalId: string;
  floor: 1 | 2 | 3;
  nodeKey: string;
  locationName: string;
  isActive: boolean;
  label?: string;
}

const qrCheckpointSchema = new Schema<IQrCheckpoint>(
  {
    checkpointId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    hospitalId: {
      type: String,
      required: true,
      default: 'DEMO-HOSPITAL-01',
      trim: true,
      index: true,
    },
    floor: { type: Number, enum: [1, 2, 3], required: true, index: true },
    nodeKey: { type: String, required: true, trim: true, index: true },
    locationName: { type: String, required: true, trim: true },
    isActive: { type: Boolean, required: true, default: true, index: true },
    label: { type: String, trim: true },
  },
  { timestamps: true },
);

qrCheckpointSchema.index({ floor: 1, isActive: 1 });

export const QrCheckpointModel = mongoose.model<IQrCheckpoint>(
  'QrCheckpoint',
  qrCheckpointSchema,
);
