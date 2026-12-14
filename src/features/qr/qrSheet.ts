import QRCode from 'qrcode';
import type { QrCheckpoint } from '@/types/qr';

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function checkpointQrDataUrl(checkpointId: string) {
  return QRCode.toDataURL(checkpointId, {
    margin: 4,
    width: 220,
    errorCorrectionLevel: 'M',
    color: { dark: '#12312B', light: '#FFFFFF' },
  });
}

export async function buildCheckpointSheetHtml(
  checkpoints: QrCheckpoint[],
  title: string,
) {
  const cards = await Promise.all(
    checkpoints.map(async (checkpoint) => {
      const svg = await QRCode.toString(checkpoint.checkpointId, {
        type: 'svg',
        margin: 4,
        width: 170,
        errorCorrectionLevel: 'M',
        color: { dark: '#12312B', light: '#FFFFFF' },
      });
      return `
        <article class="card ${checkpoint.isActive ? '' : 'inactive'}">
          <div class="qr">${svg}</div>
          <h2>${escapeHtml(checkpoint.locationName)}</h2>
          <p class="meta">Floor ${checkpoint.floor} · ${escapeHtml(checkpoint.nodeKey)}</p>
          <p class="code">${escapeHtml(checkpoint.checkpointId)}</p>
          <p class="status">${checkpoint.isActive ? 'ACTIVE' : 'INACTIVE — DO NOT USE'}</p>
        </article>
      `;
    }),
  );

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; margin: 24px; color: #12312B; background: #fff; }
    header { border-bottom: 2px solid #12312B; margin-bottom: 18px; padding-bottom: 10px; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    .note { font-size: 11px; color: #5B6B65; margin: 0; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .card { border: 1.5px solid #C9D6D0; border-radius: 12px; padding: 12px; break-inside: avoid; page-break-inside: avoid; }
    .card.inactive { opacity: 0.45; border-style: dashed; }
    .qr { width: 170px; height: 170px; margin: 0 auto 8px; }
    .qr svg { width: 100%; height: 100%; }
    h2 { font-size: 14px; margin: 0 0 4px; text-align: center; }
    .meta { font-size: 10px; color: #5B6B65; text-align: center; margin: 0 0 6px; }
    .code { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 11px; font-weight: 700; text-align: center; margin: 0; }
    .status { font-size: 9px; letter-spacing: 0.12em; font-weight: 800; text-align: center; margin: 7px 0 0; color: #0F5C4C; }
    .card.inactive .status { color: #A83226; }
    @media print { body { margin: 10mm; } .grid { gap: 8mm; } }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(title)}</h1>
    <p class="note">WARDROUTE DEMO HOSPITAL — sample checkpoint sheet. Not a real hospital. Scan codes resolve server-side to validated navigation nodes.</p>
  </header>
  <main class="grid">${cards.join('')}</main>
</body>
</html>`;
}

export async function downloadCheckpointSheet(
  checkpoints: QrCheckpoint[],
  title: string,
) {
  const html = await buildCheckpointSheetHtml(checkpoints, title);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `wardroute-qr-checkpoints-${new Date()
    .toISOString()
    .slice(0, 10)}.html`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
