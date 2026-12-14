import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { getCurrentGraphVersion } from '../models/GraphState.js';
import { HospitalLocationModel } from '../models/HospitalLocation.js';
import { NavigationEdgeModel } from '../models/NavigationEdge.js';
import { NavigationNodeModel } from '../models/NavigationNode.js';
import { QrCheckpointModel } from '../models/QrCheckpoint.js';
import { calculateHospitalRoute } from '../services/routingService.js';
import { BadRequestError, NotFoundError } from '../utils/errors.js';
import { serializeEdge, serializeNode } from '../utils/serializers.js';

export const navigationRouter = Router();

const routeRequestSchema = z.object({
  fromId: z.string().min(1, 'Origin node ID is required'),
  toId: z.string().min(1, 'Destination node ID is required'),
  accessibleOnly: z.boolean().default(false),
});

navigationRouter.get('/locations', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const floorParam = req.query.floor;
    const accessibleOnly = req.query.accessibleOnly === 'true';
    const includeCorridors = req.query.includeCorridors === 'true';

    const [nodes, locations] = await Promise.all([
      NavigationNodeModel.find(
        includeCorridors ? {} : { type: { $ne: 'CORRIDOR' } },
      ).sort({
        floor: 1,
        name: 1,
      }),
      HospitalLocationModel.find(),
    ]);

    const locByCode = new Map(locations.map((l) => [l.code, l]));
    let items = nodes.map((n) => serializeNode(n, locByCode.get(n.code)));

    if (floorParam && floorParam !== 'ALL') {
      const floorNum = Number(floorParam);
      if ([1, 2, 3].includes(floorNum)) {
        items = items.filter((i) => i.floor === floorNum);
      }
    }

    if (accessibleOnly) {
      items = items.filter((i) => i.isAccessible);
    }

    if (q) {
      const lower = q.toLowerCase();
      items = items.filter(
        (i) =>
          i.name.toLowerCase().includes(lower) ||
          i.code.toLowerCase().includes(lower) ||
          i.department?.toLowerCase().includes(lower),
      );
    }

    res.status(200).json({ items });
  } catch (err) {
    next(err);
  }
});

// Must come BEFORE /locations/:id
navigationRouter.get('/locations/qr/:code', async (req, res, next) => {
  try {
    const raw = req.params.code.trim().toUpperCase();
    const checkpoint = await QrCheckpointModel.findOne({ checkpointId: raw });

    if (checkpoint) {
      if (!checkpoint.isActive) {
        res.status(410).json({
          error: {
            code: 'QR_CHECKPOINT_INACTIVE',
            message:
              'This QR checkpoint has been deactivated. Please scan another WardRoute sign or ask at Reception.',
          },
        });
        return;
      }

      const node = await NavigationNodeModel.findOne({
        nodeKey: checkpoint.nodeKey,
      });
      if (!node) {
        throw new NotFoundError(
          'This QR checkpoint is not linked to a valid navigation node.',
        );
      }
      const loc = await HospitalLocationModel.findOne({ code: node.code });
      res.status(200).json({
        node: serializeNode(node, loc),
        checkpoint: {
          checkpointId: checkpoint.checkpointId,
          hospitalId: checkpoint.hospitalId,
          floor: checkpoint.floor,
          nodeKey: checkpoint.nodeKey,
          locationName: checkpoint.locationName,
          isActive: checkpoint.isActive,
        },
      });
      return;
    }

    // Backward compatibility for older wall signs issued before checkpoints
    // became independently managed records.
    const node = await NavigationNodeModel.findOne({
      $or: [{ qrCodeId: raw }, { code: raw }, { nodeKey: raw }],
    });
    if (!node) {
      throw new NotFoundError(
        `No hospital location matches QR code "${req.params.code}".`,
      );
    }
    const loc = await HospitalLocationModel.findOne({ code: node.code });
    res.status(200).json({
      node: serializeNode(node, loc),
      checkpoint: undefined,
    });
  } catch (err) {
    next(err);
  }
});

// Public checkpoint validation used by the scanner. The payload is only an
// identifier; the server resolves the floor, node and location name.
navigationRouter.get('/qr-checkpoints/:checkpointId', async (req, res, next) => {
  try {
    const raw = req.params.checkpointId.trim().toUpperCase();
    const checkpoint = await QrCheckpointModel.findOne({ checkpointId: raw });
    if (!checkpoint) {
      throw new NotFoundError(
        `No active WardRoute checkpoint matches "${req.params.checkpointId}".`,
      );
    }
    if (!checkpoint.isActive) {
      res.status(410).json({
        error: {
          code: 'QR_CHECKPOINT_INACTIVE',
          message:
            'This QR checkpoint has been deactivated. Please scan another WardRoute sign or ask at Reception.',
        },
      });
      return;
    }
    const node = await NavigationNodeModel.findOne({
      nodeKey: checkpoint.nodeKey,
    });
    if (!node) {
      throw new NotFoundError(
        'This QR checkpoint is not linked to a valid navigation node.',
      );
    }
    const loc = await HospitalLocationModel.findOne({ code: node.code });
    res.status(200).json({
      checkpoint: {
        checkpointId: checkpoint.checkpointId,
        hospitalId: checkpoint.hospitalId,
        floor: checkpoint.floor,
        nodeKey: checkpoint.nodeKey,
        locationName: checkpoint.locationName,
        isActive: checkpoint.isActive,
      },
      node: serializeNode(node, loc),
    });
  } catch (err) {
    next(err);
  }
});

navigationRouter.get('/locations/:id', async (req, res, next) => {
  try {
    const node = await NavigationNodeModel.findOne({
      $or: [{ nodeKey: req.params.id }, { code: req.params.id }],
    });
    if (!node) {
      throw new NotFoundError('Hospital location not found.');
    }
    const loc = await HospitalLocationModel.findOne({ code: node.code });
    res.status(200).json({ node: serializeNode(node, loc) });
  } catch (err) {
    next(err);
  }
});

navigationRouter.get('/map/floors/:floorId', async (req, res, next) => {
  try {
    const floor = Number(req.params.floorId);
    if (![1, 2, 3].includes(floor)) {
      throw new BadRequestError('Floor ID must be 1, 2, or 3.');
    }

    const [graphVersion, nodes, edges, locations] = await Promise.all([
      getCurrentGraphVersion(),
      NavigationNodeModel.find({ floor }),
      NavigationEdgeModel.find({ floor }),
      HospitalLocationModel.find({ floor }),
    ]);

    const locByCode = new Map(locations.map((l) => [l.code, l]));
    res.status(200).json({
      graphVersion,
      updatedAt: new Date().toISOString(),
      nodes: nodes.map((n) => serializeNode(n, locByCode.get(n.code))),
      edges: edges.map(serializeEdge),
    });
  } catch (err) {
    next(err);
  }
});

navigationRouter.get('/navigation/blocked-edges', async (_req, res, next) => {
  try {
    const [graphVersion, blocked] = await Promise.all([
      getCurrentGraphVersion(),
      NavigationEdgeModel.find({ isBlocked: true }),
    ]);
    res.status(200).json({
      graphVersion,
      blockedEdges: blocked.map(serializeEdge),
    });
  } catch (err) {
    next(err);
  }
});

navigationRouter.post(
  '/navigation/route',
  validateBody(routeRequestSchema),
  async (req, res, next) => {
    try {
      const body = req.body as z.infer<typeof routeRequestSchema>;
      const result = await calculateHospitalRoute(body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);
