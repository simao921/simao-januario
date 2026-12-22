import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Pede o motor 3D e a letra logo com a página, em vez de esperar que o primeiro ficheiro corra.
const early = {
  name: 'early',
  transformIndexHtml: {
    order: 'post',
    handler: (html, { bundle }) =>
      Object.keys(bundle ?? {}).flatMap((file) => {
        const link = { tag: 'link', injectTo: 'head-prepend' }
        if (/engine-.*\.js$/.test(file)) return { ...link, attrs: { rel: 'modulepreload', crossorigin: true, href: `./${file}` } }
        if (/archivo-latin-wdth.*woff2$/.test(file)) return { ...link, attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: true, href: `./${file}` } }
        return []
      }),
  },
}

export default defineConfig({ base: './', plugins: [react(), early], build: { chunkSizeWarningLimit: 800 } })
