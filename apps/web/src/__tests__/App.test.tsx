import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import * as apiClient from '../api/client';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof apiClient>('../api/client');
  return {
    ...actual,
    fetchHealth: vi.fn(),
    fetchMedia: vi.fn(),
    fetchMediaById: vi.fn(),
  };
});

describe('DStream Frontend Web Application Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1 & 2. should render Home page header and loading state initially', async () => {
    vi.mocked(apiClient.fetchHealth).mockReturnValue(new Promise(() => {}));
    vi.mocked(apiClient.fetchMedia).mockReturnValue(new Promise(() => {}));

    render(<App />);

    expect(screen.getByText('DStream')).toBeInTheDocument();
    expect(screen.getByText('Loading your library...')).toBeInTheDocument();
  });

  it('3. should render empty library state when no media items exist', async () => {
    vi.mocked(apiClient.fetchHealth).mockResolvedValue({
      status: 'ok',
      service: 'dstream-server',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
    });
    vi.mocked(apiClient.fetchMedia).mockResolvedValue({
      items: [],
      count: 0,
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('No videos found')).toBeInTheDocument();
      expect(screen.getByText('Server Online')).toBeInTheDocument();
    });
  });

  it('4 & 9. should render media items in grid and verify NO absolute filesystem paths are exposed', async () => {
    vi.mocked(apiClient.fetchHealth).mockResolvedValue({
      status: 'ok',
      service: 'dstream-server',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
    });
    vi.mocked(apiClient.fetchMedia).mockResolvedValue({
      items: [
        {
          id: 'test-id-123',
          name: 'Interstellar.mp4',
          extension: '.mp4',
          relativePath: 'Movies/Interstellar.mp4',
          size: 1048576,
          modifiedAt: new Date().toISOString(),
          type: 'video',
        },
      ],
      count: 1,
    });

    const { container } = render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Interstellar.mp4')).toBeInTheDocument();
      expect(screen.getByText('1 MB')).toBeInTheDocument();
      expect(screen.getByText('.MP4')).toBeInTheDocument();
    });

    expect(container.innerHTML).not.toContain('D:\\');
    expect(container.innerHTML).not.toContain('/home/');
    expect(container.innerHTML).not.toContain('DStream\\Media');
  });

  it('5. should render API error state when fetch fails', async () => {
    vi.mocked(apiClient.fetchHealth).mockRejectedValue(new Error('Network error'));
    vi.mocked(apiClient.fetchMedia).mockRejectedValue(new Error('Unable to load media library'));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Unable to load your library')).toBeInTheDocument();
      expect(screen.getByText('Server Offline')).toBeInTheDocument();
    });
  });

  it('6, 7, 8. should navigate from media card to player page and render video stream URL generated from media ID only', async () => {
    vi.mocked(apiClient.fetchHealth).mockResolvedValue({
      status: 'ok',
      service: 'dstream-server',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
    });

    const mockItem = {
      id: 'test-media-id-999',
      name: 'SampleVideo.mkv',
      extension: '.mkv',
      relativePath: 'SampleVideo.mkv',
      size: 2048000,
      modifiedAt: new Date().toISOString(),
      type: 'video' as const,
    };

    vi.mocked(apiClient.fetchMedia).mockResolvedValue({
      items: [mockItem],
      count: 1,
    });

    vi.mocked(apiClient.fetchMediaById).mockResolvedValue(mockItem);

    const { container } = render(<App />);

    await waitFor(() => {
      expect(screen.getByText('SampleVideo.mkv')).toBeInTheDocument();
    });

    const card = screen.getByRole('button', { name: /SampleVideo\.mkv/i });
    fireEvent.click(card);

    await waitFor(() => {
      expect(screen.getByText('Back to Library')).toBeInTheDocument();
      expect(container.querySelector('video')).toBeInTheDocument();
    });

    const videoElement = container.querySelector('video');
    expect(videoElement?.getAttribute('src')).toBe('/api/media/test-media-id-999/stream');
  });
});
