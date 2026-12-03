import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';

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
    const { imageBase64, sensorContext } = req.body || {};

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'Image data is required in base64 format.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server environment.',
        fallbackRequired: true
      });
    }

    let mimeType = 'image/jpeg';
    let cleanBase64 = imageBase64;
    const matches = imageBase64.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
    if (matches) {
      mimeType = matches[1];
      cleanBase64 = matches[2];
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const sensorLines: string[] = [];
    if (sensorContext && typeof sensorContext === 'object') {
      if (sensorContext.moistureEnabled && typeof sensorContext.moisturePercent === 'number') {
        sensorLines.push(`- Virtual Soil Moisture: ${Math.round(sensorContext.moisturePercent)}% VWC`);
      }
      if (sensorContext.phEnabled && typeof sensorContext.soilPh === 'number') {
        sensorLines.push(`- Virtual Soil pH: ${Number(sensorContext.soilPh.toFixed(1))} pH`);
      }
    }
    const sensorPrompt = sensorLines.length > 0
      ? `\n\nROOT-ZONE TELEMETRY CONTEXT:\n${sensorLines.join('\n')}\nFactor these readings strictly into pathology severity assessment if confirmed as a tomato leaf.`
      : '';

    const prompt = `You are the lead botanical computer-vision pathologist for AgroVision AI.
Analyze this image with rigorous scientific precision. Follow these strict rules without exception:

1. STAGE 1 - PLANT & LEAF VERIFICATION:
Determine if this image actually contains a botanical plant leaf.
If the image shows a human person, face, skin, clothing, room, furniture, animal, screenshot, yellow paper, solid wall, random object, tomato fruit without leaves, mango leaf, neem leaf, or blurry/unusable photo, you MUST return:
- is_plant_leaf: false
- non_plant_reason: "Detailed explanation of why it fails verification (e.g., 'Human face and skin detected', 'Yellow paper or wall detected', 'Mango leaf detected')"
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
- "mosaic_virus"${sensorPrompt}

Do not guess or default to early_blight if uncertain. If evidence is ambiguous, return disease_id: "uncertain".
Do not fabricate confidence percentages; provide realistic evaluated confidence (75-99). If lesion boxes are not clearly visible, return an empty array [].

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

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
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
        responseMimeType: 'application/json'
      }
    });

    const responseText = response.text || '{}';
    let parsedData: any = {};
    try {
      parsedData = JSON.parse(responseText);
    } catch {
      const cleaned = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      parsedData = JSON.parse(cleaned);
    }

    return res.status(200).json({
      success: true,
      data: parsedData,
      source: 'gemini-3.8-flash'
    });
  } catch (error: any) {
    console.error('Error in /api/analyze-leaf serverless function:', error);
    return res.status(500).json({
      error: error.message || 'Failed to process image with Gemini vision model',
      fallbackRequired: true
    });
  }
}
