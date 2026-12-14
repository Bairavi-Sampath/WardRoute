import mongoose, { Schema, type Document } from 'mongoose';
import type { UserRole } from '../utils/jwt.js';

export interface IAuditLog extends Document {
  action:
    | 'ISSUE_CREATED'
    | 'ISSUE_VERIFIED'
    | 'ISSUE_REJECTED'
    | 'TASK_CREATED'
    | 'TASK_ASSIGNED'
    | 'TASK_STATUS_UPDATED'
    | 'COMPLETION_REPORT_RECORDED'
    | 'COMPLETION_APPROVED'
    | 'COMPLETION_REJECTED'
    | 'TASK_REOPENED'
    | 'EDGE_BLOCKED'
    | 'EDGE_RESTORED'
    | 'EDGE_MANUAL_OVERRIDE'
    | 'USER_UPDATED'
    | 'QR_CHECKPOINT_CREATED'
    | 'QR_CHECKPOINT_UPDATED'
    | 'AUTH_LOGIN'
    | 'AUTH_LOGOUT';
  actorId: mongoose.Types.ObjectId;
  actorName: string;
  actorRole: UserRole;
  targetId: string;
  summary: string;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    action: {
      type: String,
      enum: [
        'ISSUE_CREATED',
        'ISSUE_VERIFIED',
        'ISSUE_REJECTED',
        'TASK_CREATED',
        'TASK_ASSIGNED',
        'TASK_STATUS_UPDATED',
        'COMPLETION_REPORT_RECORDED',
        'COMPLETION_APPROVED',
        'COMPLETION_REJECTED',
        'TASK_REOPENED',
        'EDGE_BLOCKED',
        'EDGE_RESTORED',
        'EDGE_MANUAL_OVERRIDE',
        'USER_UPDATED',
        'QR_CHECKPOINT_CREATED',
        'QR_CHECKPOINT_UPDATED',
        'AUTH_LOGIN',
        'AUTH_LOGOUT',
      ],
      required: true,
      index: true,
    },
    actorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    actorName: { type: String, required: true },
    actorRole: {
      type: String,
      enum: ['DOCTOR', 'STAFF', 'ADMIN', 'MAINTENANCE'],
      required: true,
    },
    targetId: { type: String, required: true },
    summary: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.index({ createdAt: -1 });

export const AuditLogModel = mongoose.model<IAuditLog>(
  'AuditLog',
  auditLogSchema,
);
