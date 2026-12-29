import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const isLocal = (url) => !url || /localhost|127\.0\.0\.1/.test(url);

/** Canonical, Open Graph, robots.txt, dan sitemap.xml butuh alamat absolut dari VITE_LANDING_URL. */
function seo(siteUrl) {
  const site = (siteUrl || '').replace(/\/+$/, '');
  const ready = !isLocal(site);

  return {
    name: 'maccalos-seo',
    transformIndexHtml() {
      if (!ready) return [];
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: `${site}/` }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:url', content: `${site}/` }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:image', content: `${site}/og-image.jpg` }, injectTo: 'head' },
      ];
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n${ready ? `\nSitemap: ${site}/sitemap.xml\n` : ''}`,
      });
      if (!ready) return;
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site}/</loc></url>\n</urlset>\n`,
      });
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  if (command === 'build') {
    for (const key of ['VITE_API_URL', 'VITE_APP_URL', 'VITE_LANDING_URL']) {
      if (isLocal(env[key])) {
        console.warn(`\n⚠️  ${key} belum menunjuk ke domain publik. Hasil build ini tidak siap untuk production.`);
      }
    }
  }

  return {
    plugins: [react(), tailwindcss(), seo(env.VITE_LANDING_URL)],
    server: {
      port: 5174,
    },
  };
});
