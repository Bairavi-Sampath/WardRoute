import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { AuditLogModel } from '../models/AuditLog.js';
import {
  getCurrentGraphVersion,
  incrementGraphVersion,
} from '../models/GraphState.js';
import { IssueModel } from '../models/Issue.js';
import {
  MaintenanceTaskModel,
  type IMaintenanceTask,
} from '../models/MaintenanceTask.js';
import { NavigationEdgeModel } from '../models/NavigationEdge.js';
import { NavigationNodeModel } from '../models/NavigationNode.js';
import { QrCheckpointModel, type IQrCheckpoint } from '../models/QrCheckpoint.js';
import { UserModel } from '../models/User.js';
import { getImportantRoutesImpactReport } from '../services/routingService.js';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../utils/errors.js';
import {
  serializeAuditLog,
  serializeEdge,
  serializeIssue,
} from '../utils/serializers.js';
import { runInOptionalTransaction } from '../utils/transaction.js';

export const adminRouter = Router();

adminRouter.use(authenticate, authorizeRoles('ADMIN'));

const verifySchema = z.object({
  blockedEdgeIds: z.array(z.string().trim().min(1)).default([]),
});

const rejectSchema = z.object({
  reason: z.string().trim().min(3, 'Rejection reason is required'),
});

const overrideSchema = z.object({
  isBlocked: z.boolean(),
  reason: z.string().trim().min(5, 'Audit reason must be at least 5 characters'),
});

const assignTaskSchema = z.object({
  assigneeName: z.string().trim().min(2).max(120),
});

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email(),
  role: z.enum(['DOCTOR', 'STAFF', 'ADMIN']),
  department: z.string().trim().optional(),
  password: z.string().min(8).optional(),
});

const createMaintenanceTaskSchema = z.object({
  issueId: z.string().trim().min(1).nullable().optional(),
  title: z.string().trim().min(3).max(160),
  workDescription: z.string().trim().min(5),
  assigneeName: z.string().trim().min(2).max(120),
  location: z.string().trim().min(2),
  floor: z.coerce.number().int().min(1).max(3) as z.ZodType<1 | 2 | 3>,
  affectedFacility: z.string().trim().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  deadline: z.string().optional(),
  instructions: z.string().trim().optional(),
});

function isIssueIdDuplicateKeyError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;

  const details = error as {
    code?: unknown;
    keyPattern?: unknown;
    keyValue?: unknown;
  };
  if (details.code !== 11000) return false;

  const containsIssueId = (value: unknown) =>
    typeof value === 'object' && value !== null && 'issueId' in value;
  return containsIssueId(details.keyPattern) || containsIssueId(details.keyValue);
}

const updateTaskStatusSchema = z.object({
  status: z.enum([
    'PENDING',
    'ASSIGNED',
    'IN_PROGRESS',
    'REOPENED',
    'REJECTED',
  ]),
  notes: z.string().trim().optional(),
});

const completionReportSchema = z.object({
  description: z.string().trim().min(5),
  workPerformed: z.string().trim().min(5),
  completedAt: z.string().optional(),
  remarks: z.string().trim().optional(),
  facilityReady: z.boolean().default(true),
});

const rejectCompletionSchema = z.object({
  reason: z.string().trim().min(3),
});

const createQrCheckpointSchema = z.object({
  checkpointId: z
    .string()
    .trim()
    .min(4)
    .max(80)
    .regex(
      /^[A-Za-z0-9-]+$/,
      'Checkpoint ID may contain letters, numbers and hyphens only',
    )
    .optional(),
  nodeKey: z.string().trim().min(1),
  locationName: z.string().trim().min(2).max(160).optional(),
  isActive: z.boolean().default(true),
});

const updateQrCheckpointSchema = z
  .object({
    nodeKey: z.string().trim().min(1).optional(),
    locationName: z.string().trim().min(2).max(160).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one checkpoint field must be supplied',
  });

function serializeMaintenanceTask(t: IMaintenanceTask) {
  return {
    id: String(t._id),
    issueId: t.issueId ? String(t.issueId) : undefined,
    title: t.title,
    workDescription: t.workDescription,
    assigneeName: t.assigneeName,
    location: t.location,
    floor: t.floor,
    affectedFacility: t.affectedFacility,
    priority: t.priority,
    deadline: t.deadline?.toISOString(),
    instructions: t.instructions,
    status: t.status,
    notes: t.notes,
    completionReport: t.completionReport
      ? {
          description: t.completionReport.description,
          workPerformed: t.completionReport.workPerformed,
          completedAt: t.completionReport.completedAt.toISOString(),
          remarks: t.completionReport.remarks,
          facilityReady: t.completionReport.facilityReady,
        }
      : undefined,
    rejectionReason: t.rejectionReason,
    startedAt: t.startedAt?.toISOString(),
    createdAt: (t as unknown as { createdAt: Date }).createdAt.toISOString(),
    updatedAt: (t as unknown as { updatedAt: Date }).updatedAt.toISOString(),
    completedAt: t.completedAt?.toISOString(),
  };
}

function serializeQrCheckpoint(
  checkpoint: IQrCheckpoint,
  node?: { name?: string; code?: string; type?: string } | null,
) {
  return {
    id: String(checkpoint._id),
    checkpointId: checkpoint.checkpointId,
    hospitalId: checkpoint.hospitalId,
    floor: checkpoint.floor,
    nodeKey: checkpoint.nodeKey,
    locationName: checkpoint.locationName,
    isActive: checkpoint.isActive,
    label: checkpoint.label,
    nodeName: node?.name,
    nodeCode: node?.code,
    nodeType: node?.type,
    createdAt: (checkpoint as unknown as { createdAt: Date }).createdAt.toISOString(),
    updatedAt: (checkpoint as unknown as { updatedAt: Date }).updatedAt.toISOString(),
  };
}

function generateCheckpointId(node: { floor: number; code: string }) {
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const code = node.code.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return `WR-CP-F${node.floor}-${code}-${suffix}`;
}

adminRouter.get('/issues', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize) || 10));
    const filter: Record<string, unknown> = {};

    if (typeof req.query.status === 'string' && req.query.status !== 'ALL') {
      filter.status = req.query.status;
    }
    if (typeof req.query.severity === 'string' && req.query.severity !== 'ALL') {
      filter.severity = req.query.severity;
    }
    if (typeof req.query.floor === 'string' && req.query.floor !== 'ALL') {
      const f = Number(req.query.floor);
      if ([1, 2, 3].includes(f)) filter.floor = f;
    }
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const regex = new RegExp(req.query.q.trim(), 'i');
      filter.$or = [{ title: regex }, { nodeName: regex }];
    }

    const [total, items] = await Promise.all([
      IssueModel.countDocuments(filter),
      IssueModel.find(filter)
        .populate('reportedBy', 'name role')
        .populate('assignedTo', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize),
    ]);

    res.status(200).json({
      items: items.map((i) => serializeIssue(i)),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/issues/:id/verify',
  validateBody(verifySchema),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        throw new NotFoundError('Issue not found.');
      }

      const { blockedEdgeIds } = req.body as z.infer<typeof verifySchema>;

      const updated = await runInOptionalTransaction(async (session) => {
        const issue = await IssueModel.findById(req.params.id).session(
          session ?? null,
        );
        if (!issue) throw new NotFoundError('Issue not found.');
        if (issue.status !== 'PENDING') {
          throw new ConflictError(
            `Cannot verify issue in ${issue.status} status.`,
          );
        }

        issue.status = 'VERIFIED';
        issue.blocksPathway = blockedEdgeIds.length > 0;
        if (blockedEdgeIds[0]) {
          issue.affectedEdgeKey = blockedEdgeIds[0];
        }
        await issue.save({ session });

        if (blockedEdgeIds.length > 0) {
          for (const edgeKey of blockedEdgeIds) {
            const edge = await NavigationEdgeModel.findOne({ edgeKey }).session(
              session ?? null,
            );
            if (!edge) {
              throw new BadRequestError(`Unknown edge ID: ${edgeKey}`);
            }
            if (!edge.activeIssueIds.some((id) => String(id) === String(issue._id))) {
              edge.activeIssueIds.push(issue._id as mongoose.Types.ObjectId);
            }
            edge.isBlocked = edge.manualOverride?.isOverridden
              ? edge.manualOverride.isBlocked
              : edge.activeIssueIds.length > 0;
            await edge.save({ session });
          }

          await incrementGraphVersion(session);
          await AuditLogModel.create(
            [
              {
                action: 'EDGE_BLOCKED',
                actorId: req.user!._id,
                actorName: req.user!.name,
                actorRole: req.user!.role,
                targetId: blockedEdgeIds.join(', '),
                summary: `Verified ${issue._id}; blocked edge(s): ${blockedEdgeIds.join(', ')}`,
              },
            ],
            { session },
          );
        }

        await AuditLogModel.create(
          [
            {
              action: 'ISSUE_VERIFIED',
              actorId: req.user!._id,
              actorName: req.user!.name,
              actorRole: req.user!.role,
              targetId: String(issue._id),
              summary: `Verified issue ${issue._id} (${issue.title})`,
            },
          ],
          { session },
        );

        return IssueModel.findById(issue._id)
          .populate('reportedBy', 'name role')
          .populate('assignedTo', 'name')
          .session(session ?? null);
      });

      res.status(200).json({ issue: serializeIssue(updated!) });
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.post(
  '/issues/:id/reject',
  validateBody(rejectSchema),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        throw new NotFoundError('Issue not found.');
      }

      const { reason } = req.body as z.infer<typeof rejectSchema>;
      const issue = await IssueModel.findOneAndUpdate(
        { _id: req.params.id, status: 'PENDING' },
        { $set: { status: 'REJECTED', rejectionReason: reason } },
        { new: true, runValidators: true },
      );
      if (!issue) {
        const current = await IssueModel.findById(req.params.id);
        if (!current) throw new NotFoundError('Issue not found.');
        throw new ConflictError(
          `Cannot reject issue in ${current.status} status.`,
        );
      }

      await AuditLogModel.create({
        action: 'ISSUE_REJECTED',
        actorId: req.user!._id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        targetId: String(issue._id),
        summary: `Rejected ${issue._id}: ${reason}`,
      });

      const populated = await IssueModel.findById(issue._id)
        .populate('reportedBy', 'name role')
        .populate('assignedTo', 'name');

      res.status(200).json({ issue: serializeIssue(populated!) });
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.get('/navigation/impact', async (_req, res, next) => {
  try {
    const report = await getImportantRoutesImpactReport();
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  '/navigation/edges/:edgeId/override',
  validateBody(overrideSchema),
  async (req, res, next) => {
    try {
      const { isBlocked, reason } = req.body as z.infer<typeof overrideSchema>;
      const edge = await NavigationEdgeModel.findOne({
        edgeKey: req.params.edgeId,
      });
      if (!edge) throw new NotFoundError('Navigation edge not found.');

      edge.manualOverride = {
        isOverridden: true,
        isBlocked,
        reason,
        updatedBy: req.user!._id as mongoose.Types.ObjectId,
        updatedAt: new Date(),
      };
      edge.isBlocked = isBlocked;
      await edge.save();
      await incrementGraphVersion();

      await AuditLogModel.create({
        action: 'EDGE_MANUAL_OVERRIDE',
        actorId: req.user!._id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        targetId: edge.edgeKey,
        summary: `Manual override on ${edge.edgeKey} -> ${isBlocked ? 'BLOCKED' : 'UNBLOCKED'} (${reason})`,
      });

      res.status(200).json({ edge: serializeEdge(edge) });
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.delete(
  '/navigation/edges/:edgeId/override',
  async (req, res, next) => {
    try {
      const edge = await NavigationEdgeModel.findOne({
        edgeKey: req.params.edgeId,
      });
      if (!edge) throw new NotFoundError('Navigation edge not found.');

      edge.manualOverride = undefined;
      edge.isBlocked = edge.activeIssueIds.length > 0;
      await edge.save();
      await incrementGraphVersion();

      await AuditLogModel.create({
        action: 'EDGE_MANUAL_OVERRIDE',
        actorId: req.user!._id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        targetId: edge.edgeKey,
        summary: `Cleared manual override on ${edge.edgeKey}`,
      });

      res.status(200).json({ edge: serializeEdge(edge) });
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.get('/qr-checkpoints', async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    const floor = Number(req.query.floor);
    if ([1, 2, 3].includes(floor)) filter.floor = floor;

    if (req.query.status === 'ACTIVE') filter.isActive = true;
    if (req.query.status === 'INACTIVE') filter.isActive = false;

    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const safe = req.query.q
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(safe, 'i');
      filter.$or = [
        { checkpointId: regex },
        { locationName: regex },
        { nodeKey: regex },
      ];
    }

    const checkpoints = await QrCheckpointModel.find(filter).sort({
      floor: 1,
      checkpointId: 1,
    });
    const nodes = await NavigationNodeModel.find({
      nodeKey: { $in: checkpoints.map((c) => c.nodeKey) },
    });
    const nodeByKey = new Map(nodes.map((n) => [n.nodeKey, n]));

    res.status(200).json({
      items: checkpoints.map((c) =>
        serializeQrCheckpoint(c, nodeByKey.get(c.nodeKey)),
      ),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/qr-checkpoints',
  validateBody(createQrCheckpointSchema),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof createQrCheckpointSchema>;
      const node = await NavigationNodeModel.findOne({ nodeKey: body.nodeKey });
      if (!node) throw new NotFoundError('Navigation node not found.');

      const checkpointId = (
        body.checkpointId?.trim() || generateCheckpointId(node)
      ).toUpperCase();

      const existing = await QrCheckpointModel.findOne({ checkpointId });
      if (existing) {
        throw new ConflictError(
          `Checkpoint ID ${checkpointId} is already assigned.`,
        );
      }

      const checkpoint = await QrCheckpointModel.create({
        checkpointId,
        hospitalId: 'DEMO-HOSPITAL-01',
        floor: node.floor,
        nodeKey: node.nodeKey,
        locationName: body.locationName?.trim() || node.name,
        isActive: body.isActive,
        label: body.locationName?.trim() || node.name,
      });

      await AuditLogModel.create({
        action: 'QR_CHECKPOINT_CREATED',
        actorId: req.user!._id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        targetId: checkpoint.checkpointId,
        summary: `Created QR checkpoint ${checkpoint.checkpointId} for ${node.name} (Floor ${node.floor})`,
      });

      res
        .status(201)
        .json({ checkpoint: serializeQrCheckpoint(checkpoint, node) });
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.patch(
  '/qr-checkpoints/:id',
  validateBody(updateQrCheckpointSchema),
  async (req, res, next) => {
    try {
      const query = mongoose.Types.ObjectId.isValid(req.params.id)
        ? { _id: req.params.id }
        : { checkpointId: req.params.id.toUpperCase() };
      const checkpoint = await QrCheckpointModel.findOne(query);
      if (!checkpoint) throw new NotFoundError('QR checkpoint not found.');

      const body = req.body as z.infer<typeof updateQrCheckpointSchema>;
      const node = await NavigationNodeModel.findOne({
        nodeKey: body.nodeKey ?? checkpoint.nodeKey,
      });
      if (!node) throw new NotFoundError('Navigation node not found.');

      if (body.nodeKey) {
        checkpoint.nodeKey = node.nodeKey;
        checkpoint.floor = node.floor;
      }
      if (body.locationName) checkpoint.locationName = body.locationName;
      if (typeof body.isActive === 'boolean') checkpoint.isActive = body.isActive;

      await checkpoint.save();

      await AuditLogModel.create({
        action: 'QR_CHECKPOINT_UPDATED',
        actorId: req.user!._id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        targetId: checkpoint.checkpointId,
        summary:
          typeof body.isActive === 'boolean'
            ? `${body.isActive ? 'Activated' : 'Deactivated'} QR checkpoint ${checkpoint.checkpointId} at ${checkpoint.locationName}`
            : `Updated QR checkpoint ${checkpoint.checkpointId} (${checkpoint.locationName})`,
      });

      res
        .status(200)
        .json({ checkpoint: serializeQrCheckpoint(checkpoint, node) });
    } catch (err) {
      next(err);
    }
  },
);

/*
 * Legacy `/maintenance-staff` and `/issues/:id/assign` endpoints were retired
 * with the Maintenance portal. Admin now assigns work by team/person name via
 * `/maintenance-tasks/:id/assign`, while historical MaintenanceTask records and
 * user documents remain intact for audit purposes.
 */

adminRouter.get('/users', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize) || 10));

    const [total, users] = await Promise.all([
      // Legacy MAINTENANCE accounts stay in MongoDB for audit continuity but
      // are not part of the active people & access directory.
      UserModel.countDocuments({ role: { $in: ['DOCTOR', 'STAFF', 'ADMIN'] } }),
      UserModel.find({ role: { $in: ['DOCTOR', 'STAFF', 'ADMIN'] } })
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize),
    ]);

    res.status(200).json({
      items: users.map((u) => u.toSafeJSON()),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/users',
  validateBody(createUserSchema),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof createUserSchema>;
      const rawPassword =
        body.password || crypto.randomBytes(12).toString('base64url');
      const passwordHash = await bcrypt.hash(rawPassword, 12);

      const user = await UserModel.create({
        name: body.name,
        email: body.email.toLowerCase(),
        passwordHash,
        role: body.role,
        department: body.department,
        isActive: true,
      });

      await AuditLogModel.create({
        action: 'USER_UPDATED',
        actorId: req.user!._id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        targetId: String(user._id),
        summary: `Created user ${user.email} (${user.role})`,
      });

      res.status(201).json({ user: user.toSafeJSON() });
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.patch('/users/:id/toggle-active', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new NotFoundError('User not found.');
    }
    if (req.params.id === String(req.user!._id)) {
      throw new BadRequestError('Cannot deactivate your own admin account.');
    }

    const user = await UserModel.findById(req.params.id);
    if (!user) throw new NotFoundError('User not found.');

    user.isActive = !user.isActive;
    if (!user.isActive) {
      user.tokenVersion += 1;
    }
    await user.save();

    await AuditLogModel.create({
      action: 'USER_UPDATED',
      actorId: req.user!._id,
      actorName: req.user!.name,
      actorRole: req.user!.role,
      targetId: String(user._id),
      summary: `${user.isActive ? 'Activated' : 'Deactivated'} user ${user.email}`,
    });

    res.status(200).json({ user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/audit-logs', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize) || 15));

    const [total, logs] = await Promise.all([
      AuditLogModel.countDocuments(),
      AuditLogModel.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize),
    ]);

    res.status(200).json({
      items: logs.map(serializeAuditLog),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/analytics', async (_req, res, next) => {
  try {
    const [
      totalIssues,
      openIssues,
      resolvedIssues,
      blockedEdgesCount,
      floorAgg,
      catAgg,
    ] = await Promise.all([
      IssueModel.countDocuments(),
      IssueModel.countDocuments({ status: { $nin: ['RESOLVED', 'REJECTED'] } }),
      IssueModel.countDocuments({ status: 'RESOLVED' }),
      NavigationEdgeModel.countDocuments({ isBlocked: true }),
      IssueModel.aggregate<{ _id: number; count: number }>([
        { $group: { _id: '$floor', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      IssueModel.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    const floorMap = new Map(floorAgg.map((f) => [f._id, f.count]));

    res.status(200).json({
      totalIssues,
      openIssues,
      blockedEdgesCount,
      resolvedIssues,
      byFloor: [1, 2, 3].map((f) => ({
        floor: `Floor ${f}`,
        count: floorMap.get(f) ?? 0,
      })),
      byCategory: catAgg.map((c) => ({
        category: c._id,
        count: c.count,
      })),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/dashboard-summary', async (_req, res, next) => {
  try {
    const [
      totalIssues,
      pendingVerification,
      verifiedIssues,
      assignedTasks,
      inProgressTasks,
      awaitingApprovalTasks,
      resolvedTasks,
      qrCheckpointsTotal,
      qrCheckpointsActive,
    ] = await Promise.all([
      IssueModel.countDocuments(),
      IssueModel.countDocuments({ status: 'PENDING' }),
      IssueModel.countDocuments({ status: 'VERIFIED' }),
      MaintenanceTaskModel.countDocuments({ status: 'ASSIGNED' }),
      MaintenanceTaskModel.countDocuments({
        status: { $in: ['IN_PROGRESS', 'REOPENED'] },
      }),
      MaintenanceTaskModel.countDocuments({ status: 'COMPLETION_REPORTED' }),
      MaintenanceTaskModel.countDocuments({ status: 'RESOLVED' }),
      QrCheckpointModel.countDocuments(),
      QrCheckpointModel.countDocuments({ isActive: true }),
    ]);

    res.status(200).json({
      totalIssues,
      pendingVerification,
      verifiedIssues,
      assignedTasks,
      inProgressTasks,
      awaitingApprovalTasks,
      resolvedTasks,
      qrCheckpointsTotal,
      qrCheckpointsActive,
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/maintenance-tasks', async (req, res, next) => {
  try {
    const filter: Record<string, unknown> = {};
    if (typeof req.query.status === 'string' && req.query.status !== 'ALL') {
      filter.status = req.query.status;
    }
    const tasks = await MaintenanceTaskModel.find(filter).sort({
      updatedAt: -1,
    });
    res.status(200).json({ items: tasks.map(serializeMaintenanceTask) });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/maintenance-tasks',
  validateBody(createMaintenanceTaskSchema),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof createMaintenanceTaskSchema>;

      const created = await runInOptionalTransaction(async (session) => {
        let linkedIssueId: mongoose.Types.ObjectId | undefined;
        if (body.issueId) {
          if (!mongoose.Types.ObjectId.isValid(body.issueId)) {
            throw new BadRequestError('Invalid issue ID.');
          }
          const issue = await IssueModel.findById(body.issueId).session(
            session ?? null,
          );
          if (!issue) throw new NotFoundError('Linked issue not found.');
          if (issue.status !== 'VERIFIED') {
            throw new ConflictError(
              `Issue must be VERIFIED before creating a maintenance task (current: ${issue.status}).`,
            );
          }
          const existingTask = await MaintenanceTaskModel.findOne({
            issueId: issue._id,
          }).session(session ?? null);
          if (existingTask) {
            throw new ConflictError(
              'A maintenance task already exists for this issue. Update or reopen the existing task instead.',
            );
          }
          issue.status = 'ASSIGNED';
          await issue.save({ session });
          linkedIssueId = issue._id as mongoose.Types.ObjectId;
        }

        const [task] = await MaintenanceTaskModel.create(
          [
            {
              issueId: linkedIssueId,
              title: body.title,
              workDescription: body.workDescription,
              assigneeName: body.assigneeName,
              assignedBy: req.user!._id,
              location: body.location,
              floor: body.floor,
              affectedFacility: body.affectedFacility,
              priority: body.priority,
              deadline: body.deadline ? new Date(body.deadline) : undefined,
              instructions: body.instructions,
              status: 'ASSIGNED',
            },
          ],
          { session },
        );

        await AuditLogModel.create(
          [
            {
              action: 'TASK_CREATED',
              actorId: req.user!._id,
              actorName: req.user!.name,
              actorRole: req.user!.role,
              targetId: String(task._id),
              summary: `Created & assigned maintenance task "${task.title}" to ${task.assigneeName} (${task.priority})`,
            },
          ],
          { session },
        );

        return task;
      });

      res.status(201).json({ task: serializeMaintenanceTask(created) });
    } catch (err) {
      if (isIssueIdDuplicateKeyError(err)) {
        next(
          new ConflictError(
            'A maintenance task already exists for this issue. Update or reopen the existing task instead.',
          ),
        );
        return;
      }
      next(err);
    }
  },
);

adminRouter.get('/maintenance-tasks/:id/history', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new NotFoundError('Maintenance task not found.');
    }
    const task = await MaintenanceTaskModel.findById(req.params.id);
    if (!task) throw new NotFoundError('Maintenance task not found.');

    const targetIds = [String(task._id)];
    if (task.issueId) {
      targetIds.push(String(task.issueId));
      const issue = await IssueModel.findById(task.issueId).select(
        'affectedEdgeKey',
      );
      if (issue?.affectedEdgeKey) targetIds.push(issue.affectedEdgeKey);
    }

    const logs = await AuditLogModel.find({ targetId: { $in: targetIds } })
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json({ items: logs.map(serializeAuditLog) });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/maintenance-tasks/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new NotFoundError('Maintenance task not found.');
    }
    const task = await MaintenanceTaskModel.findById(req.params.id);
    if (!task) throw new NotFoundError('Maintenance task not found.');
    res.status(200).json({ task: serializeMaintenanceTask(task) });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  '/maintenance-tasks/:id/assign',
  validateBody(assignTaskSchema),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        throw new NotFoundError('Maintenance task not found.');
      }
      const { assigneeName } = req.body as z.infer<typeof assignTaskSchema>;

      const task = await runInOptionalTransaction(async (session) => {
        const found = await MaintenanceTaskModel.findById(req.params.id).session(
          session ?? null,
        );
        if (!found) throw new NotFoundError('Maintenance task not found.');
        if (found.status === 'RESOLVED') {
          throw new ConflictError(
            'Resolved tasks cannot be reassigned. Reopen the task first.',
          );
        }

        found.assigneeName = assigneeName;
        found.assignedBy = req.user!._id as mongoose.Types.ObjectId;
        if (found.status === 'PENDING' || found.status === 'REJECTED') {
          found.status = 'ASSIGNED';
        }
        await found.save({ session });

        if (found.issueId) {
          const issue = await IssueModel.findById(found.issueId).session(
            session ?? null,
          );
          if (issue && issue.status === 'VERIFIED') {
            issue.status = 'ASSIGNED';
            await issue.save({ session });
          }
        }

        await AuditLogModel.create(
          [
            {
              action: 'TASK_ASSIGNED',
              actorId: req.user!._id,
              actorName: req.user!.name,
              actorRole: req.user!.role,
              targetId: String(found._id),
              summary: `Assigned maintenance task "${found.title}" to ${assigneeName}`,
            },
          ],
          { session },
        );

        return found;
      });

      res.status(200).json({ task: serializeMaintenanceTask(task) });
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.patch(
  '/maintenance-tasks/:id/status',
  validateBody(updateTaskStatusSchema),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        throw new NotFoundError('Maintenance task not found.');
      }
      const { status, notes } = req.body as z.infer<
        typeof updateTaskStatusSchema
      >;

      const result = await runInOptionalTransaction(async (session) => {
        const task = await MaintenanceTaskModel.findById(req.params.id).session(
          session ?? null,
        );
        if (!task) throw new NotFoundError('Maintenance task not found.');

        if (status === 'REOPENED' && task.status !== 'RESOLVED') {
          throw new ConflictError(
            `Only RESOLVED tasks can be reopened (current: ${task.status}).`,
          );
        }

        const previousStatus = task.status;
        task.status = status;
        if (notes) task.notes = notes;
        if (status === 'IN_PROGRESS' && !task.startedAt) {
          task.startedAt = new Date();
        }
        if (status === 'REOPENED') {
          task.completedAt = undefined;
          task.rejectionReason = undefined;
        }
        await task.save({ session });

        let edgeBlocked = false;
        let graphVersion = await getCurrentGraphVersion(session);

        if (task.issueId) {
          const issue = await IssueModel.findById(task.issueId).session(
            session ?? null,
          );
          if (issue) {
            if (status === 'IN_PROGRESS') {
              issue.status = 'IN_PROGRESS';
              await issue.save({ session });
            } else if (status === 'ASSIGNED' && issue.status === 'VERIFIED') {
              issue.status = 'ASSIGNED';
              await issue.save({ session });
            } else if (status === 'REOPENED') {
              issue.status = 'IN_PROGRESS';
              issue.resolvedAt = undefined;
              await issue.save({ session });

              // Reopening a resolved task re-establishes its pathway block
              // unless an Admin manual override explicitly says otherwise.
              if (issue.affectedEdgeKey) {
                const edge = await NavigationEdgeModel.findOne({
                  edgeKey: issue.affectedEdgeKey,
                }).session(session ?? null);

                if (edge) {
                  const wasBlocked = edge.isBlocked;
                  if (
                    !edge.activeIssueIds.some(
                      (id) => String(id) === String(issue._id),
                    )
                  ) {
                    edge.activeIssueIds.push(issue._id as mongoose.Types.ObjectId);
                  }
                  edge.isBlocked = edge.manualOverride?.isOverridden
                    ? edge.manualOverride.isBlocked
                    : true;
                  await edge.save({ session });

                  if (!wasBlocked && edge.isBlocked) {
                    edgeBlocked = true;
                    graphVersion = await incrementGraphVersion(session);
                    await AuditLogModel.create(
                      [
                        {
                          action: 'EDGE_BLOCKED',
                          actorId: req.user!._id,
                          actorName: req.user!.name,
                          actorRole: req.user!.role,
                          targetId: edge.edgeKey,
                          summary: `Re-blocked pathway ${edge.edgeKey} after reopening "${task.title}"`,
                        },
                      ],
                      { session },
                    );
                  }
                }
              }
            }
          }
        }

        await AuditLogModel.create(
          [
            {
              action:
                status === 'REOPENED'
                  ? 'TASK_REOPENED'
                  : 'TASK_STATUS_UPDATED',
              actorId: req.user!._id,
              actorName: req.user!.name,
              actorRole: req.user!.role,
              targetId: String(task._id),
              summary: `Updated maintenance task "${task.title}" status from ${previousStatus} to ${status}`,
            },
          ],
          { session },
        );

        return {
          task: serializeMaintenanceTask(task),
          edgeBlocked,
          graphVersion,
        };
      });

      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.post(
  '/maintenance-tasks/:id/completion-report',
  validateBody(completionReportSchema),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        throw new NotFoundError('Maintenance task not found.');
      }
      const body = req.body as z.infer<typeof completionReportSchema>;
      const task = await MaintenanceTaskModel.findById(req.params.id);
      if (!task) throw new NotFoundError('Maintenance task not found.');
      if (
        !['ASSIGNED', 'IN_PROGRESS', 'REOPENED'].includes(task.status)
      ) {
        throw new ConflictError(
          `Completion can only be recorded for assigned or in-progress tasks (current: ${task.status}).`,
        );
      }

      task.completionReport = {
        description: body.description,
        workPerformed: body.workPerformed,
        completedAt: body.completedAt ? new Date(body.completedAt) : new Date(),
        remarks: body.remarks,
        facilityReady: body.facilityReady,
        recordedBy: req.user!._id as mongoose.Types.ObjectId,
      };
      task.status = 'COMPLETION_REPORTED';
      await task.save();

      await AuditLogModel.create({
        action: 'COMPLETION_REPORT_RECORDED',
        actorId: req.user!._id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        targetId: String(task._id),
        summary: `Recorded completion report for "${task.title}" (awaiting Admin approval)`,
      });

      res.status(200).json({ task: serializeMaintenanceTask(task) });
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.post('/maintenance-tasks/:id/approve', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new NotFoundError('Maintenance task not found.');
    }

    const result = await runInOptionalTransaction(async (session) => {
      const task = await MaintenanceTaskModel.findById(req.params.id).session(
        session ?? null,
      );
      if (!task) throw new NotFoundError('Maintenance task not found.');
      if (task.status === 'RESOLVED') {
        throw new ConflictError('Task is already resolved.');
      }
      if (task.status !== 'COMPLETION_REPORTED' || !task.completionReport) {
        throw new ConflictError(
          'Only tasks with a recorded completion report can be approved.',
        );
      }

      const now = new Date();
      task.status = 'RESOLVED';
      task.completedAt = now;
      await task.save({ session });

      let edgeRestored = false;
      let graphVersion = await getCurrentGraphVersion(session);

      if (task.issueId) {
        const issue = await IssueModel.findById(task.issueId).session(
          session ?? null,
        );
        if (issue) {
          issue.status = 'RESOLVED';
          issue.resolvedAt = now;
          issue.resolutionNotes =
            task.completionReport?.workPerformed || task.notes;
          await issue.save({ session });

          if (issue.affectedEdgeKey) {
            const edge = await NavigationEdgeModel.findOne({
              edgeKey: issue.affectedEdgeKey,
            }).session(session ?? null);

            if (edge) {
              const wasBlocked = edge.isBlocked;
              edge.activeIssueIds = edge.activeIssueIds.filter(
                (id) => String(id) !== String(issue._id),
              );

              if (edge.manualOverride?.isOverridden) {
                edge.isBlocked = edge.manualOverride.isBlocked;
              } else {
                edge.isBlocked = edge.activeIssueIds.length > 0;
              }
              await edge.save({ session });

              if (wasBlocked && !edge.isBlocked) {
                edgeRestored = true;
                graphVersion = await incrementGraphVersion(session);
                await AuditLogModel.create(
                  [
                    {
                      action: 'EDGE_RESTORED',
                      actorId: req.user!._id,
                      actorName: req.user!.name,
                      actorRole: req.user!.role,
                      targetId: edge.edgeKey,
                      summary: `Restored pathway ${edge.edgeKey} after Admin approved completion of ${task.title}`,
                    },
                  ],
                  { session },
                );
              }
            }
          }
        }
      }

      await AuditLogModel.create(
        [
          {
            action: 'COMPLETION_APPROVED',
            actorId: req.user!._id,
            actorName: req.user!.name,
            actorRole: req.user!.role,
            targetId: String(task._id),
            summary: `Approved completion and marked "${task.title}" RESOLVED`,
          },
        ],
        { session },
      );

      return {
        task: serializeMaintenanceTask(task),
        edgeRestored,
        graphVersion,
      };
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/maintenance-tasks/:id/reject-completion',
  validateBody(rejectCompletionSchema),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        throw new NotFoundError('Maintenance task not found.');
      }
      const { reason } = req.body as z.infer<typeof rejectCompletionSchema>;
      const task = await MaintenanceTaskModel.findById(req.params.id);
      if (!task) throw new NotFoundError('Maintenance task not found.');
      if (task.status !== 'COMPLETION_REPORTED') {
        throw new ConflictError(
          `Only completion-reported tasks can be rejected (current: ${task.status}).`,
        );
      }

      task.status = 'IN_PROGRESS';
      task.rejectionReason = reason;
      await task.save();

      await AuditLogModel.create({
        action: 'COMPLETION_REJECTED',
        actorId: req.user!._id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        targetId: String(task._id),
        summary: `Rejected completion report for "${task.title}": ${reason}`,
      });

      res.status(200).json({ task: serializeMaintenanceTask(task) });
    } catch (err) {
      next(err);
    }
  },
);
