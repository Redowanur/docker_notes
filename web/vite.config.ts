import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The markdown notes live one directory up (the project root), so the dev
// server must be allowed to read files there.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: { fs: { allow: ['..'] } },
  build: {
    // ~650 KB of course text is bundled on purpose (instant search, works offline)
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        // separate chunks so a note edit doesn't invalidate the cached libraries
        codeSplitting: {
          groups: [
            { name: 'notes', test: /docker-\d{3}-.*\.md/ },
            { name: 'markdown', test: /node_modules[\\/](react-markdown|remark|rehype|micromark|mdast|hast|unified|parse5|lowlight|highlight\.js)/ },
            { name: 'vendor', test: /node_modules/ },
          ],
        },
      },
    },
  },
})
