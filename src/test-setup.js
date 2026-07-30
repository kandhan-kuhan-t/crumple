import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

globalThis.requestAnimationFrame = (callback) => {
  callback();
  return 1;
};

afterEach(() => cleanup());
