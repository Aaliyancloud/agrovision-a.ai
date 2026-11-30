export type MascotMood =
  | 'guide'
  | 'tease'
  | 'tongue'
  | 'happy'
  | 'laugh'
  | 'sarcastic'
  | 'angry'
  | 'shocked'
  | 'sleepy'
  | 'idle-funny';

export type MascotPersonaMode = 'helpful' | 'sarcastic';

export interface MascotCreditCardInfo {
  id: string;
  name: string;
  urduName: string;
  role: string;
  urduRole: string;
  isSupervisor?: boolean;
}

export interface MascotEventPayload {
  mood: MascotMood;
  en: string;
  ur: string;
  /** Optional polite/supportive variant shown when user selects Helpful Mode */
  helpful?: {
    mood?: MascotMood;
    en: string;
    ur: string;
  };
  /** Optional priority override duration in ms before reverting to scroll-stage tour dialogue */
  durationMs?: number;
  /** 'high' (clicks, scan results, errors) cannot be interrupted early by 'passive' hover/scroll */
  priority?: 'high' | 'passive';
  /** Optional pointing direction override while reacting */
  pointDirection?: 'left' | 'right' | 'wave';
  /** Trigger a bouncy jelly jiggle + floating word/emoji burst */
  jiggle?: boolean;
  /** Custom floating burst tags e.g. ['HEHE!', 'OYE!!', '🍅'] */
  burstTags?: string[];
  /** Optional cute synth chime kind */
  sound?: 'giggle' | 'drama' | 'boop' | 'spin' | 'grumpy';
  /** Marks event as coming from an actual leaf scan so idle scan-taunts stop */
  isScanEvent?: boolean;
  /** Dynamic Project Credits card interaction metadata */
  creditCard?: MascotCreditCardInfo;
}

interface RoleSnippet {
  en: string;
  ur: string;
}

interface DynamicRolePool {
  mood: MascotMood;
  helpfulMood: MascotMood;
  tags: string[];
  openers: RoleSnippet[];
  middles: RoleSnippet[];
  tails: RoleSnippet[];
  helpful: RoleSnippet;
}

export function composeCreditCardReaction(
  card: MascotCreditCardInfo,
  seed: number
): {
  mood: MascotMood;
  en: string;
  ur: string;
  helpful: { mood: MascotMood; en: string; ur: string };
  burstTags: string[];
  pointDirection: 'left' | 'right' | 'wave';
  sound: 'giggle' | 'boop';
} {
  const supervisorNameEn = card.name.includes('Bhutto') ? card.name : `${card.name} Bhutto`;
  const supervisorNameUr = card.urduName.includes('بھٹو') ? card.urduName : `${card.urduName} بھٹو`;

  const pools: Record<string, DynamicRolePool> = {
    supervisor: {
      mood: 'sarcastic',
      helpfulMood: 'guide',
      tags: ['BUSY BOSS!', '📋', '⏰'],
      openers: [
        {
          en: `Lo ji, Boss ${supervisorNameEn} aa gaye!`,
          ur: `لو جی، باس ${supervisorNameUr} آ گئے!`,
        },
        {
          en: `Ye hain Supervisor ${supervisorNameEn} —`,
          ur: `یہ ہیں سپروائزر ${supervisorNameUr} —`,
        },
      ],
      middles: [
        {
          en: `bade busy log hain bhai — badi mushkil se time dete hain, team ko time hi nahi milta in se! Lekin jo bhi hai, achanak aa ke kaam pooch hi lete hain! 😅📋`,
          ur: `بڑے مصروف لوگ ہیں بھائی — بڑی مشکل سے وقت دیتے ہیں، ٹیم کو ٹائم ہی نہیں ملتا ان سے! لیکن جو بھی ہے، اچانک آ کر کام پوچھ ہی لیتے ہیں! 😅📋`,
        },
        {
          en: `in se time lena matlab Eid ka chaand dekhna — har waqt full busy rehte hain, phir achanak kehte hain "kal tak report dikhao"! ⏰😏`,
          ur: `ان سے وقت لینا گویا عید کا چاند دیکھنا — ہر وقت فل بزی رہتے ہیں، پھر اچانک کہتے ہیں کل تک رپورٹ دکھاؤ! ⏰😏`,
        },
      ],
      tails: [
        {
          en: `Tum bhi seedhe baitho, kahin tumhari attendance sirf card palatne mein na lag jaye!`,
          ur: `تم بھی سیدھے بیٹھو، کہیں تمہاری حاضری صرف کارڈ پلٹنے میں نہ لگ جائے!`,
        },
        {
          en: `Chalo jaldi koi patta scan karo, warna boss poochenge abhi tak kya kar rahe the!`,
          ur: `چلو جلدی کوئی پتہ اسکین کرو، ورنہ باس پوچھیں گے ابھی تک کیا کر رہے تھے!`,
        },
      ],
      helpful: {
        en: `${supervisorNameEn} is the Project Supervisor, checking progress milestones and guiding AgroVision AI. 📋🌿`,
        ur: `${supervisorNameUr} پروجیکٹ سپروائزر ہیں جو ایگرو وژن اے آئی کی پیش رفت اور تعلیمی رہنمائی کی نگرانی کرتے ہیں۔ 📋🌿`,
      },
    },
    lead: {
      mood: 'tease',
      helpfulMood: 'guide',
      tags: ['TEAM LEAD', '📋', '🌿'],
      openers: [
        { en: `Ye hain ${card.name}, Team Lead —`, ur: `یہ ہیں ${card.urduName}، ٹیم لیڈ —` },
        { en: `${card.name} (Team Lead) —`, ur: `${card.urduName} (ٹیم لیڈ) —` },
      ],
      middles: [
        {
          en: `group mein deadlines aur tasks ki list yaad dilate rehte hain, sab ki tarah apna barabar ka hissa nibhaya hai.`,
          ur: `گروپ میں ڈیڈ لائنز اور کام کی فہرست یاد دلاتے رہتے ہیں، سب کی طرح اپنا برابر کا حصہ نبھایا ہے۔`,
        },
        {
          en: `bas team coordination aur progress check sambhalte hain — seedha saadha apna kaam kiya hai inhone bhi.`,
          ur: `بس ٹیم کوآرڈینیشن اور پروگریس چیک سنبھالتے ہیں — سیدھا سادھا اپنا کام کیا ہے انہوں نے بھی۔`,
        },
      ],
      tails: [
        {
          en: `Aur tum bas cards palat ke time pass kar rahe ho, koi patta bhi scan kar lo! 🙂`,
          ur: `اور تم بس کارڈ پلٹ کر ٹائم پاس کر رہے ہو، کوئی پتہ بھی اسکین کر لو! 🙂`,
        },
        {
          en: `Ab tumhara cursor thak jaye toh scan button bhi daba lena! 😏`,
          ur: `اب تمہارا کرسر تھک جائے تو اسکین بٹن بھی دبا لینا! 😏`,
        },
      ],
      helpful: {
        en: `${card.name} coordinates team tasks, milestones, and workflow tracking. 📌🌿`,
        ur: `${card.urduName} ٹیم کے کام، مراحل اور ورک فلو کی ہم آہنگی سنبھالتے ہیں۔ 📌🌿`,
      },
    },
    developer: {
      mood: 'sarcastic',
      helpfulMood: 'guide',
      tags: ['DEVELOPER', '💻', '🍅'],
      openers: [
        { en: `Ye hain ${card.name}, Developer —`, ur: `یہ ہیں ${card.urduName}، ڈویلپر —` },
        { en: `${card.name} (Web & AI Developer) —`, ur: `${card.urduName} (ویب اور اے آئی ڈویلپر) —` },
      ],
      middles: [
        {
          en: `site, scanner aur technical kaam inhone banaya hai. Sab ki tarah barabar apna hissa daala hai inhone bhi.`,
          ur: `ویب سائٹ، اسکینر اور ٹیکنیکل کام انہوں نے بنایا ہے۔ سب کی طرح برابر اپنا حصہ ڈالا ہے انہوں نے بھی۔`,
        },
        {
          en: `code aur AI scanner wala hissa inhone sambhala hai — team mein sab ne mil jul kar apna apna kaam kiya hai.`,
          ur: `کوڈ اور اے آئی اسکینر والا حصہ انہوں نے سنبھالا ہے — ٹیم میں سب نے مل جل کر اپنا اپنا کام کیا ہے۔`,
        },
      ],
      tails: [
        {
          en: `Aur tum bas aaraam se baith ke free mein buttons dabate ja rahe ho! 💻😏`,
          ur: `اور تم بس آرام سے بیٹھ کر مفت میں بٹن دباتے جا رہے ہو! 💻😏`,
        },
        {
          en: `Kam se kam ek tamatar ka patta toh scan karke dekh lo yaar! 😜🍅`,
          ur: `کم از کم ایک ٹماٹر کا پتہ تو اسکین کر کے دیکھ لو یار! 😜🍅`,
        },
      ],
      helpful: {
        en: `${card.name} built the AgroVision web interface and AI scanner integration. 💻🌱`,
        ur: `${card.urduName} نے ایگرو وژن ویب انٹرفیس اور اے آئی اسکینر انٹیگریشن تیار کی۔ 💻🌱`,
      },
    },
    qa: {
      mood: 'sarcastic',
      helpfulMood: 'guide',
      tags: ['QA TEST', '🔍', '🍅'],
      openers: [
        { en: `Ye hain ${card.name}, QA & Live Scanner Tester —`, ur: `یہ ہیں ${card.urduName}، کیو اے اور لائیو اسکینر ٹیسٹر —` },
        { en: `${card.name} (QA & Testing) —`, ur: `${card.urduName} (کیو اے اور ٹیسٹنگ) —` },
      ],
      middles: [
        {
          en: `alag alag patton aur phones pe scanner chala ke check karte rehte hain. Team mein sab ke barabar ka hissa hai inka bhi.`,
          ur: `الگ الگ پتوں اور فونز پر اسکینر چلا کر چیک کرتے رہتے ہیں۔ ٹیم میں سب کے برابر کا حصہ ہے ان کا بھی۔`,
        },
        {
          en: `live testing aur galtiyan check karne wala kaam inhone kiya — sab ne mil ke apna hissa poora kiya hai.`,
          ur: `لائیو ٹیسٹنگ اور غلطیاں چیک کرنے والا کام انہوں نے کیا — سب نے مل کر اپنا حصہ پورا کیا ہے۔`,
        },
      ],
      tails: [
        {
          en: `Unhon ne kam se kam scanner check toh kiya, tum toh bas cards ghooma rahe ho! 😂`,
          ur: `انہوں نے کم از کم اسکینر چیک تو کیا، تم تو بس کارڈ گھما رہے ہو! 😂`,
        },
        {
          en: `Ab tum bhi ek scan test karke dekh lo bhai! 🔍`,
          ur: `اب تم بھی ایک اسکین ٹیسٹ کر کے دیکھ لو بھائی! 🔍`,
        },
      ],
      helpful: {
        en: `${card.name} tests live leaf scanning across tomato samples and devices. 🔍🌿`,
        ur: `${card.urduName} مختلف نمونوں اور ڈیوائسز پر لائیو اسکینر کی جانچ کرتے ہیں۔ 🔍🌿`,
      },
    },
    coresearcher: {
      mood: 'sarcastic',
      helpfulMood: 'guide',
      tags: ['DATASET', '📸', '🌿'],
      openers: [
        { en: `Ye hain ${card.name}, Researcher & Dataset —`, ur: `یہ ہیں ${card.urduName}، ریسرچر اور ڈیٹا سیٹ —` },
        { en: `${card.name} (Research & Dataset) —`, ur: `${card.urduName} (ریسرچ اور ڈیٹا سیٹ) —` },
      ],
      middles: [
        {
          en: `patton ki tasveerein aur bimariyon ki maloomat ikatthi ki hain. Team mein sab ke barabar apna hissa nibhaya inhone bhi.`,
          ur: `پتوں کی تصویریں اور بیماریوں کی معلومات اکٹھی کی ہیں۔ ٹیم میں سب کے برابر اپنا حصہ نبھایا انہوں نے بھی۔`,
        },
        {
          en: `healthy aur bimar patton ka data set tayyar karne mein madad ki — sab ne barabar mehnat ki hai.`,
          ur: `صحت مند اور بیمار پتوں کا ڈیٹا سیٹ تیار کرنے میں مدد کی — سب نے برابر محنت کی ہے۔`,
        },
      ],
      tails: [
        {
          en: `Unhon ne kam se kam patte toh dhoondhe, tum toh khaali haath click kar rahe ho! 😏`,
          ur: `انہوں نے کم از کم پتے تو ڈھونڈے، تم تو خالی ہاتھ کلک کر رہے ہو! 😏`,
        },
        {
          en: `Ab tum bhi ek patte ki photo daal ke check karo na! 🍅`,
          ur: `اب تم بھی ایک پتے کی تصویر ڈال کر چیک کرو نا! 🍅`,
        },
      ],
      helpful: {
        en: `${card.name} supports botanical research and tomato leaf dataset organization. 🌿📸`,
        ur: `${card.urduName} نباتاتی تحقیق اور ٹماٹر کے پتوں کے ڈیٹا سیٹ کی ترتیب میں مدد کرتے ہیں۔ 🌿📸`,
      },
    },
    strategist: {
      mood: 'tongue',
      helpfulMood: 'guide',
      tags: ['DOCS', '✍️', '📄'],
      openers: [
        { en: `Ye hain ${card.name}, Documentation & Content —`, ur: `یہ ہیں ${card.urduName}، دستاویزات اور کنٹینٹ —` },
        { en: `${card.name} (Docs & Content) —`, ur: `${card.urduName} (دستاویزات اور کنٹینٹ) —` },
      ],
      middles: [
        {
          en: `project ki reports aur likhne wala kaam inhone sambhala hai. Sab ki tarah team mein barabar ka hissa hai inka bhi.`,
          ur: `پروجیکٹ کی رپورٹس اور لکھنے والا کام انہوں نے سنبھالا ہے۔ سب کی طرح ٹیم میں برابر کا حصہ ہے ان کا بھی۔`,
        },
        {
          en: `saari files aur presentation ka content inhone tayyar kiya — har member ne apna hissa barabar diya hai.`,
          ur: `ساری فائلیں اور پریزنٹیشن کا مواد انہوں نے تیار کیا — ہر رکن نے اپنا حصہ برابر دیا ہے۔`,
        },
      ],
      tails: [
        {
          en: `Unhon ne kam se kam likha toh sahi, tum toh bas mouse hila ke parh rahe ho! 😜`,
          ur: `انہوں نے کم از کم لکھا تو سہی، تم تو بس ماؤس ہلا کر پڑھ رہے ہو! 😜`,
        },
        {
          en: `Chalo ab parh liya toh scan button bhi daba lo! 😂`,
          ur: `چلو اب پڑھ لیا تو اسکین بٹن بھی دبا لو! 😂`,
        },
      ],
      helpful: {
        en: `${card.name} prepares technical documentation and project presentation materials. 📄✨`,
        ur: `${card.urduName} تکنیکی دستاویزات اور پروجیکٹ پریزنٹیشن کا مواد تیار کرتے ہیں۔ 📄✨`,
      },
    },
  };

  const pool = pools[card.id] ?? pools.lead;
  const opener = pool.openers[seed % pool.openers.length];
  const middle = pool.middles[Math.floor(seed / pool.openers.length) % pool.middles.length];
  const tail = pool.tails[(seed + 1) % pool.tails.length];

  return {
    mood: pool.mood,
    en: `${opener.en} ${middle.en} ${tail.en}`,
    ur: `${opener.ur} ${middle.ur} ${tail.ur}`,
    helpful: {
      mood: pool.helpfulMood,
      en: pool.helpful.en,
      ur: pool.helpful.ur,
    },
    burstTags: pool.tags,
    pointDirection: card.isSupervisor ? 'wave' : 'left',
    sound: pool.mood === 'tongue' ? 'giggle' : 'boop',
  };
}

const MASCOT_EVENT_NAME = 'agrovision:mascot';
const MASCOT_PERSONA_EVENT = 'agrovision:mascot-persona';
export const MASCOT_PERSONA_STORAGE_KEY = 'agrovision_mascot_persona';

export function getMascotPersona(): MascotPersonaMode {
  if (typeof window === 'undefined') return 'sarcastic';
  try {
    const saved = window.localStorage.getItem(MASCOT_PERSONA_STORAGE_KEY);
    return saved === 'helpful' ? 'helpful' : 'sarcastic';
  } catch {
    return 'sarcastic';
  }
}

export function setMascotPersona(mode: MascotPersonaMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MASCOT_PERSONA_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota / private mode restrictions
  }
  window.dispatchEvent(new CustomEvent<MascotPersonaMode>(MASCOT_PERSONA_EVENT, { detail: mode }));
}

export function subscribeMascotPersona(
  handler: (mode: MascotPersonaMode) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<MascotPersonaMode>;
    if (customEvent.detail === 'helpful' || customEvent.detail === 'sarcastic') {
      handler(customEvent.detail);
    }
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === MASCOT_PERSONA_STORAGE_KEY && (e.newValue === 'helpful' || e.newValue === 'sarcastic')) {
      handler(e.newValue);
    }
  };
  window.addEventListener(MASCOT_PERSONA_EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(MASCOT_PERSONA_EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function emitMascotEvent(payload: MascotEventPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<MascotEventPayload>(MASCOT_EVENT_NAME, { detail: payload }));
}

export function subscribeMascotEvents(
  handler: (payload: MascotEventPayload) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<MascotEventPayload>;
    if (customEvent.detail) {
      handler(customEvent.detail);
    }
  };
  window.addEventListener(MASCOT_EVENT_NAME, listener);
  return () => window.removeEventListener(MASCOT_EVENT_NAME, listener);
}
