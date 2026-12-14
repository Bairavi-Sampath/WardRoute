import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';
import { AuditLogModel } from '../models/AuditLog.js';
import { IssueModel } from '../models/Issue.js';
import { NavigationEdgeModel } from '../models/NavigationEdge.js';
import { NavigationNodeModel } from '../models/NavigationNode.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../utils/errors.js';
import { serializeIssue } from '../utils/serializers.js';

export const issuesRouter = Router();

const createIssueSchema = z.object({
  title: z.string().trim().min(5).max(140),
  description: z.string().trim().min(10),
  category: z.enum([
    'BLOCKED_CORRIDOR',
    'ELEVATOR_OUTAGE',
    'SPILL_HAZARD',
    'STRUCTURAL_DAMAGE',
    'LIGHTING_SIGNAGE',
    'OTHER',
  ]),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  nodeId: z.string().trim().min(1),
  affectedEdgeId: z.string().trim().optional(),
  blocksPathway: z.preprocess(
    (v) => v === 'true' || v === true,
    z.boolean(),
  ),
});

issuesRouter.get(
  '/duplicates',
  authenticate,
  authorizeRoles('DOCTOR', 'STAFF', 'ADMIN'),
  async (req, res, next) => {
    try {
      const nodeId = typeof req.query.nodeId === 'string' ? req.query.nodeId : '';
      const edgeId = typeof req.query.edgeId === 'string' ? req.query.edgeId : '';

      if (!nodeId) {
        res.status(200).json({ duplicates: [] });
        return;
      }

      const orConditions: Array<Record<string, unknown>> = [{ nodeKey: nodeId }];
      if (edgeId) {
        orConditions.push({ affectedEdgeKey: edgeId });
      }

      const docs = await IssueModel.find({
        status: { $nin: ['RESOLVED', 'REJECTED'] },
        $or: orConditions,
      })
        .populate('reportedBy', 'name role')
        .populate('assignedTo', 'name')
        .sort({ createdAt: -1 })
        .limit(5);

      res.status(200).json({
        duplicates: docs.map((d) => serializeIssue(d)),
      });
    } catch (err) {
      next(err);
    }
  },
);

issuesRouter.post(
  '/',
  authenticate,
  authorizeRoles('DOCTOR', 'STAFF'),
  imageUpload.array('photos', 3),
  validateBody(createIssueSchema),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof createIssueSchema>;
      const node = await NavigationNodeModel.findOne({ nodeKey: body.nodeId });
      if (!node) {
        throw new BadRequestError('Selected hospital location does not exist.');
      }

      if (body.affectedEdgeId) {
        const edge = await NavigationEdgeModel.findOne({
          edgeKey: body.affectedEdgeId,
        });
        if (!edge) {
          throw new BadRequestError('Selected pathway edge does not exist.');
        }
      }

      const existingDuplicates = await IssueModel.find({
        status: { $nin: ['RESOLVED', 'REJECTED'] },
        $or: [
          { nodeKey: node.nodeKey },
          ...(body.affectedEdgeId
            ? [{ affectedEdgeKey: body.affectedEdgeId }]
            : []),
        ],
      })
        .populate('reportedBy', 'name role')
        .limit(5);

      const files = (req.files as Express.Multer.File[] | undefined) ?? [];
      const reporterEvidenceUrls = files.map((f) => `/uploads/${f.filename}`);

      const issue = await IssueModel.create({
        title: body.title,
        description: body.description,
        category: body.category,
        severity: body.severity,
        status: 'PENDING',
        floor: node.floor,
        nodeKey: node.nodeKey,
        nodeName: node.name,
        affectedEdgeKey: body.affectedEdgeId || undefined,
        blocksPathway: body.blocksPathway,
        reportedBy: req.user!._id,
        reporterEvidenceUrls,
        resolutionEvidenceUrls: [],
      });

      await AuditLogModel.create({
        action: 'ISSUE_CREATED',
        actorId: req.user!._id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        targetId: String(issue._id),
        summary: `Reported ${issue.severity} ${issue.category} at ${issue.nodeName}`,
      });

      res.status(201).json({
        issue: serializeIssue(issue, {
          reporter: {
            _id: req.user!._id,
            name: req.user!.name,
            role: req.user!.role,
          },
          assignee: null,
        }),
        potentialDuplicates: existingDuplicates.map((d) => serializeIssue(d)),
      });
    } catch (err) {
      next(err);
    }
  },
);

issuesRouter.get(
  '/mine',
  authenticate,
  authorizeRoles('DOCTOR', 'STAFF'),
  async (req, res, next) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize) || 10));

      const filter = { reportedBy: req.user!._id };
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
  },
);

issuesRouter.get(
  '/:id',
  authenticate,
  authorizeRoles('DOCTOR', 'STAFF', 'ADMIN'),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        throw new NotFoundError('Issue report not found.');
      }

      const issue = await IssueModel.findById(req.params.id)
        .populate('reportedBy', 'name role')
        .populate('assignedTo', 'name');

      if (!issue) {
        throw new NotFoundError('Issue report not found.');
      }

      if (
        (req.user!.role === 'DOCTOR' || req.user!.role === 'STAFF') &&
        String((issue.reportedBy as unknown as { _id: unknown })._id) !==
          String(req.user!._id)
      ) {
        throw new ForbiddenError('You can only view your own submitted reports.');
      }

      res.status(200).json({ issue: serializeIssue(issue) });
    } catch (err) {
      next(err);
    }
  },
);
