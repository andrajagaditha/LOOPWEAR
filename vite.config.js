import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Saat `npm run dev`, folder /api dijalankan lewat Vite (tanpa perlu `vercel dev`).
// Di produksi (Vercel), folder /api otomatis menjadi Serverless Functions.
function localApi(env) {
  return {
    name: 'local-api',
    configureServer(server) {
      for (const [k, v] of Object.entries(env)) {
        if (process.env[k] === undefined) process.env[k] = v;
      }

      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) return next();

        const name = req.url.split('?')[0].slice('/api/'.length).replace(/\/$/, '');
        if (!/^[a-z0-9-]+$/.test(name)) return next();

        try {
          let raw = '';
          for await (const chunk of req) raw += chunk;
          try {
            req.body = raw ? JSON.parse(raw) : {};
          } catch {
            req.body = {};
          }

          const mod = await server.ssrLoadModule(`/api/${name}.js`);
          await mod.default(req, res);
        } catch (err) {
          console.error(`[api/${name}]`, err);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err.message || 'Server error' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return { plugins: [react(), localApi(env)] };
});
