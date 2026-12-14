import mongoose, { Schema, type Document } from 'mongoose';

export interface INavigationNode extends Document {
  nodeKey: string; // Stable SVG data-node-id, e.g. "F1-N-ENTRANCE"
  floor: 1 | 2 | 3;
  name: string;
  code: string;
  type:
    | 'ROOM'
    | 'DEPARTMENT'
    | 'CORRIDOR'
    | 'ELEVATOR'
    | 'STAIRS'
    | 'ENTRANCE'
    | 'FACILITY';
  x: number;
  y: number;
  qrCodeId?: string;
  isAccessible: boolean;
}

const navigationNodeSchema = new Schema<INavigationNode>(
  {
    nodeKey: { type: String, required: true, unique: true, trim: true },
    floor: { type: Number, enum: [1, 2, 3], required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: [
        'ROOM',
        'DEPARTMENT',
        'CORRIDOR',
        'ELEVATOR',
        'STAIRS',
        'ENTRANCE',
        'FACILITY',
      ],
      required: true,
    },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    qrCodeId: { type: String, unique: true, sparse: true, trim: true },
    isAccessible: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const NavigationNodeModel = mongoose.model<INavigationNode>(
  'NavigationNode',
  navigationNodeSchema,
);
