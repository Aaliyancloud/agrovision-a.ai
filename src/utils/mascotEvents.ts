export type MascotMood =
  | 'guide'
  | 'tease'
  | 'tongue'
  | 'happy'
  | 'laugh'
  | 'sarcastic'
  | 'angry'
  | 'shocked'
  | 'sleepy';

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
  sound?: 'giggle' | 'drama' | 'boop' | 'spin';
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
      tags: ['BOSS!', '📋', '👀'],
      openers: [
        { en: `Lo ji, Boss aa gaye — ${supervisorNameEn}!`, ur: `لو جی، باس آ گئے — ${supervisorNameUr}!` },
        { en: `Supervisor sahab, ${supervisorNameEn} —`, ur: `سپروائزر صاحب، ${supervisorNameUr} —` },
        { en: `Class te project de Head, ${supervisorNameEn} —`, ur: `کلاس اور پروجیکٹ کے ہیڈ، ${supervisorNameUr} —` },
      ],
      middles: [
        {
          en: `upar se "kaam kahan tak pohancha?" pooch ke sab ko seedha rakhte hain, bilkul school check-up vibe! 📋`,
          ur: `اوپر سے "کام کہاں تک پہنچا؟" پوچھ کر سب کو سیدھا رکھتے ہیں، بالکل اسکول چیک اپ والی وائب! 📋`,
        },
        {
          en: `chai peete hue mathaan mathaan nazar maar lete hain ke submission time pe ho rahi hai ya nahi! ☕👀`,
          ur: `چائے پیتے ہوئے اوپر سے نظر مار لیتے ہیں کہ کام وقت پر ہو رہا ہے یا نہیں! ☕👀`,
        },
        {
          en: `ek round maar ke progress check kar lete hain — "kal report dikhao" wala supervisor mood full ON! 🏫`,
          ur: `ایک راؤنڈ لگا کر پروگریس چیک کر لیتے ہیں — "کل رپورٹ دکھاؤ" والا سپروائزر موڈ فل آن! 🏫`,
        },
      ],
      tails: [
        {
          en: `Tum bhi seedhe baitho, kahin tumhari attendance sirf card palatne mein na lag jaye! 😏`,
          ur: `تم بھی سیدھے بیٹھو، کہیں تمہاری حاضری صرف کارڈ پلٹنے میں نہ لگ جائے! 😏`,
        },
        {
          en: `Ab ghoorte kya ho, jaldi koi patta scan karke boss ko dikhao! 🍅`,
          ur: `اب گھورتے کیا ہو، جلدی کوئی پتہ اسکین کر کے باس کو دکھاؤ! 🍅`,
        },
      ],
      helpful: {
        en: `${supervisorNameEn} serves as Project Supervisor, overseeing progress milestones and IT guidance for AgroVision AI. 📋🌿`,
        ur: `${supervisorNameUr} پروجیکٹ سپروائزر ہیں جو ایگرو وژن اے آئی کی پیش رفت اور تعلیمی رہنمائی کی نگرانی کرتے ہیں۔ 📋🌿`,
      },
    },
    lead: {
      mood: 'tease',
      helpfulMood: 'guide',
      tags: ['LEAD', '📌', '📝'],
      openers: [
        { en: `Ye hain ${card.name}, Team Lead —`, ur: `یہ ہیں ${card.urduName}، ٹیم لیڈ —` },
        { en: `Team Lead sahab, ${card.name} —`, ur: `ٹیم لیڈ صاحب، ${card.urduName} —` },
        { en: `${card.name} (Team Lead) —`, ur: `${card.urduName} (ٹیم لیڈ) —` },
      ],
      middles: [
        {
          en: `group mein "bhai kaam kitna hua?" aur deadlines yaad dilane wala normal workflow sambhalte hain. 📌`,
          ur: `گروپ میں "بھائی کام کتنا ہوا؟" اور ڈیڈ لائن یاد دلانے والا نارمل ورک فلو سنبھالتے ہیں۔ 📌`,
        },
        {
          en: `kamm da kamm te gappan dian gappan — tasks list aage peeche karke seedha saadha coordination chalate hain. 📝`,
          ur: `کام کا کام اور گپ شپ ساتھ — ٹاسک لسٹ آگے پیچھے کر کے سادہ سا کوآرڈینیشن چلاتے ہیں۔ 📝`,
        },
        {
          en: `bas normal team coordination aur progress check maarke sab ko line pe rakhte hain, koi extra scene nahi. 🙂`,
          ur: `بس نارمل ٹیم کوآرڈینیشن اور پروگریس چیک کر کے سب کو لائن پر رکھتے ہیں، کوئی اضافی ڈرامہ نہیں۔ 🙂`,
        },
      ],
      tails: [
        {
          en: `Tumhare jaise sirf cursor ghumane walon se toh phir bhi behtar hi chal raha hai! 😏`,
          ur: `تمہارے جیسے صرف کرسر گھمانے والوں سے تو پھر بھی بہتر ہی چل رہا ہے! 😏`,
        },
        {
          en: `Chalo ab bio parh liya ho toh scan pe bhi aao! 🌿`,
          ur: `چلو اب بائیو پڑھ لیا ہو تو اسکین پر بھی آؤ! 🌿`,
        },
      ],
      helpful: {
        en: `${card.name} coordinates team tasks, milestones, and leaf pathology workflow tracking. 📌🌿`,
        ur: `${card.urduName} ٹیم کے کام، مراحل اور پتے کی تحقیق کے ورک فلو کی ہم آہنگی سنبھالتے ہیں۔ 📌🌿`,
      },
    },
    developer: {
      mood: 'tongue',
      helpfulMood: 'happy',
      tags: ['DEV!', 'AI BUILD', '💻'],
      openers: [
        { en: `Asli coding te AI machine yahan hai — ${card.name}!`, ur: `اصلی کوڈنگ اور اے آئی مشین یہاں ہے — ${card.urduName}!` },
        { en: `Ye hai ${card.name}, poora AI, model aur technical build khud banaya —`, ur: `یہ ہے ${card.urduName}، پورا اے آئی، ماڈل اور ٹیکنیکل بلڈ خود بنایا —` },
        { en: `Pichhe ka AI dimagh, scanner aur poori site ${card.name} ne khud code ki —`, ur: `پیچھے کا اے آئی دماغ، اسکینر اور پوری سائٹ ${card.urduName} نے خود کوڈ کی —` },
      ],
      middles: [
        {
          en: `coding, AI pipeline aur bugs isne khud sambhale,`,
          ur: `کوڈنگ، اے آئی ماڈل اور بگز اس نے خود سنبھالے،`,
        },
        {
          en: `din raat technical build khud joda hai isne,`,
          ur: `پورا ٹیکنیکل سسٹم اور ماڈل اس نے خود جوڑا ہے،`,
        },
        {
          en: `asli server te AI model ka bhaar isne khud uthaya,`,
          ur: `اصلی سرور اور اے آئی ماڈل کا بوجھ اس نے خود اٹھایا،`,
        },
      ],
      tails: [
        {
          en: `aur tum bas aaraam se baith ke "tu bass button dabanda reh" wale mood mein click kar rahe ho! 😜💻`,
          ur: `اور تم بس آرام سے بیٹھ کر صرف بٹن دبائے جا رہے ہو! 😜💻`,
        },
        {
          en: `aur aayo te diso — tum screen ke aage baith ke aise click piyo kare ho jaise code tumne likha ho! 😂⌨️`,
          ur: `اور تم اسکرین کے آگے بیٹھ کر ایسے کلک کر رہے ہو جیسے سارا کوڈ تم نے لکھا ہو! 😂⌨️`,
        },
        {
          en: `aur tum muft mein buttons daba daba ke tamasha dekh rahe ho — kam se kam ek patta toh scan kar lo! 😛🍅`,
          ur: `اور تم مفت میں بٹن دبا دبا کر تماشا دیکھ رہے ہو — کم از کم ایک پتہ تو اسکین کر لو! 😛🍅`,
        },
      ],
      helpful: {
        en: `${card.name} engineered the web architecture, 3D tomato experience, and live two-stage AI leaf scanner. 💻🌱`,
        ur: `${card.urduName} نے ویب پلیٹ فارم، 3D تجربہ اور دو مرحلہ جاتی اے آئی اسکینر خود تیار کیا۔ 💻🌱`,
      },
    },
    qa: {
      mood: 'sarcastic',
      helpfulMood: 'guide',
      tags: ['QA CHECK', '🔍', '😏'],
      openers: [
        { en: `${card.name} sahab, QA & Live Scanner Tester —`, ur: `${card.urduName} صاحب، کیو اے اور اسکینر ٹیسٹر —` },
        { en: `Milo ${card.name} se (QA & Testing) —`, ur: `ملو ${card.urduName} سے (کیو اے اور ٹیسٹنگ) —` },
      ],
      middles: [
        {
          en: `uppar uppar ton do-chaar patte scan karke "haan theek chal raha hai" bol dete hain — hath saaf te naam roshan! 🔍`,
          ur: `اوپر اوپر سے دو چار پتے اسکین کر کے "ہاں ٹھیک چل رہا ہے" بول دیتے ہیں — ہلکا پھلکا ٹیسٹ اور نام روشن! 🔍`,
        },
        {
          en: `mathaan mathaan scanner pe casual check maarke beh ke tamasha wekhya, heavy coding se door hi rahe! ☕`,
          ur: `اوپر سے اسکینر پر ہلکا سا چیک مار کر بیٹھ کر تماشا دیکھا، بھاری کوڈنگ سے دور ہی رہے! ☕`,
        },
      ],
      tails: [
        {
          en: `Kam se kam unhon ne 2-3 baar scan toh dabaya, tum toh woh bhi nahi kar rahe! 😂`,
          ur: `کم از کم انہوں نے 2-3 بار اسکین تو دبایا، تم تو وہ بھی نہیں کر رہے! 😂`,
        },
        {
          en: `Aur tum bas cards flip kar ke QA officer ban rahe ho kya?! 😜`,
          ur: `اور تم بس کارڈ پلٹ کر کیو اے آفیسر بن رہے ہو کیا؟! 😜`,
        },
      ],
      helpful: {
        en: `${card.name} handles QA checks and live scanner verification across sample tomato leaves. 🔍🌿`,
        ur: `${card.urduName} نمونوں اور مختلف ڈیوائسز پر لائیو اسکینر کی جانچ کرتے ہیں۔ 🔍🌿`,
      },
    },
    coresearcher: {
      mood: 'sarcastic',
      helpfulMood: 'guide',
      tags: ['DATASET', '📸', '☕'],
      openers: [
        { en: `${card.name}, Researcher & Dataset —`, ur: `${card.urduName}، ریسرچر اور ڈیٹا سیٹ —` },
        { en: `Ye hain ${card.name} (Research & Dataset) —`, ur: `یہ ہیں ${card.urduName} (ریسرچ اور ڈیٹا سیٹ) —` },
      ],
      middles: [
        {
          en: `chand patton ki photos sort karke upar se nazar rakh li, baaqi heavy technical scene se full parhez! 📸`,
          ur: `چند پتوں کی تصاویر ترتیب دے کر اوپر سے نظر رکھ لی، باقی بھاری ٹیکنیکل کام سے فل پرہیز! 📸`,
        },
        {
          en: `utton utton folders check kiye te chai peeke "dataset ready hai" bol diya — suthro kam, thoro aaram! ☕`,
          ur: `اوپر اوپر سے فولڈرز چیک کیے اور چائے پی کر "ڈیٹا سیٹ تیار ہے" بول دیا — آرام سے ہلکا کام! ☕`,
        },
      ],
      tails: [
        {
          en: `Unhon ne kam se kam photos toh dhoondhin, tum toh khaali haath click kar rahe ho! 😏`,
          ur: `انہوں نے کم از کم تصاویر تو ڈھونڈیں، تم تو خالی ہاتھ کلک کر رہے ہو! 😏`,
        },
        {
          en: `Ab tum bhi ek photo daal do warna bas cards hi ghoorte rahoge! 🍅`,
          ur: `اب تم بھی ایک تصویر ڈال دو ورنہ بس کارڈ ہی گھورتے رہو گے! 🍅`,
        },
      ],
      helpful: {
        en: `${card.name} assists with botanical disease research and curating labeled tomato leaf images. 🌿📸`,
        ur: `${card.urduName} پتے کی بیماریوں کی تحقیق اور تصاویر کے ڈیٹا سیٹ کی ترتیب میں مدد کرتے ہیں۔ 🌿📸`,
      },
    },
    strategist: {
      mood: 'tongue',
      helpfulMood: 'guide',
      tags: ['DOCS', '✍️', '😜'],
      openers: [
        { en: `${card.name} sahab, Docs & Content Creator —`, ur: `${card.urduName} صاحب، دستاویزات اور مواد —` },
        { en: `Ye hain ${card.name} (Documentation & Content) —`, ur: `یہ ہیں ${card.urduName} (دستاویزات اور کنٹینٹ) —` },
      ],
      middles: [
        {
          en: `do-chaar headings aur slides likh ke mathaan mathaan dekh-bhal ki, hath na paya te hissa barabar! ✍️`,
          ur: `دو چار ہیڈنگز اور سلائیڈز لکھ کر اوپر سے دیکھ بھال کی، ہلکا سا حصہ ڈال کر برابر شریک! ✍️`,
        },
        {
          en: `uppar uppar ton notes aur PDF bana ke coding wali garmi se side pe hi rahe — changa bhala chill scene! 📄`,
          ur: `اوپر اوپر سے نوٹس اور پی ڈی ایف بنا کر کوڈنگ والی گرمی سے سائیڈ پر ہی رہے — اچھا خاصا چل سین! 📄`,
        },
      ],
      tails: [
        {
          en: `Unhon ne kam se kam 2 line toh likhi, tum toh sirf mouse hila rahe ho! 😜`,
          ur: `انہوں نے کم از کم 2 لائنیں تو لکھیں، تم تو صرف ماؤس ہلا رہے ہو! 😜`,
        },
        {
          en: `Chalo ab parh liya toh scan button pe bhi haath maar lo! 😂🍅`,
          ur: `چلو اب پڑھ لیا تو اسکین بٹن پر بھی ہاتھ مار لو! 😂🍅`,
        },
      ],
      helpful: {
        en: `${card.name} prepares project documentation, research summaries, and bilingual content guides. 📄✨`,
        ur: `${card.urduName} پروجیکٹ کی دستاویزات، تحقیقی خلاصے اور رہنما مواد تیار کرتے ہیں۔ 📄✨`,
      },
    },
  };

  const pool = pools[card.id] ?? pools.lead;
  const opener = pool.openers[seed % pool.openers.length];
  const middle = pool.middles[(seed * 2 + 1) % pool.middles.length];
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
