import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds ONE self-contained html file (Demo Mode, hash routing) that opens by double-click.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
  build: { outDir: process.env.ART ? 'dist-art' : 'dist-single', emptyOutDir: true },
  define: { 'import.meta.env.VITE_HASH': '"1"', 'import.meta.env.VITE_MEMORY': process.env.ART ? '"1"' : 'undefined', 'import.meta.env.VITE_SUPABASE_URL': '""', 'import.meta.env.VITE_SUPABASE_ANON_KEY': '""' },
});
