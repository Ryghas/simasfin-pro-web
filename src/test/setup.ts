import '@testing-library/jest-dom/vitest';
import {cleanup} from '@testing-library/react';
import {afterEach, vi} from 'vitest';

// `server-only` melempar error bila diimpor di luar Server Component; di test kita stub.
vi.mock('server-only', () => ({}));

afterEach(() => {
  cleanup();
});
