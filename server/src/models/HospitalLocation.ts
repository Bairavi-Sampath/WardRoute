import mongoose, { Schema, type Document } from 'mongoose';

export interface IHospitalLocation extends Document {
  code: string;
  name: string;
  floor: 1 | 2 | 3;
  type:
    | 'ROOM'
    | 'DEPARTMENT'
    | 'CORRIDOR'
    | 'ELEVATOR'
    | 'STAIRS'
    | 'ENTRANCE'
    | 'FACILITY';
  department?: string;
  description?: string;
  hours?: string;
  qrCodeId?: string;
  isAccessible: boolean;
  nodeId: mongoose.Types.ObjectId;
}

const hospitalLocationSchema = new Schema<IHospitalLocation>(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true, index: true },
    floor: { type: Number, enum: [1, 2, 3], required: true, index: true },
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
      index: true,
    },
    department: { type: String, trim: true },
    description: { type: String, trim: true },
    hours: { type: String, trim: true },
    qrCodeId: { type: String, unique: true, sparse: true, trim: true },
    isAccessible: { type: Boolean, default: true, index: true },
    nodeId: {
      type: Schema.Types.ObjectId,
      ref: 'NavigationNode',
      required: true,
      index: true,
    },
  },
  { timestamps: true },
);

export const HospitalLocationModel = mongoose.model<IHospitalLocation>(
  'HospitalLocation',
  hospitalLocationSchema,
);
