import mongoose, { Schema, type Document } from 'mongoose';

export interface IIssue extends Document {
  title: string;
  description: string;
  category:
    | 'BLOCKED_CORRIDOR'
    | 'ELEVATOR_OUTAGE'
    | 'SPILL_HAZARD'
    | 'STRUCTURAL_DAMAGE'
    | 'LIGHTING_SIGNAGE'
    | 'OTHER';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status:
    | 'PENDING'
    | 'VERIFIED'
    | 'REJECTED'
    | 'ASSIGNED'
    | 'IN_PROGRESS'
    | 'RESOLVED';
  floor: 1 | 2 | 3;
  nodeKey: string;
  nodeName: string;
  affectedEdgeKey?: string;
  blocksPathway: boolean;
  reportedBy: mongoose.Types.ObjectId;
  assignedTo?: mongoose.Types.ObjectId;
  reporterEvidenceUrls: string[];
  resolutionEvidenceUrls: string[];
  resolutionNotes?: string;
  rejectionReason?: string;
  resolvedAt?: Date;
}

const issueSchema = new Schema<IIssue>(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [
        'BLOCKED_CORRIDOR',
        'ELEVATOR_OUTAGE',
        'SPILL_HAZARD',
        'STRUCTURAL_DAMAGE',
        'LIGHTING_SIGNAGE',
        'OTHER',
      ],
      required: true,
      index: true,
    },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: [
        'PENDING',
        'VERIFIED',
        'REJECTED',
        'ASSIGNED',
        'IN_PROGRESS',
        'RESOLVED',
      ],
      default: 'PENDING',
      index: true,
    },
    floor: { type: Number, enum: [1, 2, 3], required: true, index: true },
    nodeKey: { type: String, required: true, index: true },
    nodeName: { type: String, required: true },
    affectedEdgeKey: { type: String, index: true },
    blocksPathway: { type: Boolean, default: false },
    reportedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    reporterEvidenceUrls: [{ type: String }],
    resolutionEvidenceUrls: [{ type: String }],
    resolutionNotes: { type: String, trim: true },
    rejectionReason: { type: String, trim: true },
    resolvedAt: { type: Date },
  },
  { timestamps: true },
);

issueSchema.index({ nodeKey: 1, status: 1 });

export const IssueModel = mongoose.model<IIssue>('Issue', issueSchema);
