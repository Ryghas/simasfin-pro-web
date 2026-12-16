import {connection} from 'next/server';

import {getBackendHealth} from '@/features/health/queries';

// Dipakai load balancer / uptime monitor. Aplikasi dianggap sehat selama proses Next.js hidup;
// status backend dilaporkan terpisah supaya web tidak ikut di-restart saat backend gangguan.
export async function GET() {
  await connection();
  const backend = await getBackendHealth();

  return Response.json(
    {
      status: 'ok',
      service: 'simasfin-pro-web',
      timestamp: new Date().toISOString(),
      backend,
    },
    {headers: {'Cache-Control': 'no-store'}},
  );
}
