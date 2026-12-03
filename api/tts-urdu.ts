import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';

const audioTtsCache = new Map<string, string>();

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

  try {
    const { text, diseaseId, isUrdu = true } = req.body || {};

    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Text prompt is required for audio synthesis.' });
    }

    const cacheKey = `${diseaseId || 'custom'}_${isUrdu ? 'ur' : 'en'}_${text.slice(0, 45)}`;
    if (audioTtsCache.has(cacheKey)) {
      return res.status(200).json({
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
        error: 'GEMINI_API_KEY is not configured on the server environment.',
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

    const speechText = isUrdu
      ? `براہ کرم اس زرعی رپورٹ کو روانی اور واضح اردو میں پڑھیں: ${text.trim()}`
      : text.trim();

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: speechText,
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
        error: 'TTS model did not return audio data.',
        fallbackRequired: true
      });
    }

    audioTtsCache.set(cacheKey, base64Audio);

    return res.status(200).json({
      success: true,
      audioBase64: base64Audio,
      format: 'audio/wav',
      cached: false,
      source: 'gemini-3.8-flash-lite-tts'
    });
  } catch (error: any) {
    console.error('Error in /api/tts-urdu serverless function:', error);
    return res.status(500).json({
      error: error.message || 'Failed to synthesize speech audio.',
      fallbackRequired: true
    });
  }
}
