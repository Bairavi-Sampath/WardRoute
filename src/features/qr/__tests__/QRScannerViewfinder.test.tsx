import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QRScannerViewfinder } from '../QRScannerViewfinder';

const { startMock, stopMock, clearMock } = vi.hoisted(() => ({
  startMock: vi.fn(),
  stopMock: vi.fn().mockResolvedValue(undefined),
  clearMock: vi.fn(),
}));

vi.mock('html5-qrcode', () => ({
  Html5Qrcode: vi.fn().mockImplementation(() => ({
    start: startMock,
    stop: stopMock,
    clear: clearMock,
    isScanning: false,
  })),
}));

afterEach(() => {
  vi.clearAllMocks();
});

describe('QRScannerViewfinder', () => {
  it('keeps manual entry available when camera permission is denied', async () => {
    const permissionError = new Error('Permission denied');
    permissionError.name = 'NotAllowedError';
    startMock.mockRejectedValueOnce(permissionError);
    const onDetected = vi.fn();

    render(<QRScannerViewfinder onDetected={onDetected} />);

    fireEvent.click(screen.getByRole('button', { name: 'Enable camera' }));
    expect(
      await screen.findByText(/Camera permission was denied/),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Manual QR code entry'), {
      target: { value: ' WR-F1-ENTRANCE ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Identify location' }));

    expect(onDetected).toHaveBeenCalledTimes(1);
    expect(onDetected).toHaveBeenCalledWith('WR-F1-ENTRANCE');
  });

  it('ignores repeated manual submissions for the same in-flight scan', () => {
    const onDetected = vi.fn();

    render(<QRScannerViewfinder onDetected={onDetected} />);
    fireEvent.change(screen.getByLabelText('Manual QR code entry'), {
      target: { value: 'F1-ER' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Identify location' }));
    fireEvent.click(screen.getByRole('button', { name: 'Identify location' }));

    expect(onDetected).toHaveBeenCalledTimes(1);
    expect(onDetected).toHaveBeenCalledWith('F1-ER');
  });
});
