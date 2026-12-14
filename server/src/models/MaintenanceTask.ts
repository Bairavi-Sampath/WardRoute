import mongoose, { Schema, type Document } from 'mongoose';

export type MaintenanceTaskStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COMPLETION_REPORTED'
  | 'RESOLVED'
  | 'REJECTED'
  | 'REOPENED';

export type MaintenancePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface ICompletionReport {
  description: string;
  workPerformed: string;
  completedAt: Date;
  remarks?: string;
  facilityReady: boolean;
  recordedBy: mongoose.Types.ObjectId;
}

export interface IMaintenanceTask extends Document {
  issueId?: mongoose.Types.ObjectId | null;
  title: string;
  workDescription: string;
  assigneeName: string;
  assignedTo?: mongoose.Types.ObjectId;
  assignedBy: mongoose.Types.ObjectId;
  location: string;
  floor: 1 | 2 | 3;
  affectedFacility?: string;
  priority: MaintenancePriority;
  deadline?: Date;
  instructions?: string;
  status: MaintenanceTaskStatus;
  notes?: string;
  completionReport?: ICompletionReport;
  rejectionReason?: string;
  evidenceUrls: string[];
  startedAt?: Date;
  completedAt?: Date;
}

const completionReportSchema = new Schema<ICompletionReport>(
  {
    description: { type: String, required: true, trim: true },
    workPerformed: { type: String, required: true, trim: true },
    completedAt: { type: Date, required: true },
    remarks: { type: String, trim: true },
    facilityReady: { type: Boolean, default: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { _id: false },
);

const maintenanceTaskSchema = new Schema<IMaintenanceTask>(
  {
    issueId: {
      type: Schema.Types.ObjectId,
      ref: 'Issue',
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    workDescription: { type: String, required: true, trim: true },
    assigneeName: { type: String, required: true, trim: true, maxlength: 120 },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    location: { type: String, required: true, trim: true },
    floor: { type: Number, enum: [1, 2, 3], required: true, index: true },
    affectedFacility: { type: String, trim: true },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
      default: 'MEDIUM',
      index: true,
    },
    deadline: { type: Date },
    instructions: { type: String, trim: true },
    status: {
      type: String,
      enum: [
        'PENDING',
        'ASSIGNED',
        'IN_PROGRESS',
        'COMPLETION_REPORTED',
        'RESOLVED',
        'REJECTED',
        'REOPENED',
      ],
      default: 'ASSIGNED',
      index: true,
    },
    notes: { type: String, trim: true },
    completionReport: { type: completionReportSchema },
    rejectionReason: { type: String, trim: true },
    evidenceUrls: [{ type: String }],
    startedAt: { type: Date },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

export const MaintenanceTaskModel = mongoose.model<IMaintenanceTask>(
  'MaintenanceTask',
  maintenanceTaskSchema,
);
