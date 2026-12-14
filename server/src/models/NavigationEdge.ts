import mongoose, { Schema, type Document } from 'mongoose';

export interface INavigationEdge extends Document {
  edgeKey: string; // Stable SVG data-edge-id, e.g. "F2-E-CORR-B2"
  fromNodeKey: string;
  toNodeKey: string;
  floor: 1 | 2 | 3;
  toFloor?: 1 | 2 | 3;
  distanceMeters: number;
  isStepFree: boolean;
  isTransition: boolean;
  isBlocked: boolean;
  activeIssueIds: mongoose.Types.ObjectId[];
  manualOverride?: {
    isOverridden: boolean;
    isBlocked: boolean;
    reason: string;
    updatedBy: mongoose.Types.ObjectId;
    updatedAt: Date;
  };
}

const navigationEdgeSchema = new Schema<INavigationEdge>(
  {
    edgeKey: { type: String, required: true, unique: true, trim: true },
    fromNodeKey: { type: String, required: true, index: true },
    toNodeKey: { type: String, required: true, index: true },
    floor: { type: Number, enum: [1, 2, 3], required: true, index: true },
    toFloor: { type: Number, enum: [1, 2, 3] },
    distanceMeters: { type: Number, required: true, min: 1 },
    isStepFree: { type: Boolean, default: true, index: true },
    isTransition: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false, index: true },
    activeIssueIds: [{ type: Schema.Types.ObjectId, ref: 'Issue' }],
    manualOverride: {
      isOverridden: { type: Boolean, default: false },
      isBlocked: { type: Boolean, default: false },
      reason: { type: String, trim: true },
      updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      updatedAt: { type: Date },
    },
  },
  { timestamps: true },
);

export const NavigationEdgeModel = mongoose.model<INavigationEdge>(
  'NavigationEdge',
  navigationEdgeSchema,
);
