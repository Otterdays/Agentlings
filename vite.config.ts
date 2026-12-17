import { defineConfig } from 'vite';

// Two pages: the room, and the pose sheet every design is checked on.
export default defineConfig({ build: { rollupOptions: { input: ['index.html', 'sheet.html'] } } });
