import express from 'express';
import compression from 'compression';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Enable Gzip/Deflate compression for fast loading and reduced transfer sizes
app.use(compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) return false;
    return compression.filter(req, res);
  },
  level: 6
}));

// CDN and Browser Caching Headers Middleware
app.use((req, res, next) => {
  const normalizedPath = req.path.replace(/\/+$/, '') || '/';
  // Service worker & manifest must always revalidate cleanly for offline update safety
  if (
    normalizedPath === '/sw.js' ||
    normalizedPath === '/dev-sw.js' ||
    normalizedPath === '/registerSW.js' ||
    normalizedPath.startsWith('/workbox-') ||
    normalizedPath === '/manifest.webmanifest'
  ) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  } else if (
    normalizedPath === '/sitemap.xml' ||
    normalizedPath === '/robots.txt' ||
    normalizedPath === '/llms.txt' ||
    normalizedPath === '/site.webmanifest'
  ) {
    res.setHeader('Cache-Control', 'public, max-age=3600');
  } else if (
    normalizedPath === '/og-image.png' ||
    normalizedPath === '/favicon.ico' ||
    normalizedPath === '/favicon.svg' ||
    normalizedPath === '/favicon-16x16.png' ||
    normalizedPath === '/favicon-32x32.png' ||
    normalizedPath === '/apple-touch-icon.png' ||
    normalizedPath === '/android-chrome-192x192.png' ||
    normalizedPath === '/android-chrome-512x512.png'
  ) {
    res.setHeader('Cache-Control', 'public, max-age=86400');
  } else if (normalizedPath.startsWith('/assets/') || normalizedPath.match(/\.(js|css|png|jpg|jpeg|webp|svg|ico|woff2?)$/)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else {
    // HTML pages must never be cached with long max-age to ensure users see newly published updates immediately!
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  next();
});

// Support large base64 image uploads from mobile and high-res cameras
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

const DEFAULT_SITEMAP_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
>
  <url>
    <loc>https://agrovision-a.vercel.app/</loc>
    <lastmod>2026-11-30</lastmod>
    <image:image>
      <image:loc>https://agrovision-a.vercel.app/og-image.png</image:loc>
      <image:title>AgroVision AI — AI-Powered Tomato Leaf Disease Detection</image:title>
    </image:image>
  </url>
</urlset>
`;

const DEFAULT_ROBOTS_TXT = `User-agent: *
Allow: /
Disallow: /api/

Sitemap: https://agrovision-a.vercel.app/sitemap.xml
`;

function resolveStaticSeoPath(filename: string): string | null {
  const candidates = [
    path.resolve(__dirname, 'public', filename),
    path.resolve(__dirname, 'dist', filename),
    path.resolve(__dirname, 'docs', filename)
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function resolveStaticSeoFile(filename: string): string | null {
  const foundPath = resolveStaticSeoPath(filename);
  return foundPath ? fs.readFileSync(foundPath, 'utf8') : null;
}

// Dedicated SEO Routes for Sitemap, Robots, LLMs guide & Static Icons (never falls through to SPA HTML)
app.get(['/sitemap.xml', '/sitemap.xml/'], (_req, res) => {
  const xml = resolveStaticSeoFile('sitemap.xml') ?? DEFAULT_SITEMAP_XML;
  res.status(200);
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(xml);
});

app.get(['/robots.txt', '/robots.txt/'], (_req, res) => {
  const txt = resolveStaticSeoFile('robots.txt') ?? DEFAULT_ROBOTS_TXT;
  res.status(200);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(txt);
});

app.get(['/llms.txt', '/llms.txt/'], (_req, res) => {
  const llms = resolveStaticSeoFile('llms.txt');
  if (!llms) {
    return res.status(404).type('text/plain').send('Not found');
  }
  res.status(200);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(llms);
});

app.get(['/site.webmanifest', '/site.webmanifest/'], (_req, res) => {
  const manifest = resolveStaticSeoFile('site.webmanifest');
  if (!manifest) {
    return res.status(404).type('application/json').send('{}');
  }
  res.status(200);
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(manifest);
});

const STATIC_IMAGE_ASSETS: Array<{ route: string; file: string; contentType: string }> = [
  { route: '/og-image.png', file: 'og-image.png', contentType: 'image/png' },
  { route: '/favicon.ico', file: 'favicon.ico', contentType: 'image/x-icon' },
  { route: '/favicon.svg', file: 'favicon.svg', contentType: 'image/svg+xml; charset=utf-8' },
  { route: '/favicon-16x16.png', file: 'favicon-16x16.png', contentType: 'image/png' },
  { route: '/favicon-32x32.png', file: 'favicon-32x32.png', contentType: 'image/png' },
  { route: '/apple-touch-icon.png', file: 'apple-touch-icon.png', contentType: 'image/png' },
  { route: '/android-chrome-192x192.png', file: 'android-chrome-192x192.png', contentType: 'image/png' },
  { route: '/android-chrome-512x512.png', file: 'android-chrome-512x512.png', contentType: 'image/png' }
];

for (const asset of STATIC_IMAGE_ASSETS) {
  app.get(asset.route, (_req, res) => {
    const filePath = resolveStaticSeoPath(asset.file);
    if (!filePath) {
      return res.status(404).end();
    }
    res.status(200);
    res.setHeader('Content-Type', asset.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(filePath);
  });
}

// Serve student edition mobile web app companion
app.use('/student-app', express.static(path.resolve(__dirname, 'student_project')));

const DEFAULT_GOOGLE_VERIFICATION = 'google-site-verification: google16a85b744f0758a9.html';
const DEFAULT_DOMAIN_VERIFICATION_TOKEN = 'a1760fd5-49be-485a-927e-37d9af8576f7';

app.get(['/google16a85b744f0758a9.html', '/google16a85b744f0758a9.html/'], (_req, res) => {
  const html = resolveStaticSeoFile('google16a85b744f0758a9.html') ?? DEFAULT_GOOGLE_VERIFICATION;
  res.status(200);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(html);
});

app.get(['/a1760fd5-49be-485a-927e-37d9af8576f7.html', '/a1760fd5-49be-485a-927e-37d9af8576f7.html/'], (_req, res) => {
  const html =
    resolveStaticSeoFile('a1760fd5-49be-485a-927e-37d9af8576f7.html') ??
    DEFAULT_DOMAIN_VERIFICATION_TOKEN;
  res.status(200);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(html);
});

// Self-unregistering cleanup routes so devices that previously installed the PWA automatically purge caches & SW
app.get(['/sw.js', '/dev-sw.js'], (_req, res) => {
  res.status(200);
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.send(`
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    } catch {}
    try {
      await self.registration.unregister();
    } catch {}
    try {
      const windowClients = await self.clients.matchAll({ type: 'window' });
      windowClients.forEach((client) => {
        try { client.navigate(client.url); } catch {}
      });
    } catch {}
  })());
});
`);
});

app.get('/manifest.webmanifest', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.status(410).end();
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    environment: isProduction ? 'production' : 'development',
    timestamp: new Date().toISOString(),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY)
  });
});

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif'
]);
const GEMINI_TIMEOUT_MS = 35000;
const MAX_BASE64_BYTES = 10 * 1024 * 1024;

function mapGeminiError(error: unknown): { status: number; message: string } {
  const err = error as { name?: string; message?: string; status?: number; code?: number };
  const rawMessage = err?.message || 'Failed to process leaf with Gemini vision model';

  if (err?.name === 'AbortError' || err?.name === 'TimeoutError' || /abort|timeout|timed out/i.test(rawMessage)) {
    return { status: 504, message: 'AI vision analysis timed out after 35 seconds. Please try again.' };
  }

  let upstreamCode = err?.status || err?.code;
  let cleanMessage = rawMessage;
  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage);
      if (parsed?.error) {
        upstreamCode = parsed.error.code || upstreamCode;
        cleanMessage = parsed.error.message || cleanMessage;
      }
    } catch {
      // Keep original
    }
  }

  if (upstreamCode === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(cleanMessage)) {
    return { status: 429, message: 'AI diagnostic quota or rate limit reached temporarily. Please wait a moment and try again.' };
  }
  if (upstreamCode === 503 || /UNAVAILABLE|high demand|overloaded/i.test(cleanMessage)) {
    return { status: 503, message: 'AI vision model is temporarily busy. Please try again in a few seconds.' };
  }
  if (upstreamCode === 400 || upstreamCode === 403) {
    return { status: upstreamCode, message: cleanMessage };
  }
  return { status: 500, message: cleanMessage };
}

/**
 * Real Gemini 4 Flash Multimodal Vision AI Endpoint:
 * Performs strict, multi-stage leaf pathology inspection:
 * 1. Gatekeeper: Is this a plant leaf? (Strictly rejects humans, clothing, rooms, animals, yellow paper)
 * 2. Species Verification: Is this a tomato leaf (Solanum lycopersicum) vs mango/neem/other?
 * 3. Pathology Analysis: Accurate tomato disease classification or "uncertain" if ambiguous.
 */
app.post('/api/analyze-leaf', async (req, res) => {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const { imageBase64, sensorContext } = req.body || {};

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'Image data is required in base64 format.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.'
      });
    }

    // Build optional sanitized virtual sensor context string
    const sensorLines: string[] = [];
    if (sensorContext && typeof sensorContext === 'object') {
      if (sensorContext.moistureEnabled && typeof sensorContext.moisturePercent === 'number') {
        const clampedMoisture = Math.min(100, Math.max(0, Math.round(sensorContext.moisturePercent)));
        sensorLines.push(`- Virtual Soil Moisture Sensor: ${clampedMoisture}% volumetric water content (optimal tomato range: 45-68%)`);
      }
      if (sensorContext.phEnabled && typeof sensorContext.soilPh === 'number') {
        const clampedPh = Math.min(10, Math.max(3, Number(sensorContext.soilPh.toFixed(1))));
        sensorLines.push(`- Virtual Soil pH Sensor: ${clampedPh} pH (optimal tomato range: 6.0-6.8 pH)`);
      }
    }

    const sensorContextPrompt =
      sensorLines.length > 0
        ? `\n\n4. OPTIONAL ROOT-ZONE SENSOR TELEMETRY CONTEXT:\n${sensorLines.join('\n')}\nFactor these root-zone readings ONLY into Stage 2 (once confirmed as a tomato leaf). Never bypass Stage 1 rejection rules based on sensor values.`
        : '';

    // Extract raw base64 data and mime type
    let mimeType = 'image/jpeg';
    let cleanBase64 = imageBase64.trim();

    const matches = cleanBase64.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/s);
    if (matches) {
      mimeType = matches[1].toLowerCase();
      cleanBase64 = matches[2].replace(/\s+/g, '');
    } else {
      cleanBase64 = cleanBase64.replace(/\s+/g, '');
    }

    if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
      return res.status(400).json({
        error: `Unsupported image format (${mimeType}). Please upload a JPG, PNG, or WebP photo.`
      });
    }
    if (mimeType === 'image/jpg') mimeType = 'image/jpeg';

    if (!cleanBase64 || cleanBase64.length < 32) {
      return res.status(400).json({ error: 'Uploaded image appears empty or corrupted.' });
    }

    const estimatedBytes = Math.ceil((cleanBase64.length * 3) / 4);
    if (estimatedBytes > MAX_BASE64_BYTES) {
      return res.status(413).json({
        error: 'Image file is too large for fast mobile analysis. Please use an image under 10 MB.'
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: GEMINI_TIMEOUT_MS,
        retryOptions: {
          attempts: 1
        },
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const prompt = `You are the lead botanical computer-vision pathologist for AgroVision AI.
Analyze this image with extreme scientific precision. Follow these strict rules:

1. FIRST GATEKEEPER - LEAF VERIFICATION:
Determine if this image actually contains a botanical plant leaf.
If the image shows a human person, clothing (e.g. white shirt, fabric), skin, facial features, a room, furniture, plain yellow paper, solid color/wall, an animal, or a non-plant object, you MUST immediately declare:
- is_plant_leaf: false
- non_plant_reason: Clearly describe what you see (e.g. "Human skin and white clothing", "Plain yellow paper", "Non-botanical object").
- is_tomato_leaf: false
- disease_id: "none"
- disease_name: "Non-Plant Detected"
NEVER diagnose a human, yellow paper, clothing, or non-plant object with plant diseases like Late Blight or Early Blight.

2. SECOND GATEKEEPER - SPECIES IDENTIFICATION:
If it IS a plant leaf, identify if it belongs to a tomato plant (Solanum lycopersicum).
- If it is Mango (Mangifera indica): set is_tomato_leaf: false, plant_species: "Mango Leaf", species_scientific: "Mangifera indica", non_plant_reason: "Mango leaf detected (not a tomato leaf)".
- If it is Neem (Azadirachta indica): set is_tomato_leaf: false, plant_species: "Neem Leaf", species_scientific: "Azadirachta indica", non_plant_reason: "Neem leaf detected (not a tomato leaf)".
- If it is another non-tomato plant: set is_tomato_leaf: false, plant_species: name of plant, non_plant_reason: "Non-tomato plant leaf detected".
- If it IS a Tomato leaf: set is_tomato_leaf: true, plant_species: "Tomato Leaf", species_scientific: "Solanum lycopersicum".

3. THIRD STAGE - PATHOLOGY CLASSIFICATION (Only if is_tomato_leaf is true):
Classify into one of these tomato conditions:
- "healthy"
- "early_blight"
- "late_blight"
- "bacterial_spot"
- "septoria_leaf_spot"
- "yellow_leaf_curl"
- "leaf_mold"
- "spider_mites"
- "target_spot"
- "mosaic_virus"
- "uncertain" (use this whenever evidence is ambiguous or insufficient; NEVER default to early_blight)${sensorContextPrompt}

Never fabricate confidence percentages or lesion coordinates. If lesions are not clearly localized, return lesion_boxes: [].

Return ONLY valid JSON matching this exact structure:
{
  "is_plant_leaf": boolean,
  "non_plant_reason": string or null,
  "is_tomato_leaf": boolean,
  "plant_species": string,
  "species_scientific": string,
  "disease_id": "healthy" | "early_blight" | "late_blight" | "bacterial_spot" | "septoria_leaf_spot" | "yellow_leaf_curl" | "leaf_mold" | "spider_mites" | "target_spot" | "mosaic_virus" | "uncertain" | "none",
  "disease_name": string,
  "pathogen_type": "Fungal" | "Bacterial" | "Viral" | "Pest" | "Healthy" | "None",
  "confidence": number,
  "severity": "None" | "Mild" | "Moderate" | "Severe",
  "lesion_coverage_percent": number,
  "primary_symptoms": string[],
  "organic_treatment": string[],
  "chemical_treatment": string[],
  "cultural_prevention": string[],
  "lesion_boxes": [
    { "x": number, "y": number, "width": number, "height": number, "label": string, "confidence": number }
  ]
}`;

    const VISION_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    let usedModel: string = VISION_MODELS[0];
    let lastModelError: unknown = null;

    for (let i = 0; i < VISION_MODELS.length; i++) {
      const candidateModel = VISION_MODELS[i];
      if (controller.signal.aborted) break;
      try {
        response = await ai.models.generateContent({
          model: candidateModel,
          contents: [
            {
              role: 'user',
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType,
                    data: cleanBase64
                  }
                }
              ]
            }
          ],
          config: {
            responseMimeType: 'application/json',
            abortSignal: controller.signal
          }
        });
        usedModel = candidateModel;
        break;
      } catch (err) {
        lastModelError = err;
        const mapped = mapGeminiError(err);
        const canTryBackup = i < VISION_MODELS.length - 1 && (mapped.status === 503 || mapped.status === 404);
        if (!canTryBackup || controller.signal.aborted) {
          throw err;
        }
      }
    }

    if (!response) {
      throw lastModelError || new Error('AI vision model did not respond.');
    }

    const responseText = response.text || '';
    if (!responseText.trim()) {
      return res.status(502).json({ error: 'AI vision model returned an empty response. Please try again.' });
    }

    let parsedData: Record<string, unknown>;
    try {
      parsedData = JSON.parse(responseText);
    } catch {
      const cleaned = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      try {
        parsedData = JSON.parse(cleaned);
      } catch {
        return res.status(502).json({ error: 'AI vision model returned malformed JSON. Please retry the scan.' });
      }
    }

    if (
      !parsedData ||
      typeof parsedData !== 'object' ||
      typeof parsedData.is_plant_leaf !== 'boolean' ||
      typeof parsedData.is_tomato_leaf !== 'boolean'
    ) {
      return res.status(502).json({ error: 'AI diagnostic response failed structural validation. Please retry the scan.' });
    }

    return res.json({
      success: true,
      data: parsedData,
      source: usedModel
    });
  } catch (error: unknown) {
    console.error('Error during Gemini leaf analysis:', error);
    const mapped = mapGeminiError(error);
    return res.status(mapped.status).json({
      error: mapped.message
    });
  } finally {
    clearTimeout(timeoutHandle);
  }
});

// In-memory audio cache for instant sub-millisecond replay
const audioTtsCache = new Map<string, string>();

/**
 * Real Native Spoken Urdu TTS Audio Endpoint:
 * Synthesizes clear native Urdu spoken speech audio for rural farmers and students.
 * Uses Gemini 3.8 Flash Lite TTS ('gemini-3.8-flash-lite-tts') to return clean 24kHz audio/wav.
 */
app.post('/api/tts-urdu', async (req, res) => {
  try {
    const { text, diseaseId, isUrdu = true } = req.body || {};

    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Text prompt is required for audio synthesis.' });
    }

    const cacheKey = `${diseaseId || 'custom'}_${isUrdu ? 'ur' : 'en'}_${text.slice(0, 40)}`;
    if (audioTtsCache.has(cacheKey)) {
      return res.json({
        success: true,
        audioBase64: audioTtsCache.get(cacheKey),
        format: 'audio/wav',
        cached: true,
        source: 'cache'
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        fallbackRequired: true
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 25000,
        retryOptions: {
          attempts: 1
        },
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    // Use gemini-3.8-flash-lite-tts as specified in gemini_api skill
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: isUrdu
                ? `براہ کرم اس زرعی رپورٹ کو روانی اور واضح اردو میں پڑھیں: ${text.trim()}`
                : text.trim(),
              speechMetadata: {
                style: isUrdu
                  ? 'Clear, caring agricultural extension officer speaking fluent native Urdu with proper pronunciation'
                  : 'Clear, encouraging agricultural advisor'
              }
            }
          ]
        }
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }
          }
        }
      }
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      return res.status(502).json({
        error: 'Model did not return audio data.',
        fallbackRequired: true
      });
    }

    // Save in memory cache
    audioTtsCache.set(cacheKey, base64Audio);

    return res.json({
      success: true,
      audioBase64: base64Audio,
      format: 'audio/wav',
      cached: false,
      source: 'gemini-3.8-flash-lite-tts'
    });
  } catch (error: any) {
    console.error('Error in /api/tts-urdu audio synthesis:', error);
    return res.status(500).json({
      error: error.message || 'Failed to synthesize Urdu speech audio.',
      fallbackRequired: true
    });
  }
});

// Return explicit 404 JSON for unknown /api/* routes instead of serving SPA index.html
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Mount Vite middleware in development or serve static files in production
async function startServer() {
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = fs.existsSync(path.resolve(__dirname, 'dist', 'index.html'))
      ? path.resolve(__dirname, 'dist')
      : path.resolve(__dirname, 'docs');

    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      }
    }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🌿 AgroVision AI server active at http://0.0.0.0:${PORT} [${isProduction ? 'PROD' : 'DEV'}]`);
  });
}

startServer().catch((err) => {
  console.error('Fatal error starting AgroVision server:', err);
  process.exit(1);
});
