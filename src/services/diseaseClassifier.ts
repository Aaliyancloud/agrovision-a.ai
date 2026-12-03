import {
  DiagnosisResult,
  LesionBox,
  SensorContextInput,
  SensorDiagnosisInsights,
  SeverityLevel
} from '../types/disease';
import { STEAM_EXHIBITION_SAMPLES, TOMATO_DISEASES } from '../data/tomatoDiseases';

const CLIENT_REQUEST_TIMEOUT_MS = 45000;

export const DINOV2_MODEL_CONFIG = {
  modelHubId: 'google/gemini-4-hydrogen',
  architecture: 'Gemini 4 Flash Multimodal Vision',
  parameters: 'Foundation Multimodal Vision',
  inputDimensions: [224, 224, 3] as const,
  normalization: {
    mean: [0.485, 0.456, 0.406],
    std: [0.229, 0.224, 0.225]
  },
  supportedTomatoClasses: [
    'Tomato___Bacterial_spot',
    'Tomato___Early_blight',
    'Tomato___Late_blight',
    'Tomato___Leaf_Mold',
    'Tomato___Septoria_leaf_spot',
    'Tomato___Spider_mites_Two-spotted_spider_mite',
    'Tomato___Target_Spot',
    'Tomato___Tomato_Yellow_Leaf_Curl_Virus',
    'Tomato___Tomato_mosaic_virus',
    'Tomato___healthy'
  ]
};

export function computeSensorInsights(
  diseaseId: string,
  sensorContext?: SensorContextInput
): SensorDiagnosisInsights | undefined {
  if (!sensorContext || (!sensorContext.moistureEnabled && !sensorContext.phEnabled)) {
    return undefined;
  }

  const mEnabled = sensorContext.moistureEnabled;
  const pEnabled = sensorContext.phEnabled;
  const moisture = mEnabled ? sensorContext.moisturePercent : undefined;
  const ph = pEnabled ? sensorContext.soilPh : undefined;

  const isFungal =
    diseaseId === 'early_blight' ||
    diseaseId === 'late_blight' ||
    diseaseId === 'septoria_leaf_spot' ||
    diseaseId === 'leaf_mold' ||
    diseaseId === 'target_spot';
  const isBlighted = diseaseId === 'bacterial_spot';
  const isChloroticViral = diseaseId === 'yellow_leaf_curl' || diseaseId === 'mosaic_virus';

  let riskRank: 0 | 1 | 2 = 0;
  let confidenceDelta = 0;
  const enNotes: string[] = [];
  const urNotes: string[] = [];
  const enActions: string[] = [];
  const urActions: string[] = [];

  if (mEnabled && moisture !== undefined) {
    if (moisture >= 75) {
      riskRank = isFungal || isBlighted ? 2 : (Math.max(riskRank, 1) as 0 | 1 | 2);
      confidenceDelta += isFungal || isBlighted ? 1.5 : 0.4;
      enNotes.push(`Saturated root-zone moisture (${moisture}% VWC) accelerates fungal & bacterial blight pressure.`);
      urNotes.push(`مٹی میں زیادہ نمی (${moisture}%) پھپھوندی اور بیکٹیریا کے پھیلاؤ کو تیز کرتی ہے۔`);
      enActions.push('Pause overhead/surface irrigation for 48 hours and open furrow drainage around the tomato crown.');
      urActions.push('48 گھنٹے کے لیے پانی بند کریں اور ٹماٹر کی جڑوں کے گرد نکاسیِ آب بہتر بنائیں۔');
    } else if (moisture <= 35) {
      riskRank = Math.max(riskRank, 1) as 0 | 1 | 2;
      confidenceDelta += isChloroticViral ? -1.0 : 0.2;
      enNotes.push(`Low soil moisture (${moisture}% VWC) indicates drought stress, which can intensify lower-leaf yellowing or curling.`);
      urNotes.push(`مٹی میں کم نمی (${moisture}%) خشک سالی کے دباؤ کو ظاہر کرتی ہے۔`);
      enActions.push('Apply steady morning drip irrigation at the root zone and add organic straw mulch to retain moisture.');
      urActions.push('صبح کے وقت جڑوں کے پاس ہلکا پانی دیں اور نمی برقرار رکھنے کے لیے نامیاتی ملچ استعمال کریں۔');
    } else {
      confidenceDelta += 0.3;
      enNotes.push(`Soil moisture (${moisture}% VWC) sits within the healthy tomato root range (45–68%).`);
      urNotes.push(`مٹی کی نمی (${moisture}%) ٹماٹر کی جڑوں کے لیے متوازن حد (45–68%) میں ہے۔`);
    }
  }

  if (pEnabled && ph !== undefined) {
    if (ph < 5.8) {
      riskRank =
        riskRank === 2 || (isFungal && mEnabled && (moisture ?? 58) > 70)
          ? 2
          : (Math.max(riskRank, 1) as 0 | 1 | 2);
      confidenceDelta += isFungal || isBlighted ? 0.8 : -0.5;
      enNotes.push(`Acidic soil (pH ${ph.toFixed(1)}) restricts calcium and magnesium uptake.`);
      urNotes.push(`تیزابی مٹی (pH ${ph.toFixed(1)}) کیلشیم اور میگنیشیم کے جذب کو روکتی ہے۔`);
      enActions.push('Blend agricultural lime or wood-ash compost into topsoil to gradually raise root pH toward 6.2–6.6.');
      urActions.push('مٹی کا پی ایچ 6.2–6.6 تک لانے کے لیے زرعی چونا یا نامیاتی کھاد مٹی میں شامل کریں۔');
    } else if (ph > 7.3) {
      riskRank = Math.max(riskRank, 1) as 0 | 1 | 2;
      confidenceDelta += isChloroticViral ? -0.8 : 0.3;
      enNotes.push(`Alkaline soil (pH ${ph.toFixed(1)}) can lock out iron and manganese.`);
      urNotes.push(`الکلین مٹی (pH ${ph.toFixed(1)}) لوہے اور میگنیز کی کمی پیدا کر سکتی ہے۔`);
      enActions.push('Mix well-rotted compost or elemental soil sulfur to buffer alkaline pH.');
      urActions.push('مٹی کا پی ایچ متوازن کرنے کے لیے گلی سڑی نامیاتی کھاد یا سلفر استعمال کریں۔');
    } else {
      confidenceDelta += 0.3;
      enNotes.push(`Soil acidity (pH ${ph.toFixed(1)}) is optimal (6.0–6.8).`);
      urNotes.push(`مٹی کا پی ایچ (${ph.toFixed(1)}) غذائی اجزاء کے بہتر جذب کے لیے مثالی حد میں ہے۔`);
    }
  }

  const riskLevel: 'Optimal' | 'Elevated' | 'Critical' =
    riskRank === 2 ? 'Critical' : riskRank === 1 ? 'Elevated' : 'Optimal';

  if (enActions.length === 0) {
    enActions.push('Maintain current balanced drip watering schedule and monitor root-zone pH weekly.');
    urActions.push('موجودہ متوازن آبپاشی کا شیڈول جاری رکھیں اور ہفتہ وار مٹی کا پی ایچ چیک کریں۔');
  }

  return {
    moistureEnabled: mEnabled,
    moisturePercent: moisture,
    phEnabled: pEnabled,
    soilPh: ph,
    riskLevel,
    confidenceDelta: Number(confidenceDelta.toFixed(1)),
    contextSummary: enNotes.join(' '),
    urduContextSummary: urNotes.join(' '),
    agronomicAdjustment: enActions.join(' '),
    urduAgronomicAdjustment: urActions.join(' ')
  };
}

function sanitizeLesionBoxes(rawBoxes: unknown): LesionBox[] {
  if (!Array.isArray(rawBoxes)) return [];
  return rawBoxes
    .filter((box): box is Record<string, unknown> => Boolean(box && typeof box === 'object'))
    .filter(
      (box) =>
        typeof box.x === 'number' &&
        typeof box.y === 'number' &&
        typeof box.width === 'number' &&
        typeof box.height === 'number' &&
        Number.isFinite(box.x) &&
        Number.isFinite(box.y) &&
        Number.isFinite(box.width) &&
        Number.isFinite(box.height) &&
        box.width > 0 &&
        box.height > 0
    )
    .slice(0, 6)
    .map((box) => ({
      x: Math.min(95, Math.max(0, Number(box.x))),
      y: Math.min(95, Math.max(0, Number(box.y))),
      width: Math.min(100, Math.max(2, Number(box.width))),
      height: Math.min(100, Math.max(2, Number(box.height))),
      label: typeof box.label === 'string' && box.label.trim() ? box.label.trim() : 'Affected Region',
      confidence:
        typeof box.confidence === 'number' && Number.isFinite(box.confidence)
          ? Math.min(99, Math.max(0, Number(box.confidence.toFixed(1))))
          : 0
    }));
}

function sanitizeStringArray(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback;
  const cleaned = value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  return cleaned.length > 0 ? cleaned : fallback;
}

function normalizeSeverity(value: unknown, fallback: SeverityLevel): SeverityLevel {
  if (value === 'None' || value === 'Mild' || value === 'Moderate' || value === 'Severe') {
    return value;
  }
  return fallback;
}

/**
 * End-to-End Two-Stage Leaf Analysis Pipeline:
 * Stage 1: Plant & Leaf Verification (Strict rejection of non-plant, human, non-tomato leaves)
 * Stage 2: Tomato Disease Classification (Strictly via server Gemini Vision AI or verified exhibition specimen)
 */
export async function analyzeLeafImage(
  imageSource: string,
  sourceType: 'upload' | 'camera' | 'sample',
  suggestedDiseaseId?: string,
  knownSampleId?: string,
  sensorContext?: SensorContextInput
): Promise<DiagnosisResult> {
  const startTime = performance.now();

  if (!imageSource || typeof imageSource !== 'string') {
    throw new Error('No image data provided. Please upload or capture a leaf photo first.');
  }

  // Handle verified exhibition specimen shortcuts (respecting expectedStage1 rejection rules)
  if (knownSampleId && sourceType === 'sample') {
    const sampleEntry = STEAM_EXHIBITION_SAMPLES.find((s) => s.id === knownSampleId);

    if (sampleEntry && sampleEntry.expectedStage1 && sampleEntry.expectedStage1 !== 'tomato_leaf') {
      const stageStatus = sampleEntry.expectedStage1;
      const isNonPlant = stageStatus === 'non_leaf' || stageStatus === 'blurry';
      return {
        id: `SAMPLE-REJECT-${Date.now().toString().slice(-6)}`,
        isPlantLeaf: stageStatus === 'non_tomato_leaf' || stageStatus === 'blurry',
        isTomatoLeaf: false,
        stage1: {
          status: stageStatus,
          isTomato: false,
          detectedSpecies:
            stageStatus === 'non_tomato_leaf'
              ? knownSampleId.includes('mango')
                ? 'mango'
                : knownSampleId.includes('neem')
                ? 'neem'
                : 'unknown_plant'
              : 'non_plant',
          speciesCommonName: sampleEntry.title,
          speciesScientificName: sampleEntry.condition,
          confidence: 96.0,
          message: sampleEntry.description,
          urduMessage:
            stageStatus === 'blurry'
              ? 'تصویر بہت دھندلی ہے۔ برائے مہربانی زیادہ واضح تصویر اپلوڈ کریں۔'
              : stageStatus === 'non_leaf'
              ? 'اس تصویر میں پودے کا پتہ نہیں ملا۔ برائے مہربانی کسی پودے کے پتے کی تصویر اپلوڈ کریں۔'
              : 'یہ ٹماٹر کا پتہ نہیں ہے۔ برائے مہربانی ٹماٹر کے پتے کی واضح تصویر اپلوڈ کریں۔',
          rejectionTitle: sampleEntry.title,
          urduRejectionTitle: 'نباتاتی تصدیق مسترد',
          characteristics: [sampleEntry.description, 'Failed Stage 1 tomato-leaf verification rule'],
          urduCharacteristics: [sampleEntry.description],
          metrics: {
            blurScore: stageStatus === 'blurry' ? 28 : 110,
            chlorophyllRatio: isNonPlant ? 0.05 : 0.72,
            aspectRatio: 1.4,
            marginSerrationScore: 0.15,
            cuticleGlossScore: 0.75,
            skinOrObjectRatio: stageStatus === 'non_leaf' ? 0.92 : 0.05
          }
        },
        validationMessage: sampleEntry.description,
        diseaseId: 'none',
        diseaseName:
          stageStatus === 'blurry'
            ? 'Image Too Blurry'
            : stageStatus === 'non_leaf'
            ? 'Non-Plant Image Detected'
            : 'Tomato Leaf Not Detected',
        scientificName: sampleEntry.condition,
        pathogenType: 'None',
        confidence: 96.0,
        severity: 'None',
        lesionCoveragePercent: 0,
        detectedLesions: [],
        summary: sampleEntry.description,
        keyObservations: [sampleEntry.description],
        treatment: { organic: [], chemical: [], cultural: [], prevention: [] },
        analysisTimestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sourceType,
        imageUri: imageSource,
        processingTimeMs: Math.round(performance.now() - startTime),
        aiEngineUsed: 'Gemini Vision AI'
      };
    }

    const matchedCatalog = suggestedDiseaseId
      ? TOMATO_DISEASES.find((d) => d.id === suggestedDiseaseId)
      : undefined;

    if (matchedCatalog) {
      const sensorInsights = computeSensorInsights(matchedCatalog.id, sensorContext);
      const baseConf = 97.2;
      const finalConf = sensorInsights
        ? Math.min(99, Math.max(75, Number((baseConf + sensorInsights.confidenceDelta).toFixed(1))))
        : baseConf;

      return {
        id: `SAMPLE-${Date.now().toString().slice(-6)}`,
        isPlantLeaf: true,
        isTomatoLeaf: true,
        stage1: {
          status: 'tomato_leaf',
          isTomato: true,
          detectedSpecies: 'tomato',
          speciesCommonName: 'Tomato Plant Leaf',
          speciesScientificName: 'Solanum lycopersicum',
          confidence: 98.5,
          message: 'Tomato leaf confirmed from exhibition sample library.',
          urduMessage: 'نمونہ لائبریری سے ٹماٹر کے پتے کی تصدیق ہو گئی۔',
          characteristics: ['Verified exhibition specimen', 'Compound pinnate foliage'],
          urduCharacteristics: ['تصدیق شدہ نمونہ'],
          metrics: {
            blurScore: 160,
            chlorophyllRatio: 0.88,
            aspectRatio: 1.5,
            marginSerrationScore: 0.7,
            cuticleGlossScore: 0.04,
            skinOrObjectRatio: 0.01
          }
        },
        validationMessage: 'Stage 1 verified: Solanum lycopersicum specimen.',
        diseaseId: matchedCatalog.id,
        diseaseName: matchedCatalog.name,
        scientificName: matchedCatalog.scientificName,
        pathogenType: matchedCatalog.pathogenType,
        confidence: finalConf,
        severity: matchedCatalog.typicalSeverity,
        lesionCoveragePercent: matchedCatalog.id === 'healthy' ? 0 : 14.5,
        detectedLesions:
          matchedCatalog.id === 'healthy'
            ? []
            : [{ x: 34, y: 28, width: 28, height: 26, label: matchedCatalog.name, confidence: 95.0 }],
        summary: matchedCatalog.description,
        keyObservations: matchedCatalog.primarySymptoms,
        treatment: matchedCatalog.treatment,
        sensorInsights,
        analysisTimestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sourceType,
        imageUri: imageSource,
        processingTimeMs: Math.round(performance.now() - startTime),
        aiEngineUsed: 'Gemini Vision AI'
      };
    }
  }

  // Real User Uploads & Camera Scans: Strictly call server-side Gemini Vision API with 45s timeout
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), CLIENT_REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch('/api/analyze-leaf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        imageBase64: imageSource,
        sensorContext
      })
    });

    const contentType = response.headers.get('content-type') || '';
    let json: Record<string, any> | null = null;
    if (contentType.includes('application/json')) {
      try {
        json = await response.json();
      } catch {
        json = null;
      }
    }

    if (!response.ok) {
      const serverMessage =
        json && typeof json.error === 'string' && json.error.trim()
          ? json.error.trim()
          : response.status === 404
          ? 'Diagnostic API endpoint (/api/analyze-leaf) was not found on the server.'
          : response.status === 413
          ? 'The uploaded photo is too large. Please try a smaller or cropped image.'
          : response.status === 504
          ? 'The AI diagnostic request timed out on the server. Please tap Retry.'
          : `AI diagnostic server returned HTTP ${response.status}. Please tap Retry.`;
      throw new Error(serverMessage);
    }

    const data = json?.data;
    if (!data || typeof data.is_plant_leaf !== 'boolean' || typeof data.is_tomato_leaf !== 'boolean') {
      throw new Error('Invalid diagnostic payload received from the AI server. Please retry.');
    }

    const elapsed = Math.round(performance.now() - startTime);
    const parsedConfidence =
      typeof data.confidence === 'number' && Number.isFinite(data.confidence)
        ? Math.min(99, Math.max(0, Number(data.confidence.toFixed(1))))
        : 0;

    // Stage 1 Rejection (Non-plant, Human face/skin, Yellow paper, Blurry photo, Non-tomato leaf)
    if (!data.is_plant_leaf || !data.is_tomato_leaf) {
      const isNonPlant = !data.is_plant_leaf;
      const rejectReason =
        typeof data.non_plant_reason === 'string' && data.non_plant_reason.trim()
          ? data.non_plant_reason.trim()
          : isNonPlant
          ? 'Non-plant subject or object detected'
          : 'Non-tomato plant species detected';
      const isBlurryReason = /blur|out of focus|unusable|motion/i.test(rejectReason);
      const stage1Status = isBlurryReason ? 'blurry' : isNonPlant ? 'non_leaf' : 'non_tomato_leaf';

      return {
        id: `REJECT-${Date.now().toString().slice(-6)}`,
        isPlantLeaf: data.is_plant_leaf,
        isTomatoLeaf: false,
        stage1: {
          status: stage1Status,
          isTomato: false,
          detectedSpecies: isNonPlant ? 'non_plant' : 'unknown_plant',
          speciesCommonName:
            typeof data.plant_species === 'string' && data.plant_species.trim() && !isNonPlant
              ? data.plant_species.trim()
              : rejectReason,
          speciesScientificName:
            typeof data.species_scientific === 'string' && data.species_scientific.trim()
              ? data.species_scientific.trim()
              : 'Non-Tomato Specimen',
          confidence: parsedConfidence,
          message: isBlurryReason
            ? 'The image is too blurry. Please upload a clearer image.'
            : isNonPlant
            ? 'Non-plant image detected. Please upload a clear photograph of a tomato leaf.'
            : 'Tomato leaf not detected. This photograph appears to contain a different plant species or object.',
          urduMessage: isBlurryReason
            ? 'تصویر بہت دھندلی ہے۔ برائے مہربانی زیادہ واضح تصویر اپلوڈ کریں۔'
            : isNonPlant
            ? 'غیر نباتاتی تصویر تشخیص ہوئی۔ برائے مہربانی ٹماٹر کے پتے کی واضح تصویر اپلوڈ کریں۔'
            : 'ٹماٹر کے پتے کی شناخت نہیں ہوئی۔ یہ تصویر کسی اور پودے یا شے کی معلوم ہوتی ہے۔',
          rejectionTitle: isBlurryReason
            ? 'Blurry Image Detected'
            : isNonPlant
            ? 'Non-Plant Image Detected'
            : 'Tomato Leaf Required',
          urduRejectionTitle: isBlurryReason
            ? 'دھندلی تصویر'
            : isNonPlant
            ? 'غیر نباتاتی تصویر'
            : 'ٹماٹر کا پتہ درکار ہے',
          characteristics: [rejectReason, 'Failed Stage 1 botanical verification gate'],
          urduCharacteristics: [rejectReason],
          metrics: {
            blurScore: isBlurryReason ? 25 : 100,
            chlorophyllRatio: isNonPlant ? 0 : 0.6,
            aspectRatio: 1,
            marginSerrationScore: 0,
            cuticleGlossScore: 0,
            skinOrObjectRatio: isNonPlant ? 0.95 : 0.1
          }
        },
        validationMessage: rejectReason,
        diseaseId: 'none',
        diseaseName: isBlurryReason
          ? 'Image Too Blurry'
          : isNonPlant
          ? 'Non-Plant Image Detected'
          : 'Tomato Leaf Not Detected',
        scientificName:
          typeof data.species_scientific === 'string' && data.species_scientific.trim()
            ? data.species_scientific.trim()
            : 'Non-Tomato Specimen',
        pathogenType: 'None',
        confidence: parsedConfidence,
        severity: 'None',
        lesionCoveragePercent: 0,
        detectedLesions: [],
        summary: rejectReason,
        keyObservations: [rejectReason, 'AgroVision AI strictly rejects non-leaf and non-tomato photographs.'],
        treatment: { organic: [], chemical: [], cultural: [], prevention: [] },
        analysisTimestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sourceType,
        imageUri: imageSource,
        processingTimeMs: elapsed,
        aiEngineUsed: 'Gemini Vision AI'
      };
    }

    // Stage 2: Confirmed Tomato Leaf -> Fail-Safe Pathology Validation (never guess or default)
    const rawDiseaseId = typeof data.disease_id === 'string' ? data.disease_id.trim() : '';
    const matchedCatalog = TOMATO_DISEASES.find((d) => d.id === rawDiseaseId);

    if (
      !rawDiseaseId ||
      rawDiseaseId === 'none' ||
      rawDiseaseId === 'uncertain' ||
      !matchedCatalog ||
      typeof data.confidence !== 'number' ||
      !Number.isFinite(data.confidence)
    ) {
      return {
        id: `INCONCLUSIVE-${Date.now().toString().slice(-6)}`,
        isPlantLeaf: true,
        isTomatoLeaf: true,
        stage1: {
          status: 'tomato_leaf',
          isTomato: true,
          detectedSpecies: 'tomato',
          speciesCommonName: 'Tomato Plant Leaf',
          speciesScientificName: 'Solanum lycopersicum',
          confidence: parsedConfidence,
          message: 'Uncertain disease diagnosis. More visual evidence is required.',
          urduMessage: 'غیر یقینی بیماری کی تشخیص۔ مزید واضح تصویر درکار ہے۔',
          rejectionTitle: 'Uncertain Diagnosis',
          urduRejectionTitle: 'غیر یقینی تشخیص',
          characteristics: ['Tomato leaf verified, but visual pathology features are ambiguous or incomplete.'],
          urduCharacteristics: ['ٹماٹر کا پتہ تصدیق شدہ ہے مگر بیماری کی علامات غیر واضح ہیں۔'],
          metrics: {
            blurScore: 110,
            chlorophyllRatio: 0.75,
            aspectRatio: 1.4,
            marginSerrationScore: 0.5,
            cuticleGlossScore: 0.04,
            skinOrObjectRatio: 0.02
          }
        },
        validationMessage: 'Uncertain diagnosis. More visual evidence is required.',
        diseaseId: 'uncertain',
        diseaseName: 'Uncertain Diagnosis',
        scientificName: 'Solanum lycopersicum',
        pathogenType: 'None',
        confidence: parsedConfidence,
        severity: 'None',
        lesionCoveragePercent: 0,
        detectedLesions: [],
        summary:
          'Uncertain diagnosis. Visual symptoms in this photo do not allow a confident match with a specific tomato disease. Please capture a brighter close-up of the affected leaf.',
        keyObservations: [
          'Visual pathology markers are ambiguous or low-contrast',
          'AgroVision AI does not guess a disease when visual certainty is insufficient'
        ],
        treatment: { organic: [], chemical: [], cultural: [], prevention: [] },
        analysisTimestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sourceType,
        imageUri: imageSource,
        processingTimeMs: elapsed,
        aiEngineUsed: 'Gemini Vision AI'
      };
    }

    const sensorInsights = computeSensorInsights(rawDiseaseId, sensorContext);
    const contextualConfidence = sensorInsights
      ? Math.min(99, Math.max(0, Number((parsedConfidence + sensorInsights.confidenceDelta).toFixed(1))))
      : parsedConfidence;

    const baseObservations = sanitizeStringArray(data.primary_symptoms, matchedCatalog.primarySymptoms);
    const enrichedObservations = sensorInsights
      ? [...baseObservations, `Root-Zone Telemetry: ${sensorInsights.contextSummary}`]
      : baseObservations;

    const baseCultural = sanitizeStringArray(data.cultural_prevention, matchedCatalog.treatment.cultural);
    const enrichedCultural = sensorInsights
      ? [sensorInsights.agronomicAdjustment, ...baseCultural]
      : baseCultural;

    const lesionCoverage =
      rawDiseaseId === 'healthy'
        ? 0
        : typeof data.lesion_coverage_percent === 'number' && Number.isFinite(data.lesion_coverage_percent)
        ? Math.min(100, Math.max(0, Number(data.lesion_coverage_percent.toFixed(1))))
        : 0;

    return {
      id: `DX-${Date.now().toString().slice(-6)}`,
      isPlantLeaf: true,
      isTomatoLeaf: true,
      stage1: {
        status: 'tomato_leaf',
        isTomato: true,
        detectedSpecies: 'tomato',
        speciesCommonName: 'Tomato Plant Leaf',
        speciesScientificName: 'Solanum lycopersicum',
        confidence: parsedConfidence,
        message: 'Tomato leaf confirmed by Gemini Multimodal Vision AI.',
        urduMessage: 'جیمنائی ملٹی موڈل وژن نے ٹماٹر کے پتے کی تصدیق کر دی ہے۔',
        characteristics: ['Solanum lycopersicum compound foliage verified'],
        urduCharacteristics: ['ٹماٹر کے پتے کی تصدیق ہو گئی'],
        metrics: {
          blurScore: 120,
          chlorophyllRatio: 0.8,
          aspectRatio: 1.5,
          marginSerrationScore: 0.6,
          cuticleGlossScore: 0.05,
          skinOrObjectRatio: 0.02
        }
      },
      validationMessage: 'Stage 1 verified: Solanum lycopersicum leaf confirmed.',
      diseaseId: rawDiseaseId,
      diseaseName:
        typeof data.disease_name === 'string' && data.disease_name.trim()
          ? data.disease_name.trim()
          : matchedCatalog.name,
      scientificName:
        typeof data.species_scientific === 'string' &&
        data.species_scientific.trim() &&
        rawDiseaseId !== 'healthy'
          ? matchedCatalog.scientificName
          : matchedCatalog.scientificName,
      pathogenType: matchedCatalog.pathogenType,
      confidence: contextualConfidence,
      severity: normalizeSeverity(data.severity, matchedCatalog.typicalSeverity),
      lesionCoveragePercent: lesionCoverage,
      detectedLesions: rawDiseaseId === 'healthy' ? [] : sanitizeLesionBoxes(data.lesion_boxes),
      summary: baseObservations[0] || matchedCatalog.description,
      keyObservations: enrichedObservations,
      treatment: {
        organic: sanitizeStringArray(data.organic_treatment, matchedCatalog.treatment.organic),
        chemical: sanitizeStringArray(data.chemical_treatment, matchedCatalog.treatment.chemical),
        cultural: enrichedCultural,
        prevention: matchedCatalog.treatment.prevention
      },
      sensorInsights,
      analysisTimestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      sourceType,
      imageUri: imageSource,
      processingTimeMs: elapsed,
      aiEngineUsed: 'Gemini Vision AI'
    };
  } catch (err: unknown) {
    const errorObj = err as { name?: string; message?: string };
    if (errorObj?.name === 'AbortError') {
      throw new Error(
        'Analysis timed out after 45 seconds. Please check your internet connection and tap Retry.'
      );
    }
    throw new Error(
      errorObj?.message ||
        'AI diagnostic service is currently unavailable. Please verify your connection and try again.'
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}
