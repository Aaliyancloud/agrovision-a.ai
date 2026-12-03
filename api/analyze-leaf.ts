import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif'
]);

const GEMINI_TIMEOUT_MS = 35000;
const MAX_BASE64_BYTES = 10 * 1024 * 1024; // 10 MB

function extractCleanErrorMessage(error: unknown): { status: number; message: string } {
  const err = error as {
    name?: string;
    message?: string;
    status?: number;
    code?: number;
  };
  const rawMessage = err?.message || 'Failed to analyze image with Gemini Vision AI.';

  if (
    err?.name === 'AbortError' ||
    err?.name === 'TimeoutError' ||
    /abort|timeout|timed out/i.test(rawMessage)
  ) {
    return {
      status: 504,
      message: 'AI vision analysis timed out after 35 seconds. Please try again.'
    };
  }

  // Try parsing structured GoogleGenAI JSON error messages cleanly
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
      // Keep original message if JSON parsing fails
    }
  }

  if (upstreamCode === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(cleanMessage)) {
    return {
      status: 429,
      message: 'AI diagnostic quota or rate limit reached temporarily. Please wait a moment and try again.'
    };
  }

  if (upstreamCode === 503 || /UNAVAILABLE|high demand|overloaded/i.test(cleanMessage)) {
    return {
      status: 503,
      message: 'AI vision model is temporarily busy. Please try again in a few seconds.'
    };
  }

  if (upstreamCode === 400 || upstreamCode === 403) {
    return {
      status: upstreamCode,
      message: cleanMessage
    };
  }

  return {
    status: 500,
    message: cleanMessage
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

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
        error: 'GEMINI_API_KEY is not configured on the server environment.'
      });
    }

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

    if (mimeType === 'image/jpg') {
      mimeType = 'image/jpeg';
    }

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

    const sensorLines: string[] = [];
    if (sensorContext && typeof sensorContext === 'object') {
      if (sensorContext.moistureEnabled && typeof sensorContext.moisturePercent === 'number') {
        const clampedMoisture = Math.min(100, Math.max(0, Math.round(sensorContext.moisturePercent)));
        sensorLines.push(`- Virtual Soil Moisture: ${clampedMoisture}% VWC`);
      }
      if (sensorContext.phEnabled && typeof sensorContext.soilPh === 'number') {
        const clampedPh = Math.min(10, Math.max(3, Number(sensorContext.soilPh.toFixed(1))));
        sensorLines.push(`- Virtual Soil pH: ${clampedPh} pH`);
      }
    }
    const sensorPrompt = sensorLines.length > 0
      ? `\n\nROOT-ZONE TELEMETRY CONTEXT:\n${sensorLines.join('\n')}\nFactor these readings strictly into pathology severity assessment ONLY if confirmed as a tomato leaf.`
      : '';

    const prompt = `You are the lead botanical computer-vision pathologist for AgroVision AI.
Analyze this image with rigorous scientific precision. Follow these strict rules without exception:

1. STAGE 1 - PLANT & LEAF VERIFICATION:
Determine if this image actually contains a botanical plant leaf.
If the image shows a human person, face, skin, clothing, room, furniture, animal, screenshot, plain yellow paper, solid color/wall, random object, tomato fruit without leaves, mango leaf, neem leaf, or blurry/unusable photo, you MUST return:
- is_plant_leaf: false (unless it is clearly another plant leaf such as Mango or Neem, in which case set is_plant_leaf: true and is_tomato_leaf: false)
- non_plant_reason: "Detailed explanation of why it fails verification (e.g., 'Human face and skin detected', 'Plain yellow paper or wall detected', 'Mango leaf detected')"
- is_tomato_leaf: false
- disease_id: "none"
- disease_name: "Verification Failed"

2. STAGE 2 - TOMATO PATHOLOGY CLASSIFICATION:
Only if it is confirmed as a genuine tomato leaf (Solanum lycopersicum), classify into one of these exact categories:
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
- "uncertain"${sensorPrompt}

CRITICAL ACCURACY RULES:
- Never guess or default to "early_blight" if uncertain. If visual symptoms are ambiguous or image quality is insufficient, return disease_id: "uncertain".
- Never fabricate confidence percentages; provide a calibrated integer/number between 0 and 99 reflecting genuine certainty.
- Only include lesion_boxes if clear lesions are visually identifiable with bounding percentages (0-100); otherwise return an empty array [].

Return ONLY valid JSON matching this exact structure:
{
  "is_plant_leaf": boolean,
  "non_plant_reason": string or null,
  "is_tomato_leaf": boolean,
  "plant_species": string,
  "species_scientific": string,
  "disease_id": string,
  "disease_name": string,
  "pathogen_type": string,
  "confidence": number,
  "severity": string,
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
        const mapped = extractCleanErrorMessage(err);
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
      return res.status(502).json({
        error: 'AI vision model returned an empty response. Please try again.'
      });
    }

    let parsedData: Record<string, unknown>;
    try {
      parsedData = JSON.parse(responseText);
    } catch {
      const cleaned = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      try {
        parsedData = JSON.parse(cleaned);
      } catch {
        return res.status(502).json({
          error: 'AI vision model returned malformed JSON. Please retry the scan.'
        });
      }
    }

    if (
      !parsedData ||
      typeof parsedData !== 'object' ||
      typeof parsedData.is_plant_leaf !== 'boolean' ||
      typeof parsedData.is_tomato_leaf !== 'boolean'
    ) {
      return res.status(502).json({
        error: 'AI diagnostic response failed structural validation. Please retry the scan.'
      });
    }

    return res.status(200).json({
      success: true,
      data: parsedData,
      source: usedModel
    });
  } catch (error: unknown) {
    console.error('Error in /api/analyze-leaf serverless function:', error);
    const mapped = extractCleanErrorMessage(error);
    return res.status(mapped.status).json({
      error: mapped.message
    });
  } finally {
    clearTimeout(timeoutHandle);
  }
}
