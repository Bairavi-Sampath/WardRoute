import { describe, expect, it } from 'vitest';
import type { QrCheckpoint } from '@/types/qr';
import {
  buildCheckpointSheetHtml,
  checkpointQrDataUrl,
} from '../qrSheet';

const checkpoint: QrCheckpoint = {
  id: 'qr-1',
  checkpointId: 'WR-F1-ENTRANCE',
  hospitalId: 'DEMO-HOSPITAL-01',
  floor: 1,
  nodeKey: 'F1-N-ENTRANCE',
  locationName: 'Main Entrance',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('printable QR checkpoint sheets', () => {
  it('generates both a QR preview and an SVG print sheet', async () => {
    const dataUrl = await checkpointQrDataUrl(checkpoint.checkpointId);
    const html = await buildCheckpointSheetHtml(
      [checkpoint, { ...checkpoint, id: 'qr-2', isActive: false }],
      'WardRoute checkpoints',
    );

    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
    expect(html.match(/<svg\b/g)).toHaveLength(2);
    expect(html).toContain('WR-F1-ENTRANCE');
    expect(html).toContain('INACTIVE — DO NOT USE');
  });

  it('escapes titles and checkpoint labels before including them in the sheet', async () => {
    const html = await buildCheckpointSheetHtml(
      [{ ...checkpoint, locationName: '<img src=x onerror=alert(1)>' }],
      '<script>title</script>',
    );

    expect(html).toContain('&lt;script&gt;title&lt;/script&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img src=x onerror=alert(1)>');
  });
});
