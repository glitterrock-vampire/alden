import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { readdir } from 'node:fs/promises'
import path from 'path'
import spotifyNowPlaying from './api/spotify-now-playing.js'

const PHOTO_STUDIO_IMAGES_ID = 'virtual:photo-studio-images'
const RESOLVED_PHOTO_STUDIO_IMAGES_ID = `\0${PHOTO_STUDIO_IMAGES_ID}`
const PHOTO_STUDIO_IMAGES_DIR = path.resolve(__dirname, 'public/images/photo-studio')
const PHOTO_EXTENSIONS = new Set(['.avif', '.jpeg', '.jpg', '.png', '.webp'])

function photoStudioImagesPlugin() {
  async function getImagesByFolder() {
    const folders = await readdir(PHOTO_STUDIO_IMAGES_DIR, { withFileTypes: true })
    const imagesByFolder = {}

    for (const folder of folders.filter((entry) => entry.isDirectory())) {
      const files = await readdir(path.join(PHOTO_STUDIO_IMAGES_DIR, folder.name), { withFileTypes: true })
      imagesByFolder[folder.name] = files
        .filter((file) => file.isFile() && PHOTO_EXTENSIONS.has(path.extname(file.name).toLowerCase()))
        .map((file) => `images/photo-studio/${encodeURIComponent(folder.name)}/${encodeURIComponent(file.name)}`)
        .sort((a, b) => a.localeCompare(b))
    }

    return imagesByFolder
  }

  return {
    name: 'photo-studio-images',
    resolveId(id) {
      if (id === PHOTO_STUDIO_IMAGES_ID) return RESOLVED_PHOTO_STUDIO_IMAGES_ID
      return undefined
    },
    async load(id) {
      if (id !== RESOLVED_PHOTO_STUDIO_IMAGES_ID) return undefined
      return `export default ${JSON.stringify(await getImagesByFolder())}`
    },
    configureServer(server) {
      server.watcher.add(PHOTO_STUDIO_IMAGES_DIR)

      const refreshGallery = (file) => {
        const relativePath = path.relative(PHOTO_STUDIO_IMAGES_DIR, file)
        const isDirectImage = relativePath.split(path.sep).length === 2
        if (!isDirectImage || !PHOTO_EXTENSIONS.has(path.extname(file).toLowerCase())) return

        const module = server.moduleGraph.getModuleById(RESOLVED_PHOTO_STUDIO_IMAGES_ID)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload', path: '*' })
      }

      server.watcher.on('add', refreshGallery)
      server.watcher.on('change', refreshGallery)
      server.watcher.on('unlink', refreshGallery)
    },
  }
}

function spotifyApiDevPlugin(env) {
  let lastSpotifyErrorLogAt = 0;

  return {
    name: 'spotify-api-dev',
    configureServer(server) {
      server.middlewares.use('/api/spotify-now-playing', async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        for (const key of ['SPOTIFY_CLIENT_ID', 'SPOTIFY_CLIENT_SECRET', 'SPOTIFY_REFRESH_TOKEN']) {
          process.env[key] = env[key] || process.env[key];
        }

        const response = {
          setHeader(key, value) {
            res.setHeader(key, value);
          },
          status(code) {
            res.statusCode = code;
            return this;
          },
          json(body) {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(body));
            return this;
          },
        };

        try {
          await spotifyNowPlaying(req, response);
        } catch (error) {
          const now = Date.now();
          if (now - lastSpotifyErrorLogAt >= 60_000) {
            console.error('Spotify middleware error:', error.message);
            lastSpotifyErrorLogAt = now;
          }
          res.statusCode = 503;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Spotify service unavailable' }));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    logLevel: 'error', // Suppress warnings, only show errors
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    plugins: [
      react(),
      spotifyApiDevPlugin(env),
      photoStudioImagesPlugin(),
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;

            if (id.includes('/three/')) return 'three-core';
            if (id.includes('/@react-three/fiber/') || id.includes('/@react-three/drei/')) return 'r3f';
            if (id.includes('/gsap/') || id.includes('/@gsap/react/')) return 'gsap';
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/react-router-dom/')) {
              return 'vendor';
            }

            return undefined;
          },
        },
      },
    },
  };
});
