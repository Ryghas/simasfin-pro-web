import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  // Build mandiri untuk image Docker / server internal (tanpa node_modules penuh).
  output: 'standalone',
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
