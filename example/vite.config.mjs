import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import pack from '../package.json' with { type: 'json' };

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  define: {
    __DEV__: JSON.stringify(mode !== 'production'),
    global: 'globalThis',
  },
  resolve: {
    alias: {
      [pack.name]: path.resolve(import.meta.dirname, '../index.js'),
      'react-native': 'react-native-web',
    },
    dedupe: ['react', 'react-dom', 'react-native-web'],
  },
  optimizeDeps: {
    include: [pack.name],
  },
}));
