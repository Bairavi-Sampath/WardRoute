import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { navigationService } from '@/features/navigation/navigationService';
import type { GraphNode } from '@/types/graph';
import { LocationSearchPage } from '../LocationSearchPage';

const entrance: GraphNode = {
  id: 'F1-N-ENTRANCE',
  floor: 1,
  name: 'Main Entrance',
  code: 'F1-ENT',
  type: 'ENTRANCE',
  x: 90,
  y: 310,
  isAccessible: true,
};

function renderSearchPage(initialEntry = '/search') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <LocationSearchPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('LocationSearchPage', () => {
  it('offers a result as the starting location when start selection is active', async () => {
    vi.spyOn(navigationService, 'getLocations').mockResolvedValue([entrance]);

    renderSearchPage('/search?selectStart=true');

    expect(
      await screen.findByRole('heading', { name: 'Choose where you are' }),
    ).toBeInTheDocument();
    const startButton = await screen.findByRole('button', { name: 'Start here' });
    expect(
      startButton.closest('a'),
    ).toHaveAttribute('href', '/navigate?from=F1-N-ENTRANCE');
  });

  it('debounces directory search and shows the empty state when no results match', async () => {
    const getLocations = vi
      .spyOn(navigationService, 'getLocations')
      .mockResolvedValue([]);

    renderSearchPage();
    fireEvent.change(screen.getByLabelText('Search hospital locations'), {
      target: { value: 'no matching ward' },
    });

    expect(await screen.findByText('No matching locations')).toBeInTheDocument();
    await waitFor(() => {
      expect(getLocations).toHaveBeenLastCalledWith({
        q: 'no matching ward',
        floor: 'ALL',
        accessibleOnly: false,
      });
    });
  });

  it('shows a clear error state when the directory request fails', async () => {
    vi.spyOn(navigationService, 'getLocations').mockRejectedValue(
      new Error('Internal endpoint detail'),
    );

    renderSearchPage();

    expect(
      await screen.findByText('Directory unavailable'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Internal endpoint detail')).not.toBeInTheDocument();
  });
});
