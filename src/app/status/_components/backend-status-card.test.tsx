import {render, screen} from '@testing-library/react';
import {describe, expect, it} from 'vitest';

import {BackendStatusCard} from './backend-status-card';

describe('BackendStatusCard', () => {
  it('menampilkan peringatan dan daftar masalah bila belum dikonfigurasi', () => {
    render(
      <BackendStatusCard
        health={{
          state: 'unconfigured',
          issues: ['API_BASE_URL belum diisi di .env.local'],
        }}
      />,
    );

    expect(screen.getByTestId('status_alert_backend_unconfigured')).toHaveRole(
      'alert',
    );
    expect(
      screen.getByText('API_BASE_URL belum diisi di .env.local'),
    ).toBeInTheDocument();
  });

  it('menampilkan pesan error dan kode saat backend mati', () => {
    render(
      <BackendStatusCard
        health={{
          state: 'down',
          url: 'https://api.example.com/health',
          code: 'HTTP_ERROR',
          status: 503,
          message: 'Server membalas status 503',
          latencyMs: 12,
        }}
      />,
    );

    expect(screen.getByTestId('status_alert_backend_down')).toHaveTextContent(
      'Server membalas status 503',
    );
    expect(screen.getByText('HTTP_ERROR (503)')).toBeInTheDocument();
  });

  it('menampilkan latensi saat backend hidup', () => {
    render(
      <BackendStatusCard
        health={{
          state: 'up',
          url: 'https://api.example.com/health',
          status: 200,
          latencyMs: 42,
        }}
      />,
    );

    expect(screen.getByTestId('status_card_backend_up')).toHaveTextContent(
      'Waktu respons 42 ms',
    );
  });
});
