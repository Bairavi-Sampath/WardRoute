import type { QrCheckpoint } from '@/types/qr';
import { DEV_HOSPITAL_NODES } from '@/features/navigation/devGraphFixtures';

const FIXED_TIME = '2026-01-01T08:00:00.000Z';

/**
 * Development-only checkpoint records derived from the demo graph.
 * The IDs mirror server/src/scripts/graphSeedData.ts.
 */
export const DEV_QR_CHECKPOINTS: QrCheckpoint[] = DEV_HOSPITAL_NODES.filter(
  (node) => Boolean(node.qrCodeId),
).map((node, index) => ({
  id: `dev-qr-${String(index + 1).padStart(3, '0')}`,
  checkpointId: node.qrCodeId!.toUpperCase(),
  hospitalId: 'DEMO-HOSPITAL-01',
  floor: node.floor,
  nodeKey: node.id,
  locationName: node.name,
  isActive: true,
  label: node.name,
  nodeName: node.name,
  nodeCode: node.code,
  nodeType: node.type,
  createdAt: FIXED_TIME,
  updatedAt: FIXED_TIME,
}));
