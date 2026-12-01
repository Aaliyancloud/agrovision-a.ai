import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useMotion } from '../context/MotionContext';
import {
  composeCreditCardReaction,
  getMascotPersona,
  MascotMood,
  MascotPersonaMode,
  subscribeMascotEvents,
  subscribeMascotPersona,
} from '../utils/mascotEvents';
import { playMascotSound } from '../utils/mascotSounds';

interface TourStageConfig {
  id: string;
  selector: string;
  side: 'left' | 'right' | 'center-right' | 'center-left';
  verticalRatio: number; // 0.25 (upper) to 0.78 (lower)
  point: 'left' | 'right' | 'wave';
  mood: MascotMood;
  en: string;
  ur: string;
  helpfulMood: MascotMood;
  helpfulEn: string;
  helpfulUr: string;
}

interface AirParticle {
  id: number;
  x: number;
  y: number;
  size: number;
  dx: number;
  dy: number;
  kind: 'puff' | 'streak';
  angle: number;
}

interface GiggleBurst {
  id: number;
  text: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
}

const TOUR_STAGES: TourStageConfig[] = [
  {
    id: 'hero',
    selector: 'section',
    side: 'right',
    verticalRatio: 0.74,
    point: 'left',
    mood: 'tease',
    en: "Oye hero! Upar 'Scan a Tomato Leaf', Camera ya Upload dabao na — warna main yahin khara ghoorta rahunga! 👀🍅",
    ur: "اوئے ہیرو! اوپر 'ٹماٹر کے پتے کا اسکین'، کیمرہ یا فوٹو اپلوڈ دبائیں — ورنہ میں یہیں کھڑا گھورتا رہوں گا! 👀🍅",
    helpfulMood: 'happy',
    helpfulEn: "Welcome! Tap 'Scan a Tomato Leaf', Camera Scan, or Upload Photo to inspect your tomato leaf health. 🌱🍅",
    helpfulUr: "خوش آمدید! اپنے ٹماٹر کے پتے کا معائنہ کرنے کے لیے 'اسکین'، 'کیمرہ' یا 'تصویر اپلوڈ' بٹن دبائیں۔ 🌱🍅",
  },
  {
    id: 'why-leaves',
    selector: '#why-leaves',
    side: 'left',
    verticalRatio: 0.56,
    point: 'right',
    mood: 'sarcastic',
    en: "Suno bhai! Bimari pehle patte pe aati hai — warna jab tamatar sarh jaega na, tab sirf chatni hi banegi tumhari farming ki! 😂🌿",
    ur: 'سنو بھائی! بیماری پہلے پتے پر آتی ہے — ورنہ جب ٹماٹر سڑ جائے گا نا، تب صرف چٹنی ہی بنے گی! 😂🌿',
    helpfulMood: 'guide',
    helpfulEn: 'Foliage reveals early fungal and viral symptoms days before fruits spoil—catching signs on leaves saves yield. 🌿✨',
    helpfulUr: 'پھل خراب ہونے سے کئی دن پہلے پتے بیماری کی ابتدائی علامات دکھاتے ہیں—وقت پر جانچ فصل بچاتی ہے۔ 🌿✨',
  },
  {
    id: 'weather',
    selector: '#weather',
    side: 'right',
    verticalRatio: 0.52,
    point: 'left',
    mood: 'sarcastic',
    en: "Mausam dekho! Zara 'Sindh Belt' dabao — 78% garmi-nemi mein tum AC mein baithe ho aur bechara tamatar ubal raha hai! 🥵🌦️",
    ur: "موسم دیکھو! ذرا 'سندھ بیلٹ' دباؤ — 78% گرمی نمی میں تم اے سی میں بیٹھے ہو اور بیچارہ ٹماٹر ابل رہا ہے! 🥵🌦️",
    helpfulMood: 'guide',
    helpfulEn: "Switch microclimate zones like Punjab Plains or Sindh Belt to preview real-time blight humidity alerts. 🌦️📊",
    helpfulUr: 'پنجاب یا سندھ بیلٹ منتخب کر کے نمی اور جھلساؤ کے موسمی خطرات کا فوری جائزہ لیں۔ 🌦️📊',
  },
  {
    id: 'inside-leaf',
    selector: '#inside-leaf',
    side: 'left',
    verticalRatio: 0.58,
    point: 'right',
    mood: 'guide',
    en: "X-Ray chashma pehn lo! Chalo patte ke andar jhaank ke dekhein ke fungus tumhari laaparwahi pe party kahan kar rahi hai! 🔍🔬",
    ur: 'ایکس رے چشمہ پہن لو! چلو پتے کے اندر جھانک کر دیکھیں کہ فنگس تمہاری لاپرواہی پر پارٹی کہاں کر رہی ہے! 🔍🔬',
    helpfulMood: 'guide',
    helpfulEn: 'Explore cellular leaf layers here to understand how lesions disrupt chlorophyll and moisture transport. 🔍🔬',
    helpfulUr: 'پتے کی اندرونی تہوں کا معائنہ کریں تاکہ سمجھ سکیں کہ دھبے کلوروفل اور خلیات کو کیسے متاثر کرتے ہیں۔ 🔍🔬',
  },
  {
    id: 'smart-sensors',
    selector: '#smart-sensors',
    side: 'right',
    verticalRatio: 0.48,
    point: 'left',
    mood: 'sarcastic',
    en: "Mitti ke sliders hilao! Subah shaam balti bhar ke pani daal dete ho, phir kehte ho 'pata nahi roots kyun gal gayin'! 💧🤣",
    ur: 'مٹی کے سلائیڈر ہلاؤ! صبح شام بالٹی بھر پانی ڈال دیتے ہو، پھر کہتے ہو پتا نہیں جڑیں کیوں گل گئیں! 💧🤣',
    helpfulMood: 'guide',
    helpfulEn: 'Adjust Soil Moisture and Soil pH sliders to correlate root-zone stress with your leaf scan results. 💧🧪',
    helpfulUr: 'مٹی کی نمی اور پی ایچ کے سلائیڈر سیٹ کریں تاکہ جڑوں کے دباؤ کا تشخیص سے درست تعلق جڑ سکے۔ 💧🧪',
  },
  {
    id: 'care-library',
    selector: '#care-library',
    side: 'left',
    verticalRatio: 0.54,
    point: 'right',
    mood: 'guide',
    en: "Tamatar Hospital khul gaya! Yahan 10 bimarion ka desi ilaj aur neem spray recipes free mil rahi hain — Google ke totke chhodo! 🏥🌿",
    ur: 'ٹماٹر ہسپتال کھل گیا! یہاں 10 بیماریوں کا دیسی علاج اور نیم اسپرے نسخے مفت مل رہے ہیں — گوگل کے ٹوٹکے چھوڑو! 🏥🌿',
    helpfulMood: 'happy',
    helpfulEn: 'Browse all 10 tomato conditions with verified organic care recipes and tap any card to test in the scanner. 🏥🌿',
    helpfulUr: 'تمام 10 بیماریوں کی علامات اور نامیاتی علاج کی تراکیب یہاں دیکھیں اور براہِ راست اسکینر میں ٹیسٹ کریں۔ 🏥🌿',
  },
  {
    id: 'diagnostic',
    selector: '#diagnostic',
    side: 'right',
    verticalRatio: 0.34,
    point: 'left',
    mood: 'tease',
    en: "Aa gaye Scan button pe! Yaar ek patta scan karke toh dekho maza aaega — warna main yahin khara ghoorta rahunga! Aam ya chappal ki photo daali toh Stage 1 bouncer bahar phenk dega! 😎📸",
    ur: 'آ گئے اسکین سیکشن پر! یار ایک پتہ اسکین کر کے تو دیکھو مزہ آئے گا — ورنہ میں یہیں کھڑا گھورتا رہوں گا! آم یا غلط تصویر ڈالی تو باؤنسر باہر پھینک دے گا! 😎📸',
    helpfulMood: 'happy',
    helpfulEn: 'Ready to scan! Choose a test leaf, upload a photo, or open your live camera for two-stage AI verification. 📸✨',
    helpfulUr: 'اسکین کے لیے تیار! نمونہ منتخب کریں، تصویر اپلوڈ کریں یا لائیو کیمرہ کھول کر دو مرحلہ جاتی تشخیص حاصل کریں۔ 📸✨',
  },
  {
    id: 'how-ai-sees',
    selector: '#how-ai-sees',
    side: 'left',
    verticalRatio: 0.55,
    point: 'right',
    mood: 'sarcastic',
    en: "AI tumhari tarah tukka nahi maarta bhai! Pehle check karta hai ke tamatar hai bhi ya nahi, phir doctor ban ke ilaj batata hai! 🧠✨",
    ur: 'اے آئی تمہاری طرح تکا نہیں مارتا بھائی! پہلے چیک کرتا ہے کہ ٹماٹر ہے بھی یا نہیں، پھر ڈاکٹر بن کر علاج بتاتا ہے! 🧠✨',
    helpfulMood: 'guide',
    helpfulEn: 'Step-by-step look inside our two-stage botanical filter and Vision Transformer pathology classifier. 🧠🔬',
    helpfulUr: 'ہمارے دو مرحلہ جاتی نباتاتی فلٹر اور وژن ٹرانسفارمر تشخیصی نظام کے کام کرنے کا طریقہ یہاں دیکھیں۔ 🧠🔬',
  },
  {
    id: 'questions',
    selector: '#questions',
    side: 'right',
    verticalRatio: 0.52,
    point: 'left',
    mood: 'guide',
    en: "Dimagh mein sawal ghoom rahe hain? Yahan saare scientific aur desi jawab likhe hain — thoda parh bhi liya karo! 💡🤓",
    ur: 'دماغ میں سوال گھوم رہے ہیں؟ یہاں سارے سائنسی اور دیسی جواب لکھے ہیں — تھوڑا پڑھ بھی لیا کرو! 💡🤓',
    helpfulMood: 'guide',
    helpfulEn: 'Find clear answers about AI accuracy, non-tomato leaf rejection, offline reliability, and field treatments. 💡📘',
    helpfulUr: 'اے آئی کی درستگی، غیر متعلقہ پتوں کے اصول اور علاج سے متعلق عام سوالات کے جوابات یہاں ملاحظہ کریں۔ 💡📘',
  },
  {
    id: 'project-credits',
    selector: '#project-credits',
    side: 'left',
    verticalRatio: 0.56,
    point: 'right',
    mood: 'sarcastic',
    en: "Milo AgroVision team aur Supervisor Sir Abdul Razak Bhutto se! Sab ne mil ke apna hissa daala hai — kisi bhi card pe hover ya flip karke khud dekh lo! 🎓😏",
    ur: 'ملو ایگرو وژن ٹیم اور سپروائزر سر عبدالرزاق بھٹو سے! سب نے مل کر اپنا حصہ ڈالا ہے — کسی بھی کارڈ پر ہوور یا فلپ کر کے خود دیکھ لو! 🎓😏',
    helpfulMood: 'happy',
    helpfulEn: 'Meet the AgroVision AI research & engineering team. Hover or tap any card to flip and read their role. 🎓✨',
    helpfulUr: 'ایگرو وژن اے آئی کی تحقیقی اور انجینئرنگ ٹیم سے ملیے—تفصیل جاننے کے لیے کسی بھی کارڈ پر کلک کریں۔ 🎓✨',
  },
  {
    id: 'investors',
    selector: '#investors',
    side: 'right',
    verticalRatio: 0.46,
    point: 'left',
    mood: 'happy',
    en: "VIP section! Ye crop experts hamare AgroVision rocket ko upar urra rahe hain — tum bhi ek patta scan karke hissa dalo! 🚀🌱",
    ur: 'وی آئی پی سیکشن! یہ ماہرین ہمارے ایگرو وژن راکٹ کو اوپر اڑا رہے ہیں — تم بھی ایک پتہ اسکین کر کے حصہ ڈالو! 🚀🌱',
    helpfulMood: 'happy',
    helpfulEn: 'Supported by agricultural experts and advisors advancing accessible plant pathology diagnostics. 🚀🌱',
    helpfulUr: 'زرعی ماہرین اور مشیران کا شکریہ جو کسانوں کے لیے جدید تشخیصی ٹیکنالوجی کو ممکن بنا رہے ہیں۔ 🚀🌱',
  },
  {
    id: 'footer',
    selector: 'footer',
    side: 'left',
    verticalRatio: 0.58,
    point: 'wave',
    mood: 'laugh',
    en: "Safar khatam bhai! Ab upar ja ke ek tamatar ka patta toh scan kar lo — warna sirf scroll karke kya medal jeetoge?! Tata hahahaha! 👋😂",
    ur: 'سفر ختم بھائی! اب اوپر جا کر ایک ٹماٹر کا پتہ تو اسکین کر لو — صرف اسکرول کر کے کیا تمغہ جیتو گے؟! ٹاٹا ہاہاہا! 👋😂',
    helpfulMood: 'happy',
    helpfulEn: 'Thanks for exploring AgroVision AI! Scroll back up anytime to scan a leaf or inspect the care library. 👋🍅',
    helpfulUr: 'ایگرو وژن اے آئی دیکھنے کا شکریہ! پتے کا معائنہ کرنے کے لیے کسی بھی وقت اوپر جا سکتے ہیں۔ 👋🍅',
  },
];

interface PersonaLine {
  mood: MascotMood;
  en: string;
  ur: string;
  tags: string[];
}

const TOUCH_SARCASTIC_LINES: PersonaLine[] = [
  {
    mood: 'tongue',
    en: "Hihi! Bhai tera haath itna halka hai ya dil mein itna sukoon? Direct scan daba, yahan mele mein nahi aaya! 😜",
    ur: 'ہی ہی! بھائی تیرا ہاتھ اتنا ہلکا ہے یا دل میں اتنا سکون؟ سیدھا اسکین دبا، یہاں میلے میں نہیں آیا! 😜',
    tags: ['BLEHH!', '😜', '🍅'],
  },
  {
    mood: 'tongue',
    en: "Haha! Wah ji wah, Tomy ko touch kar ke bada top wala kaam kar liya! Ab tamatar ka patta bhi dikha dega ya bas? 😛🍅",
    ur: 'ہاہا! واہ جی واہ، ٹومی کو ٹچ کر کے بڑا توپ والا کام کر لیا! اب ٹماٹر کا پتہ بھی دکھا دے گا یا بس؟ 😛🍅',
    tags: ['WAH JI!', '😛', '🍅'],
  },
  {
    mood: 'laugh',
    en: "Hehe! Hihi! Don't tease me yaar! Mujhe gudgudi hoti hai — apni overwatered tulsi ko ja ke sambhalo pehle! 😂🌿",
    ur: 'ہی ہی! مجھے چھیڑو مت یار! مجھے گدگدی ہوتی ہے — پہلے اپنے زیادہ پانی والے پودے کو سنبھالو! 😂🌿',
    tags: ['HEHE!', 'HIHI!', '🤭'],
  },
  {
    mood: 'sarcastic',
    en: "Chin Tapak Dam Dam! 🪄🍅 Kya lagta hai chhedne se tamatar khud theek ho jaega? Ja ke patta scan karo — warna ye bhi chala jaega jaise woh chali gayi thi! 💔🤣",
    ur: 'چن ٹپک ڈم ڈم! 🪄🍅 کیا لگتا ہے چھیڑنے سے ٹماٹر خود ٹھیک ہو جائے گا؟ جا کر اسکین کرو — ورنہ یہ بھی چلا جائے گا جیسے وہ چلی گئی تھی! 💔🤣',
    tags: ['CHIN TAPAK!', '💔', '🍅'],
  },
  {
    mood: 'sarcastic',
    en: "Wah 'Plant Parent of the Year'! Subah shaam balti bhar paani daal ke kehte ho 'pata nahi roots kyun sadh gayin' — Moye Moye ho gaya tumhara! 🙄💧",
    ur: 'واہ پلانٹ پیرنٹ آف دی ایئر! صبح شام بالٹی بھر پانی ڈال کر کہتے ہو پتا نہیں جڑیں کیوں گل گئیں — موئے موئے ہو گیا تمہارا! 🙄💧',
    tags: ['MOYE MOYE', '🙄', '💧'],
  },
  {
    mood: 'sarcastic',
    en: "Bhai tumhein dekh ke lagta hai plastic ka paudha bhi tumhare ghar mein sookh jaega! Zero skill, full confidence — Scan button dabao chup chap! 🌵😏",
    ur: 'بھائی تمہیں دیکھ کر لگتا ہے پلاسٹک کا پودا بھی تمہارے گھر میں سوکھ جائے گا! جاؤ چپ چاپ اسکین بٹن دباؤ! 🌵😏',
    tags: ['BE-IZZATI!', '🌵', '😏'],
  },
  {
    mood: 'sarcastic',
    en: "Tomato plant drama level: 1000. Aur tumhara gardening talent level: 'Google pe why is leaf yellow search karna'! Khatam Tata Bye-Bye! 🎭😒",
    ur: 'ٹماٹر کا ڈرامہ لیول 1000، اور تمہارا گارڈننگ ٹیلنٹ: گوگل پر پتے پیلے ہونے کی وجہ ڈھونڈنا! ختم ٹاٹا بائے بائے! 🎭😒',
    tags: ['TATA BYE!', '🎭', '😒'],
  },
];

const TOUCH_HELPFUL_LINES: PersonaLine[] = [
  {
    mood: 'happy',
    en: "Hi there! I'm Tomy, your AgroVision guide. Drag me aside anytime if I'm in your way, or tap Scan to inspect a leaf! 🌱😊",
    ur: 'سلام! میں ٹومی ہوں، آپ کا ایگرو وژن گائیڈ۔ اگر میں سامنے آؤں تو مجھے ڈریگ کر کے سائیڈ پر کر دیں یا اسکین دبائیں! 🌱😊',
    tags: ['HELLO!', '🌱', '✨'],
  },
  {
    mood: 'guide',
    en: 'Tip: Hold your tomato leaf in bright daylight without shadows for the sharpest Stage 1 and Stage 2 AI results! ☀️📸',
    ur: 'مشورہ: بہترین اے آئی نتائج کے لیے ٹماٹر کے پتے کی تصویر صاف دن کی روشنی میں سائے کے بغیر لیں! ☀️📸',
    tags: ['TIP!', '☀️', '📸'],
  },
  {
    mood: 'happy',
    en: 'Need organic recipes? Check the Care Library section for safe neem oil, baking soda, and spacing remedies! 💚🌿',
    ur: 'نامیاتی علاج چاہیے؟ نیم آئل اور محفوظ گھریلو اسپرے کی تراکیب کے لیے کیئر لائبریری سیکشن دیکھیں! 💚🌿',
    tags: ['CARE!', '💚', '🌿'],
  },
];

const POKE_SARCASTIC_LINES: PersonaLine[] = [
  {
    mood: 'tongue',
    en: "Haha! Wah ji wah, Tomy ko touch kar ke bada top wala kaam kar liya! Ab tamatar ka patta bhi dikha dega ya bas? 😛🍅",
    ur: 'ہاہا! واہ جی واہ، ٹومی کو ٹچ کر کے بڑا توپ والا کام کر لیا! اب ٹماٹر کا پتہ بھی دکھا دے گا یا بس؟ 😛🍅',
    tags: ['BLEHH!', '😛', '🍅'],
  },
  {
    mood: 'tongue',
    en: "Hihi! Bhai tera haath itna halka hai ya dil mein itna sukoon? Direct scan daba, yahan mele mein nahi aaya! 😜",
    ur: 'ہی ہی! بھائی تیرا ہاتھ اتنا ہلکا ہے یا دل میں اتنا سکون؟ سیدھا اسکین دبا، یہاں میلے میں نہیں آیا! 😜',
    tags: ['HIHI!', 'JIGGLE!', '😜'],
  },
  {
    mood: 'sarcastic',
    en: "Oye phir ungli ki?! Itna chhedoge toh main bhi chala jaunga jaise woh chali gayi thi — phir akele baithe rona! Moye Moye! 💔😏",
    ur: 'اوئے پھر انگلی کی؟! اتنا چھیڑو گے تو میں بھی چلا جاؤں گا جیسے وہ چلی گئی تھی — پھر اکیلے بیٹھے رونا! موئے موئے! 💔😏',
    tags: ['MOYE MOYE', '💔', '😏'],
  },
];

const POKE_HELPFUL_LINES: PersonaLine[] = [
  {
    mood: 'happy',
    en: "Hehe! I'm always happy to help. Scroll to the Diagnostic Studio to upload a tomato leaf or test a sample specimen! 🌱🍅",
    ur: 'ہی ہی! میں مدد کے لیے ہمیشہ تیار ہوں۔ پتے کی تصویر یا نمونہ ٹیسٹ کرنے کے لیے اسکینر پر جائیں! 🌱🍅',
    tags: ['HELLO!', '🍅', '✨'],
  },
  {
    mood: 'guide',
    en: 'Did you know? You can drag me anywhere on the screen, or double-click me to watch a 360° greenhouse spin! 🧪🌀',
    ur: 'کیا آپ جانتے ہیں؟ آپ مجھے ڈریگ کر کے کہیں بھی سائیڈ پر کر سکتے ہیں، یا ڈبل کلک کر کے 360 ڈگری اسپن دیکھیں! 🧪🌀',
    tags: ['TIP!', '🧪', '🌀'],
  },
];

const SLEEPY_SARCASTIC_LINES: Array<{ en: string; ur: string }> = [
  {
    en: "Zzz... Bhai tum toh gaye chai peene, toh lo main bhi sone laga hoon! Jab patta scan karna ho toh hila ke jaga dena... ☕😴💤",
    ur: 'Zzz... بھائی تم تو گئے چائے پینے، تو لو میں بھی سونے لگا ہوں! جب پتہ اسکین کرنا ہو تو ہلا کر جگا دینا... ☕😴💤',
  },
  {
    en: "Kharrate mode ON... Tum website khol ke ghayab ho gaye, main bhi chala sone — bilkul jaise woh akela chhod ke chali gayi thi... 😴💔🌙",
    ur: 'خراٹے موڈ آن... تم ویب سائٹ کھول کر غائب ہو گئے، میں بھی چلا سونے — بالکل جیسے وہ اکیلا چھوڑ کر چلی گئی تھی... 😴💔🌙',
  },
  {
    en: "Zzz... Hello?! Sunaai nahi de raha kya? Sab chai-samosa khane chale gaye aur mujhe yahan khara chhod diya! Main sone laga hoon bye... 🛌☕",
    ur: 'Zzz... ہیلو؟! سنائی نہیں دے رہا کیا؟ سب چائے سموسے کھانے چلے گئے اور مجھے یہیں چھوڑ دیا! میں سونے لگا ہوں بائے... 🛌☕',
  },
  {
    en: "Zzz... Agar abhi bhi koi button nahi dabaya toh subah tak kharrate hi sunoge! Ek cutie tamatar hi scan kar do neend khulegi... 😴🍅💤",
    ur: 'Zzz... اگر ابھی بھی کوئی بٹن نہیں دبایا تو صبح تک خراٹے ہی سنو گے! ایک پیارا سا ٹماٹر ہی اسکین کر دو نیند کھلے گی... 😴🍅💤',
  },
];

const SLEEPY_HELPFUL_LINES: Array<{ en: string; ur: string }> = [
  {
    en: 'Zzz... Taking a quick greenhouse nap while you read. Tap me or scroll anytime to wake me right back up! 😴🌱',
    ur: 'Zzz... جب تک آپ پڑھ رہے ہیں میں ذرا آرام کر لوں۔ دوبارہ جگانے کے لیے مجھے ٹچ کریں یا اسکرول کریں! 😴🌱',
  },
  {
    en: 'Zzz... Resting my eyes in the shade. Ready whenever you want to scan a tomato leaf! 😴🍅',
    ur: 'Zzz... چھاؤں میں ذرا آنکھیں بند کی ہیں۔ جب آپ ٹماٹر کا پتہ اسکین کرنا چاہیں مجھے جگا دیں! 😴🍅',
  },
];

const DRAG_SARCASTIC_LINES: PersonaLine[] = [
  {
    mood: 'shocked',
    en: "Oye kahan ghaseet ke le ja rahe ho bhai?! Main koi sabzi mandi ki trolley hoon kya?! Aaram se rakhna yaar! 🛒😲",
    ur: 'اوئے کہاں گھسیٹ کر لے جا رہے ہو بھائی؟! میں کوئی سبزی منڈی کی ٹرالی ہوں کیا؟! آرام سے رکھنا یار! 🛒😲',
    tags: ['OYE!!', 'CHHODO!', '🛒'],
  },
  {
    mood: 'laugh',
    en: "Weeeee!! Hawa mein udane ka shauk hai kya?! Sahi jagah pe bithao warna wahin se taane maarta rahoonga hahaha! 🪁🤣",
    ur: 'وِیییی!! ہوا میں اڑانے کا شوق ہے کیا؟! صحیح جگہ بٹھاؤ ورنہ وہیں سے طعنے مارتا رہوں گا ہاہاہا! 🪁🤣',
    tags: ['WEEEE!', 'HAHA!', '🪁'],
  },
  {
    mood: 'sarcastic',
    en: "Achha theek hai bhai, hata ke side kar do — meri shakal itni buri lag rahi hai kya?! Chup chap ab scan bhi kar lena! 🙄🍅",
    ur: 'اچھا ٹھیک ہے بھائی، ہٹا کر سائیڈ کر دو — میری شکل اتنی بری لگ رہی ہے کیا؟! چپ چاپ اب اسکین بھی کر لینا! 🙄🍅',
    tags: ['SIDE PE!', '🙄', '🍅'],
  },
];

const DRAG_HELPFUL_LINES: PersonaLine[] = [
  {
    mood: 'happy',
    en: 'Parking neatly out of your way! Double-click me or keep scrolling whenever you want me back on the guided tour. 😊📌',
    ur: 'آپ کی سہولت کے لیے سائیڈ پر بیٹھ رہا ہوں! واپس ٹور پر لانے کے لیے مجھے ڈبل کلک کریں یا نیچے اسکرول کریں۔ 😊📌',
    tags: ['PARKED!', '📌', '😊'],
  },
];

interface IdleFunnyLine {
  action: 'stretch' | 'confused';
  en: string;
  ur: string;
  helpfulEn: string;
  helpfulUr: string;
  tags: string[];
}

const IDLE_FUNNY_LINES: IdleFunnyLine[] = [
  {
    action: 'stretch',
    en: "Ufff... itni der ho gayi bhai! So so ke aur angraiyan le ke kamar thak gayi — koi zinda bhi hai ya sab bhaag gaye?! 🥱🍅",
    ur: 'اففف... اتنی دیر ہو گئی بھائی! سو سو کر اور انگڑائیاں لے کر کمر تھک گئی — کوئی زندہ بھی ہے یا سب بھاگ گئے؟! 🥱🍅',
    helpfulEn: "Taking a quick stretch! Scroll down or tap Scan anytime to inspect a tomato leaf. 🌱🍅",
    helpfulUr: 'ذرا اسٹریچنگ کر رہا ہوں! جب تیار ہوں تو اسکرول کریں یا پتے کا اسکین بٹن دبائیں۔ 🌱🍅',
    tags: ['YAWN~', 'STRETCH!', '🥱'],
  },
  {
    action: 'confused',
    en: "Idhar dekh raha hoon, udhar dekh raha hoon... kab se koi hila hi nahi! Kya sab chai peene ja ke waapis hi nahi aaye?! 👀🤷‍♂️",
    ur: 'ادھر دیکھ رہا ہوں، ادھر دیکھ رہا ہوں... کب سے کوئی ہلا ہی نہیں! کیا سب چائے پینے جا کر واپس ہی نہیں آئے؟! 👀🤷‍♂️',
    helpfulEn: 'Looking around—let me know if you need help navigating AgroVision AI or scanning a leaf! 👀🌿',
    helpfulUr: 'ادھر ادھر دیکھ رہا ہوں — اگر ایگرو وژن اے آئی یا اسکینر میں مدد چاہیے تو بتائیں! 👀🌿',
    tags: ['???', 'KIDHAR?', '👀'],
  },
  {
    action: 'stretch',
    en: "Bhai itni der se khali screen ko ghoor rahe ho... main neend se uth ke stretching kar raha hoon, tum bhi ek patta scan kar lo! 💪😂",
    ur: 'بھائی اتنی دیر سے خالی اسکرین کو گھور رہے ہو... میں نیند سے اٹھ کر اسٹریچنگ کر رہا ہوں، تم بھی ایک پتہ اسکین کر لو! 💪😂',
    helpfulEn: 'Stretching my leaf arms! Tap any sample leaf or upload a photo whenever you are ready. 💪🌿',
    helpfulUr: 'ذرا پتے کے بازو سیدھے کر رہا ہوں! جب تیار ہوں تو کوئی نمونہ یا تصویر منتخب کریں۔ 💪🌿',
    tags: ['STRETCH!', '💪', '🍅'],
  },
  {
    action: 'confused',
    en: "Arey bhai kidhar gaye sab?! Itni der se akele khara hoon — lagta hai website khol ke bhool hi gaye ho! 🤔🌿",
    ur: 'ارے بھائی کدھر گئے سب؟! اتنی دیر سے اکیلا کھڑا ہوں — لگتا ہے ویب سائٹ کھول کر بھول ہی گئے ہو! 🤔🌿',
    helpfulEn: 'Still here whenever you are ready! Try the live camera or a sample tomato leaf in the scanner. 🤔🍅',
    helpfulUr: 'میں یہیں ہوں! جب تیار ہوں تو اسکینر میں لائیو کیمرہ یا نمونہ آزمائیں۔ 🤔🍅',
    tags: ['???', 'HELLO?', '🤔'],
  },
];

const FLEE_SARCASTIC_LINES: Array<{ en: string; ur: string; tags: string[] }> = [
  {
    en: "Ja bhai tu toh mere peeche hi lag gaya hai!! Main door bhaag raha hoon — ab wahan mat aa jana! 🏃💨😤",
    ur: 'جا بھائی تو تو میرے پیچھے ہی لگ گیا ہے!! میں دور بھاگ رہا ہوں — اب وہاں مت آ جانا! 🏃💨😤',
    tags: ['BHAAGO!!', '💨', '🏃'],
  },
  {
    en: "Oye jaan chhod de yaar!! Ghusse ke baad bhi haath nahi rok raha — main doosri side bhaag raha hoon! Bye! 💨🔥🍅",
    ur: 'اوئے جان چھوڑ دے یار!! غصے کے بعد بھی ہاتھ نہیں روک رہا — میں دوسری سائیڈ بھاگ رہا ہوں! بائے! 💨🔥🍅',
    tags: ['BYE!!', '💨', '🔥'],
  },
  {
    en: "Bas bhai bas!! Main koi punching bag hoon kya?! Bhaag ke doosre kone mein chhup raha hoon, haath mat lagana! 🏃💢🍅",
    ur: 'بس بھائی بس!! میں کوئی پنچنگ بیگ ہوں کیا؟! بھاگ کر دوسرے کونے میں چھپ رہا ہوں، ہاتھ مت لگانا! 🏃💢🍅',
    tags: ['CHHODO!', '🏃', '💢'],
  },
];

const WALK_OFF_REMARKS: Array<{ en: string; ur: string; tags: string[] }> = [
  {
    en: "Bas bohat ho gaya!! 5 baar tang kar diya — ab main ja raha hoon, khud sambhalo apni kheti! Khuda hafiz! 🚶‍♂️💢🍅",
    ur: 'بس بہت ہو گیا!! 5 بار تنگ کر دیا — اب میں جا رہا ہوں، خود سنبھالو اپنی کھیتی! خدا حافظ! 🚶‍♂️💢🍅',
    tags: ['KHUDA HAFIZ!', '🚶', '💢'],
  },
  {
    en: "Had hoti hai yaar!! Ghusse mein bhi sukoon nahi lene diya — 30 second ke liye chhutti pe ja raha hoon, bye! 🚶‍♂️🔥",
    ur: 'حد ہوتی ہے یار!! غصے میں بھی سکون نہیں لینے دیا — 30 سیکنڈ کے لیے چھٹی پر جا رہا ہوں، بائے! 🚶‍♂️🔥',
    tags: ['BYE!!', '🚶', '🔥'],
  },
];

export const BotanicalMascot: React.FC = () => {
  const { isUrdu } = useLanguage();
  const { calmMode } = useMotion();

  const [personaMode, setPersonaMode] = useState<MascotPersonaMode>(() => getMascotPersona());
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [scrollYPos, setScrollYPos] = useState(0);
  const [hasModalOpen, setHasModalOpen] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [reactionOverride, setReactionOverride] = useState<{
    mood: MascotMood;
    en: string;
    ur: string;
    pointDirection?: 'left' | 'right' | 'wave';
  } | null>(null);
  const [isGliding, setIsGliding] = useState(false);
  const [isSleepy, setIsSleepy] = useState(false);
  const [sleepyIdx, setSleepyIdx] = useState(0);
  const [idleFunnyState, setIdleFunnyState] = useState<{
    action: 'stretch' | 'confused';
    lineIdx: number;
  } | null>(null);
  const [dragPos, setDragPos] = useState<{ left: number; top: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [touchCount, setTouchCount] = useState(0);
  const [angryTouchCount, setAngryTouchCount] = useState(0);
  const [walkOffState, setWalkOffState] = useState<{
    phase: 'walking' | 'gone';
    side: 'left' | 'right';
    top: number;
    lineIdx: number;
  } | null>(null);
  const [airParticles, setAirParticles] = useState<AirParticle[]>([]);
  const [giggleBursts, setGiggleBursts] = useState<GiggleBurst[]>([]);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const jiggleGroupRef = useRef<SVGGElement | null>(null);
  const pupilLeftRef = useRef<SVGGElement | null>(null);
  const pupilRightRef = useRef<SVGGElement | null>(null);
  const overrideTimerRef = useRef<number | null>(null);
  const glideTimerRef = useRef<number | null>(null);
  const spinTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const idleFunnyTimerRef = useRef<number | null>(null);
  const scanTauntTimerRef = useRef<number | null>(null);
  const walkOffTimerRef = useRef<number | null>(null);
  const walkOffCooldownRef = useRef<number | null>(null);
  const walkOffIdxRef = useRef(0);
  const hasScannedLeafRef = useRef(false);
  const lastScanTauntAtRef = useRef(0);
  const lastReactionTimeRef = useRef<number>(0);
  const lastReactionPriorityRef = useRef<'high' | 'passive'>('passive');
  const pokeCountRef = useRef(0);
  const angryTouchCountRef = useRef(0);
  const fleeIdxRef = useRef(0);
  const lastAngryTouchAtRef = useRef(0);
  const lastGrumpySoundAtRef = useRef(0);
  const lastTouchStartAtRef = useRef(0);
  const lastFleeAtRef = useRef(0);
  const touchCountRef = useRef(0);
  const touchIdxRef = useRef(0);
  const dragIdxRef = useRef(0);
  const lastTouchReactRef = useRef(0);
  const pokeResetTimerRef = useRef<number | null>(null);
  const walkOffStateRef = useRef(walkOffState);
  walkOffStateRef.current = walkOffState;
  const isInteractionDisabled = walkOffState !== null;
  const particleIdRef = useRef(1);
  const burstIdRef = useRef(1);
  const prevMoodRef = useRef<MascotMood>('guide');
  const prevPosRef = useRef<{ left: number; top: number } | null>(null);
  const prevStageIdxRef = useRef(0);
  const lastScrollSpawnRef = useRef(0);
  const prevScrollYRef = useRef(0);
  const dragAnchorScrollRef = useRef(0);
  const lastDragAirRef = useRef(0);
  const wasDraggedRef = useRef(false);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startLeft: number;
    startTop: number;
    hasMoved: boolean;
  } | null>(null);
  const isSleepyRef = useRef(isSleepy);
  isSleepyRef.current = isSleepy;
  const idleFunnyStateRef = useRef(idleFunnyState);
  idleFunnyStateRef.current = idleFunnyState;
  const personaModeRef = useRef<MascotPersonaMode>(personaMode);
  personaModeRef.current = personaMode;

  const positionRef = useRef({
    left: 0,
    top: 0,
    bubbleW: 280,
    charW: 124,
    charH: 136,
    totalH: 256,
    alignSide: 'right' as 'left' | 'right',
  });

  // Sync persona across tabs/components via localStorage event
  useEffect(() => {
    return subscribeMascotPersona((mode) => {
      setPersonaMode(mode);
    });
  }, []);

  // Track viewport size cleanly
  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Step aside cleanly when any modal dialog opens (lightweight rAF-batched check without attributes churn)
  useEffect(() => {
    let rafId = 0;
    const checkModals = () => {
      rafId = 0;
      const openModal = document.querySelector('[role="dialog"][aria-modal="true"]');
      setHasModalOpen(Boolean(openModal));
    };
    checkModals();
    const target = document.getElementById('root') || document.body;
    const observer = new MutationObserver((mutations) => {
      const hasElementMutation = mutations.some(
        (m) => m.addedNodes.length > 0 || m.removedNodes.length > 0
      );
      if (hasElementMutation && !rafId) {
        rafId = window.requestAnimationFrame(checkModals);
      }
    });
    observer.observe(target, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Emit white air / gas cloud puffs + wind streaks behind mascot movement vector
  const spawnWhiteAirTrail = useCallback(
    (originX: number, originY: number, moveDx: number, moveDy: number, burstCount = 4) => {
      if (calmMode) return;
      if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return;
      }

      const len = Math.hypot(moveDx, moveDy) || 1;
      const normX = Math.abs(moveDx) > 3 ? -moveDx / len : (originX > viewport.w / 2 ? 0.65 : -0.65);
      const normY = Math.abs(moveDy) > 3 ? -moveDy / len : -0.55;
      const baseAngle = Math.atan2(normY, normX) * (180 / Math.PI);

      const newItems: AirParticle[] = [];
      for (let i = 0; i < burstCount; i++) {
        const id = particleIdRef.current++;
        const isStreak = i === burstCount - 1 && burstCount >= 3;
        const spread = (Math.random() - 0.5) * 38;
        const speed = 42 + Math.random() * 44;
        newItems.push({
          id,
          x: originX + (Math.random() - 0.5) * 28,
          y: originY + (Math.random() - 0.5) * 24,
          size: isStreak ? 28 + Math.random() * 14 : 18 + Math.random() * 20,
          dx: normX * speed + spread * 0.5,
          dy: normY * speed + (Math.random() - 0.5) * 24,
          kind: isStreak ? 'streak' : 'puff',
          angle: baseAngle,
        });
      }

      setAirParticles((prev) => [...prev.slice(-28), ...newItems]);

      window.setTimeout(() => {
        const idsToRemove = new Set(newItems.map((p) => p.id));
        setAirParticles((prev) => prev.filter((p) => !idsToRemove.has(p.id)));
      }, 920);
    },
    [calmMode, viewport.w]
  );

  // Spawn floating giggle/drama text & emoji bursts around Tomy
  const spawnGiggleBursts = useCallback(
    (tags: string[], mood: MascotMood) => {
      if (calmMode) return;
      if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return;
      }
      const el = wrapperRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const pos = positionRef.current;
      const charCenterX =
        pos.alignSide === 'left' ? rect.left + pos.charW * 0.5 : rect.right - pos.charW * 0.5;
      const charCenterY = rect.bottom - pos.charH * 0.58;

      const color =
        mood === 'angry'
          ? '#dc2626'
          : mood === 'sarcastic'
          ? '#92400e'
          : mood === 'shocked'
          ? '#0284c7'
          : '#166534';

      const items: GiggleBurst[] = tags.slice(0, 4).map((text, idx) => ({
        id: burstIdRef.current++,
        text,
        x: charCenterX + (idx - (tags.length - 1) / 2) * 26 + (Math.random() - 0.5) * 14,
        y: charCenterY - 12 + (Math.random() - 0.5) * 18,
        dx: (idx % 2 === 0 ? -1 : 1) * (18 + Math.random() * 26),
        dy: -(42 + Math.random() * 34),
        color,
      }));

      setGiggleBursts((prev) => [...prev.slice(-14), ...items]);
      window.setTimeout(() => {
        const ids = new Set(items.map((item) => item.id));
        setGiggleBursts((prev) => prev.filter((item) => !ids.has(item.id)));
      }, 1020);
    },
    [calmMode]
  );

  // Trigger squishy jelly jiggle on SVG group WITHOUT remounting DOM/pupils
  const triggerJiggle = useCallback(
    (tags?: string[], mood: MascotMood = 'laugh') => {
      if (!calmMode && jiggleGroupRef.current) {
        const g = jiggleGroupRef.current;
        g.classList.remove('mascot-jelly-jiggle');
        // Force style flush so rapid pokes cleanly replay animation without React unmount
        void g.getBoundingClientRect();
        g.classList.add('mascot-jelly-jiggle');
      }
      if (tags && tags.length > 0) {
        spawnGiggleBursts(tags, mood);
      }
    },
    [calmMode, spawnGiggleBursts]
  );

  // Subtle Web Audio API steam-hiss + grumpy murmur when Tomy enters/triggers the angry red state
  const playAngryHissSound = useCallback(() => {
    if (calmMode) return;
    const now = performance.now();
    if (now - lastGrumpySoundAtRef.current < 240) return;
    lastGrumpySoundAtRef.current = now;
    playMascotSound('grumpy');
  }, [calmMode]);

  // Helper to show temporary reaction with reading-time protection (won't get wiped mid-read!)
  const triggerReaction = useCallback(
    (
      payload: {
        mood: MascotMood;
        en: string;
        ur: string;
        pointDirection?: 'left' | 'right' | 'wave';
      },
      durationMs = 5500,
      priority: 'high' | 'passive' = 'high'
    ): boolean => {
      const now = performance.now();
      const elapsed = now - lastReactionTimeRef.current;

      // Protect active high-priority / recent message briefly from passive hover/scroll interruption
      const protectWindow = lastReactionPriorityRef.current === 'high' ? 4000 : 2500;
      if (priority === 'passive' && elapsed < protectWindow) {
        return false;
      }

      lastReactionTimeRef.current = now;
      lastReactionPriorityRef.current = priority;

      if (overrideTimerRef.current) {
        window.clearTimeout(overrideTimerRef.current);
      }
      setReactionOverride(payload);
      overrideTimerRef.current = window.setTimeout(() => {
        setReactionOverride(null);
        lastReactionPriorityRef.current = 'passive';
      }, durationMs);
      return true;
    },
    []
  );

  // Automatically flee across the screen when user keeps touching/clicking Tomy after he turns red angry
  const fleeAwayFromUser = useCallback(
    (angryStep?: number) => {
      const now = performance.now();
      if (now - lastFleeAtRef.current < 480) return;
      lastFleeAtRef.current = now;

      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
      const pos = positionRef.current;

      const isCurrentlyOnRight = pos.left + pos.bubbleW / 2 >= vw / 2;
      const minLeft = 16;
      const maxLeft = Math.max(minLeft, vw - pos.bubbleW - 16);
      const farLeft = isCurrentlyOnRight
        ? minLeft + Math.random() * Math.max(24, (vw - pos.bubbleW) * 0.16)
        : maxLeft - Math.random() * Math.max(24, (vw - pos.bubbleW) * 0.16);

      const minTop = 94;
      const maxTop = Math.max(minTop + 20, vh - pos.totalH - 94);
      const midTop = (minTop + maxTop) / 2;
      const isCurrentlyLower = pos.top >= midTop;
      const farTop = isCurrentlyLower
        ? minTop + Math.random() * Math.max(20, (midTop - minTop) * 0.65)
        : midTop + Math.random() * Math.max(20, (maxTop - midTop) * 0.75);

      const nextLeft = Math.round(Math.max(minLeft, Math.min(maxLeft, farLeft)));
      const nextTop = Math.round(Math.max(minTop, Math.min(maxTop, farTop)));

      const el = wrapperRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        spawnWhiteAirTrail(
          rect.left + rect.width / 2,
          rect.bottom - 38,
          nextLeft - pos.left,
          nextTop - pos.top,
          8
        );
      }

      setIsSleepy(false);
      setIdleFunnyState(null);
      dragAnchorScrollRef.current = prevScrollYRef.current;
      setDragPos({ left: nextLeft, top: nextTop });

      const isFinalWarning = angryStep === 4;
      const line = isFinalWarning
        ? {
            en: "Aakhri warning hai bhai!! Chaar dafa bhaga chuka — ek baar aur haath lagaya toh screen se hi nikal jaunga! 🏃💢🍅",
            ur: 'آخری وارننگ ہے بھائی!! چار دفعہ بھگا چکا — ایک بار اور ہاتھ لگایا تو اسکرین سے ہی نکل جاؤں گا! 🏃💢🍅',
            tags: ['AAKHRI!', '🏃', '💢'],
          }
        : FLEE_SARCASTIC_LINES[fleeIdxRef.current % FLEE_SARCASTIC_LINES.length];
      if (!isFinalWarning) {
        fleeIdxRef.current += 1;
      }

      playAngryHissSound();
      triggerJiggle(line.tags, 'angry');
      triggerReaction(
        {
          mood: 'angry',
          en: line.en,
          ur: line.ur,
          pointDirection: 'wave',
        },
        6800,
        'high'
      );
    },
    [playAngryHissSound, spawnWhiteAirTrail, triggerJiggle, triggerReaction]
  );

  // Walk off-screen with a final dismissive Roman Urdu remark and disable interactions for 30 seconds
  const triggerWalkOffExit = useCallback(() => {
    if (walkOffStateRef.current) return;
    if (overrideTimerRef.current) window.clearTimeout(overrideTimerRef.current);
    if (pokeResetTimerRef.current) window.clearTimeout(pokeResetTimerRef.current);
    if (walkOffTimerRef.current) window.clearTimeout(walkOffTimerRef.current);
    if (walkOffCooldownRef.current) window.clearTimeout(walkOffCooldownRef.current);

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const pos = positionRef.current;
    const side: 'left' | 'right' = pos.left + pos.bubbleW / 2 < vw / 2 ? 'left' : 'right';
    const lineIdx = walkOffIdxRef.current % WALK_OFF_REMARKS.length;
    walkOffIdxRef.current += 1;
    const remark = WALK_OFF_REMARKS[lineIdx];

    setIsSleepy(false);
    setIdleFunnyState(null);
    setIsDragging(false);
    dragStartRef.current = null;
    setWalkOffState({ phase: 'walking', side, top: pos.top, lineIdx });

    playAngryHissSound();
    if (!calmMode) playMascotSound('drama');
    triggerJiggle(remark.tags, 'angry');
    triggerReaction(
      {
        mood: 'angry',
        en: remark.en,
        ur: remark.ur,
        pointDirection: side === 'left' ? 'left' : 'right',
      },
      6000,
      'high'
    );

    const el = wrapperRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      spawnWhiteAirTrail(
        rect.left + rect.width / 2,
        rect.bottom - 36,
        side === 'left' ? -80 : 80,
        -18,
        8
      );
    }

    // Complete off-screen exit after 2.4s walk animation, stay hidden & disabled for remainder of 30s
    walkOffTimerRef.current = window.setTimeout(() => {
      setWalkOffState((prev) => (prev ? { ...prev, phase: 'gone' } : null));
    }, 2400);

    walkOffCooldownRef.current = window.setTimeout(() => {
      setWalkOffState(null);
      setAngryTouchCount(0);
      pokeCountRef.current = 0;
      angryTouchCountRef.current = 0;
      setDragPos(null);
      setReactionOverride(null);
      lastReactionPriorityRef.current = 'passive';
    }, 30000);
  }, [calmMode, spawnWhiteAirTrail, triggerJiggle, triggerReaction]);

  // Compute current scroll-choreographed position
  const stage = TOUR_STAGES[activeStageIdx] ?? TOUR_STAGES[0];
  const isHelpful = personaMode === 'helpful';
  const sleepyPool = isHelpful ? SLEEPY_HELPFUL_LINES : SLEEPY_SARCASTIC_LINES;
  const activeSleepyLine = sleepyPool[sleepyIdx % sleepyPool.length];
  const activeIdleFunnyLine = idleFunnyState
    ? IDLE_FUNNY_LINES[idleFunnyState.lineIdx % IDLE_FUNNY_LINES.length]
    : null;

  const activeMood: MascotMood =
    reactionOverride?.mood ??
    (idleFunnyState ? 'idle-funny' : isSleepy ? 'sleepy' : isHelpful ? stage.helpfulMood : stage.mood);
  const activePoint: 'left' | 'right' | 'wave' =
    reactionOverride?.pointDirection ?? stage.point;
  const bubbleText = reactionOverride
    ? isUrdu
      ? reactionOverride.ur
      : reactionOverride.en
    : activeIdleFunnyLine
    ? isHelpful
      ? isUrdu
        ? activeIdleFunnyLine.helpfulUr
        : activeIdleFunnyLine.helpfulEn
      : isUrdu
      ? activeIdleFunnyLine.ur
      : activeIdleFunnyLine.en
    : isSleepy
    ? isUrdu
      ? activeSleepyLine.ur
      : activeSleepyLine.en
    : isHelpful
    ? isUrdu
      ? stage.helpfulUr
      : stage.helpfulEn
    : isUrdu
    ? stage.ur
    : stage.en;

  const position = useMemo(() => {
    const vw = viewport.w;
    const vh = viewport.h;
    const isMobile = vw < 768;

    const charW = isMobile ? 102 : 124;
    const charH = isMobile ? 114 : 136;
    const bubbleW = isMobile ? 248 : 300;
    const totalH = isMobile ? 236 : 268;

    const minTop = 88;

    // If walking off-screen after >5 angry clicks, stride cleanly past the viewport edge
    if (walkOffState) {
      const exitLeft = walkOffState.side === 'left' ? -bubbleW - 96 : vw + 96;
      return {
        left: exitLeft,
        top: walkOffState.top,
        bubbleW,
        charW,
        charH,
        totalH,
        alignSide: walkOffState.side,
      };
    }

    // If user manually dragged Tomy aside, honor dragged position (safely clamped to viewport)
    if (dragPos) {
      const clampedLeft = Math.round(Math.max(10, Math.min(vw - bubbleW - 10, dragPos.left)));
      const clampedTop = Math.round(Math.max(minTop, Math.min(vh - totalH - 16, dragPos.top)));
      const alignSide: 'left' | 'right' =
        clampedLeft + bubbleW / 2 < vw / 2 ? 'left' : 'right';

      return {
        left: clampedLeft,
        top: clampedTop,
        bubbleW,
        charW,
        charH,
        totalH,
        alignSide,
      };
    }

    // Gentle scroll-linked horizontal wander so it never sits static
    const wanderX = isMobile
      ? Math.sin(scrollYPos * 0.006) * 16
      : Math.sin(scrollYPos * 0.004) * Math.min(68, vw * 0.055);
    const wanderY = Math.cos(scrollYPos * 0.005) * (isMobile ? 8 : 16);

    let baseLeft = vw - bubbleW - 28;
    if (stage.side === 'left') {
      baseLeft = isMobile ? 10 : Math.max(24, vw * 0.035);
    } else if (stage.side === 'center-left') {
      baseLeft = isMobile ? 14 : Math.max(24, vw * 0.24);
    } else if (stage.side === 'center-right') {
      baseLeft = isMobile ? vw - bubbleW - 12 : Math.min(vw - bubbleW - 28, vw * 0.62);
    } else {
      baseLeft = isMobile ? vw - bubbleW - 12 : vw - bubbleW - Math.max(28, vw * 0.038);
    }

    let targetLeft = baseLeft + wanderX;
    let targetTop = vh * stage.verticalRatio - totalH * 0.5 + wanderY;

    // Strict horizontal bounds
    targetLeft = Math.max(10, Math.min(vw - bubbleW - 10, targetLeft));

    // Strict vertical bounds: never overlap Navbar (76px -> clamp >= 88px)
    const isRightCornerZone = targetLeft + bubbleW > vw - 140;
    const bottomSafePadding = scrollYPos > 200 && isRightCornerZone ? 114 : 18;
    const maxTop = Math.max(minTop + 10, vh - totalH - bottomSafePadding);
    targetTop = Math.max(minTop, Math.min(maxTop, targetTop));

    return {
      left: Math.round(targetLeft),
      top: Math.round(targetTop),
      bubbleW,
      charW,
      charH,
      totalH,
      alignSide: stage.side === 'left' || stage.side === 'center-left' ? ('left' as const) : ('right' as const),
    };
  }, [viewport, stage.side, stage.verticalRatio, scrollYPos, dragPos, walkOffState]);

  positionRef.current = position;

  // Play subtle grumpy/hiss feedback whenever Tomy transitions into the angry/red state
  useEffect(() => {
    if (activeMood === 'angry' && prevMoodRef.current !== 'angry') {
      playAngryHissSound();
    }
    prevMoodRef.current = activeMood;
  }, [activeMood, playAngryHissSound]);

  // Reset angry touch counter cleanly whenever Tomy leaves the angry state
  useEffect(() => {
    if (activeMood !== 'angry' && !walkOffState && (angryTouchCount !== 0 || angryTouchCountRef.current !== 0)) {
      angryTouchCountRef.current = 0;
      setAngryTouchCount(0);
    }
  }, [activeMood, walkOffState, angryTouchCount]);

  // Trigger white air burst & lean animation whenever mascot glides across screen
  useEffect(() => {
    const prev = prevPosRef.current;
    if (prev) {
      const dx = position.left - prev.left;
      const dy = position.top - prev.top;
      const dist = Math.hypot(dx, dy);
      if (dist > 45) {
        setIsGliding(true);
        if (glideTimerRef.current) window.clearTimeout(glideTimerRef.current);
        glideTimerRef.current = window.setTimeout(() => setIsGliding(false), 680);

        const charCenterX =
          prev.left + (position.alignSide === 'left' ? position.charW * 0.5 : position.bubbleW - position.charW * 0.5);
        const charCenterY = prev.top + position.totalH - position.charH * 0.45;
        spawnWhiteAirTrail(charCenterX, charCenterY, dx, dy, dist > 160 ? 6 : 4);
      }
    }
    prevPosRef.current = { left: position.left, top: position.top };
  }, [
    position.left,
    position.top,
    position.alignSide,
    position.bubbleW,
    position.charW,
    position.charH,
    position.totalH,
    spawnWhiteAirTrail,
  ]);

  // Track scroll across window with rAF throttling & cached section offsets + emit white air trail
  useEffect(() => {
    const getScrollTop = () =>
      Math.max(
        window.scrollY || 0,
        window.pageYOffset || 0,
        document.scrollingElement?.scrollTop || 0,
        document.documentElement?.scrollTop || 0
      );

    interface CachedStageBounds {
      top: number;
      bottom: number;
    }
    let stageBoundsCache: Array<CachedStageBounds | null> = [];
    let cachedDocHeight = 0;
    let metricsDirty = true;

    const refreshStageMetrics = () => {
      const sy = getScrollTop();
      cachedDocHeight = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight
      );
      stageBoundsCache = TOUR_STAGES.map((stageCfg, idx) => {
        const el =
          idx === 0
            ? document.querySelector('main > section')
            : document.querySelector(stageCfg.selector);
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return {
          top: rect.top + sy,
          bottom: rect.bottom + sy,
        };
      });
      metricsDirty = false;
    };

    const markMetricsDirty = () => {
      metricsDirty = true;
    };

    let scrollRafId = 0;
    const processScroll = () => {
      scrollRafId = 0;
      const currentY = getScrollTop();
      setScrollYPos(currentY);

      if (Math.abs(currentY - dragAnchorScrollRef.current) > 360) {
        setDragPos((prev) => (prev ? null : prev));
      }

      if (metricsDirty || stageBoundsCache.length === 0) {
        refreshStageMetrics();
      }

      const midY = currentY + window.innerHeight * 0.48;
      let matchedIdx = 0;

      for (let i = 0; i < stageBoundsCache.length; i++) {
        const bounds = stageBoundsCache[i];
        if (!bounds) continue;
        if (bounds.top <= midY && bounds.bottom >= currentY + 90) {
          matchedIdx = i;
        }
      }

      if (currentY + window.innerHeight >= cachedDocHeight - 160) {
        matchedIdx = TOUR_STAGES.length - 1;
      }

      const now = performance.now();
      if (matchedIdx !== prevStageIdxRef.current) {
        prevStageIdxRef.current = matchedIdx;
        if (now - lastReactionTimeRef.current > 1100) {
          if (overrideTimerRef.current) {
            window.clearTimeout(overrideTimerRef.current);
            overrideTimerRef.current = null;
          }
          setReactionOverride((prev) => (prev ? null : prev));
          lastReactionPriorityRef.current = 'passive';
        }
      }

      setActiveStageIdx(matchedIdx);

      const scrollDelta = currentY - prevScrollYRef.current;
      prevScrollYRef.current = currentY;

      if (Math.abs(scrollDelta) > 260 && now - lastScrollSpawnRef.current > 350) {
        const isH = personaModeRef.current === 'helpful';
        triggerReaction(
          {
            mood: 'shocked',
            en: isH
              ? 'Whoa, scrolling fast! Let me know if you want to jump straight to the scanner! 💨🍅'
              : "Whoa! Aaram se scroll karo bhai — hawa mein ud ke gir jaunga! Kya train chhoot rahi hai?! 💨😲",
            ur: isH
              ? 'تیز اسکرولنگ! اگر آپ چاہیں تو سیدھے پتے کے اسکینر سیکشن پر جا سکتے ہیں! 💨🍅'
              : 'اوئے! آرام سے سکرول کرو بھائی — ہوا میں اڑ کر گر جاؤں گا! کیا ٹرین چھوٹ رہی ہے؟! 💨😲',
          },
          4000,
          'passive'
        );
      }

      if (Math.abs(scrollDelta) > 3 && now - lastScrollSpawnRef.current > 68) {
        lastScrollSpawnRef.current = now;
        const pos = positionRef.current;
        const charCenterX =
          pos.left + (pos.alignSide === 'left' ? pos.charW * 0.5 : pos.bubbleW - pos.charW * 0.5);
        const charCenterY = pos.top + pos.totalH - pos.charH * 0.42;
        const swayDx = Math.cos(currentY * 0.005) * 48;
        spawnWhiteAirTrail(
          charCenterX,
          charCenterY,
          swayDx,
          scrollDelta > 0 ? 52 : -52,
          3
        );
      }
    };

    const handleScroll = () => {
      if (!scrollRafId) {
        scrollRafId = window.requestAnimationFrame(processScroll);
      }
    };

    const resizeObs =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(markMetricsDirty) : null;
    if (resizeObs && document.body) {
      resizeObs.observe(document.body);
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', markMetricsDirty, { passive: true });
    processScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', markMetricsDirty);
      resizeObs?.disconnect();
      if (scrollRafId) window.cancelAnimationFrame(scrollRafId);
    };
  }, [spawnWhiteAirTrail, triggerReaction]);

  // Cursor-tracking pupils (mouse + touch) with cached SVG bounds and rAF throttling
  useEffect(() => {
    let svgRectCache: DOMRect | null = null;
    let lastPosLeft = Number.NaN;
    let lastPosTop = Number.NaN;
    let pupilRafId = 0;
    let pendingX = 0;
    let pendingY = 0;

    const invalidateSvgRect = () => {
      svgRectCache = null;
    };

    const updatePupils = () => {
      pupilRafId = 0;
      const svg = svgRef.current;
      const pLeft = pupilLeftRef.current;
      const pRight = pupilRightRef.current;
      if (!svg || !pLeft || !pRight) return;

      const pos = positionRef.current;
      if (!svgRectCache || lastPosLeft !== pos.left || lastPosTop !== pos.top) {
        svgRectCache = svg.getBoundingClientRect();
        lastPosLeft = pos.left;
        lastPosTop = pos.top;
      }
      const cx = svgRectCache.left + svgRectCache.width / 2;
      const cy = svgRectCache.top + svgRectCache.height / 2;
      const angle = Math.atan2(pendingY - cy, pendingX - cx);
      const maxOffset = 3.8;
      const mx = (Math.cos(angle) * maxOffset).toFixed(1);
      const my = (Math.sin(angle) * maxOffset).toFixed(1);

      pLeft.setAttribute('transform', `translate(${mx}, ${my})`);
      pRight.setAttribute('transform', `translate(${mx}, ${my})`);
    };

    const schedulePupilUpdate = (clientX: number, clientY: number) => {
      pendingX = clientX;
      pendingY = clientY;
      if (!pupilRafId) {
        pupilRafId = window.requestAnimationFrame(updatePupils);
      }
    };

    const onMouseMove = (e: MouseEvent) => schedulePupilUpdate(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) schedulePupilUpdate(e.touches[0].clientX, e.touches[0].clientY);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('scroll', invalidateSvgRect, { passive: true });
    window.addEventListener('resize', invalidateSvgRect, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('scroll', invalidateSvgRect);
      window.removeEventListener('resize', invalidateSvgRect);
      if (pupilRafId) window.cancelAnimationFrame(pupilRafId);
    };
  }, []);

  // Subscribe to organic app events (respects personaMode + reading protection!)
  useEffect(() => {
    return subscribeMascotEvents((payload) => {
      if (walkOffStateRef.current) return;
      setIsSleepy(false);
      setIdleFunnyState(null);
      if (payload.isScanEvent) {
        hasScannedLeafRef.current = true;
        if (scanTauntTimerRef.current) {
          window.clearTimeout(scanTauntTimerRef.current);
          scanTauntTimerRef.current = null;
        }
      }

      const isH = personaModeRef.current === 'helpful';
      let effectiveMood = payload.mood;
      let effectiveEn = payload.en;
      let effectiveUr = payload.ur;
      let effectiveHelpful = payload.helpful;
      let effectivePoint = payload.pointDirection;
      let effectiveBurstTags = payload.burstTags;
      let effectiveSound = payload.sound;
      let effectiveJiggle = payload.jiggle;

      if (payload.creditCard) {
        const randomSeed = Math.floor(Math.random() * 100);
        const dynamic = composeCreditCardReaction(payload.creditCard, randomSeed);
        effectiveMood = dynamic.mood;
        effectiveEn = dynamic.en;
        effectiveUr = dynamic.ur;
        effectiveHelpful = dynamic.helpful;
        effectivePoint = dynamic.pointDirection;
        effectiveBurstTags = dynamic.burstTags;
        effectiveSound = dynamic.sound;
        effectiveJiggle = true;
      }

      const resolvedMood: MascotMood =
        isH && effectiveHelpful?.mood
          ? effectiveHelpful.mood
          : isH && (effectiveMood === 'sarcastic' || effectiveMood === 'angry' || effectiveMood === 'tongue')
          ? 'guide'
          : effectiveMood;

      const resolvedEn = isH && effectiveHelpful?.en ? effectiveHelpful.en : effectiveEn;
      const resolvedUr = isH && effectiveHelpful?.ur ? effectiveHelpful.ur : effectiveUr;

      const priority = payload.priority ?? 'high';
      const duration = Math.min(Math.max(payload.durationMs ?? 5400, 4800), 6000);

      const shown = triggerReaction(
        {
          mood: resolvedMood,
          en: resolvedEn,
          ur: resolvedUr,
          pointDirection: effectivePoint,
        },
        duration,
        priority
      );

      if (
        shown &&
        (effectiveJiggle ||
          resolvedMood === 'laugh' ||
          resolvedMood === 'angry' ||
          resolvedMood === 'sarcastic' ||
          resolvedMood === 'tongue')
      ) {
        const defaultTags =
          resolvedMood === 'angry'
            ? ['OYE!!', 'NOPE!', '💢']
            : resolvedMood === 'tongue'
            ? ['BLEHH!', '😜', '🍅']
            : resolvedMood === 'sarcastic'
            ? ['BRUH...', '🙄', '🍅']
            : ['HEHE!', 'HIHI!', '✨'];
        triggerJiggle(effectiveBurstTags ?? defaultTags, resolvedMood);
      }

      if (shown && !calmMode) {
        if (resolvedMood === 'angry') {
          playAngryHissSound();
        } else if (effectiveSound) {
          playMascotSound(effectiveSound);
        }
      }
    });
  }, [triggerReaction, triggerJiggle, playAngryHissSound, calmMode]);

  // Idle Scan Button Taunt (~12s), Sleepy Mode (~50s), and Idle-Funny Stretch/Confused (~85s)
  useEffect(() => {
    if (hasModalOpen || isInteractionDisabled) {
      setIsSleepy(false);
      setIdleFunnyState(null);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      if (idleFunnyTimerRef.current) window.clearTimeout(idleFunnyTimerRef.current);
      if (scanTauntTimerRef.current) window.clearTimeout(scanTauntTimerRef.current);
      return;
    }

    const scheduleScanTaunt = () => {
      if (hasScannedLeafRef.current) return;
      if (scanTauntTimerRef.current) window.clearTimeout(scanTauntTimerRef.current);
      scanTauntTimerRef.current = window.setTimeout(() => {
        if (
          hasModalOpen ||
          hasScannedLeafRef.current ||
          isSleepyRef.current ||
          idleFunnyStateRef.current
        ) {
          return;
        }
        const now = performance.now();
        if (now - lastScanTauntAtRef.current < 32000) return;

        const isH = personaModeRef.current === 'helpful';
        const tauntMood: MascotMood = isH ? 'guide' : 'tongue';
        const shown = triggerReaction(
          {
            mood: tauntMood,
            en: isH
              ? "Ready whenever you are—tap 'Scan a Tomato Leaf' to inspect a leaf with AI! 🌱🍅"
              : 'Bhai scan button sharma raha hai kya? Ek baar daba ke dekh le! 😜🍅',
            ur: isH
              ? 'جب چاہیں تیار ہیں—اے آئی تشخیص کے لیے ٹماٹر کے پتے کا اسکین بٹن دبائیں! 🌱🍅'
              : 'بھائی اسکین بٹن شرما رہا ہے کیا؟ ایک بار دبا کر دیکھ لے! 😜🍅',
            pointDirection: 'left',
          },
          5200,
          'passive'
        );

        if (shown) {
          lastScanTauntAtRef.current = now;
          triggerJiggle(isH ? ['SCAN!', '🍅'] : ['SCAN KAR!', '😜', '🍅'], tauntMood);
          if (!calmMode) playMascotSound('boop');
        }
      }, 12000);
    };

    const scheduleSleep = () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        if (hasModalOpen || idleFunnyStateRef.current) return;
        // Enter peaceful sleepy mode cleanly after 50s (45s–1m sweet spot) of inactivity
        if (overrideTimerRef.current) {
          window.clearTimeout(overrideTimerRef.current);
          overrideTimerRef.current = null;
        }
        setReactionOverride(null);
        setIsSleepy(true);
        setSleepyIdx((prev) => prev + 1);
      }, 50000);
    };

    const scheduleIdleFunny = () => {
      if (idleFunnyTimerRef.current) window.clearTimeout(idleFunnyTimerRef.current);
      // 35s AFTER falling asleep (50s + 35s = 85s), naturally stretch or look around confused
      idleFunnyTimerRef.current = window.setTimeout(() => {
        if (hasModalOpen) return;
        if (overrideTimerRef.current) {
          window.clearTimeout(overrideTimerRef.current);
          overrideTimerRef.current = null;
        }
        setReactionOverride(null);
        setIsSleepy(false);
        const lineIdx = Math.floor(Math.random() * IDLE_FUNNY_LINES.length);
        const chosen = IDLE_FUNNY_LINES[lineIdx];
        setIdleFunnyState({ action: chosen.action, lineIdx });
        triggerJiggle(chosen.tags, 'idle-funny');
      }, 85000);
    };

    const handlePageActivity = (e: Event) => {
      // Let direct touches/pokes/drags on Tomy wake him up with his reaction
      if (
        e.type === 'pointerdown' &&
        wrapperRef.current &&
        e.target instanceof Node &&
        wrapperRef.current.contains(e.target)
      ) {
        scheduleSleep();
        scheduleIdleFunny();
        return;
      }

      if (isSleepyRef.current) {
        setIsSleepy(false);
      }
      if (idleFunnyStateRef.current) {
        setIdleFunnyState(null);
      }
      scheduleSleep();
      scheduleIdleFunny();
      scheduleScanTaunt();
    };

    scheduleScanTaunt();
    scheduleSleep();
    scheduleIdleFunny();
    window.addEventListener('scroll', handlePageActivity, { passive: true });
    window.addEventListener('pointerdown', handlePageActivity, { passive: true });
    window.addEventListener('keydown', handlePageActivity, { passive: true });

    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      if (idleFunnyTimerRef.current) window.clearTimeout(idleFunnyTimerRef.current);
      if (scanTauntTimerRef.current) window.clearTimeout(scanTauntTimerRef.current);
      window.removeEventListener('scroll', handlePageActivity);
      window.removeEventListener('pointerdown', handlePageActivity);
      window.removeEventListener('keydown', handlePageActivity);
    };
  }, [hasModalOpen, isInteractionDisabled, calmMode, triggerReaction, triggerJiggle]);

  // Keep muttering funny sleepy lines calmly while Tomy stays asleep
  useEffect(() => {
    if (!isSleepy || hasModalOpen) return;
    const sleepTalkInterval = window.setInterval(() => {
      setSleepyIdx((prev) => prev + 1);
    }, 18000);
    return () => window.clearInterval(sleepTalkInterval);
  }, [isSleepy, hasModalOpen]);

  // While deeply idle, naturally transition every 35s between stretching and confused looking
  useEffect(() => {
    if (!idleFunnyState || hasModalOpen) return;
    const switchTimer = window.setInterval(() => {
      setIdleFunnyState((prev) => {
        if (!prev) return prev;
        const candidates = IDLE_FUNNY_LINES.map((item, idx) => ({ item, idx })).filter(
          ({ idx }) => idx !== prev.lineIdx
        );
        const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? {
          item: IDLE_FUNNY_LINES[0],
          idx: 0,
        };
        return { action: pick.item.action, lineIdx: pick.idx };
      });
    }, 35000);
    return () => window.clearInterval(switchTimer);
  }, [idleFunnyState !== null, hasModalOpen]);

  // Smooth 60fps Drag-Aside Pointer Tracking so user can move Tomy anywhere out of the way
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const start = dragStartRef.current;
      if (!start) return;

      const dx = e.clientX - start.pointerX;
      const dy = e.clientY - start.pointerY;

      if (!start.hasMoved && Math.hypot(dx, dy) > 8) {
        start.hasMoved = true;
        wasDraggedRef.current = true;
        setIsDragging(true);
        setIsSleepy(false);
        setIdleFunnyState(null);
        dragAnchorScrollRef.current = prevScrollYRef.current;

        setTouchCount((prev) => prev + 1);

        if (personaModeRef.current !== 'helpful') {
          pokeCountRef.current += 1;
          if (pokeResetTimerRef.current) window.clearTimeout(pokeResetTimerRef.current);
          pokeResetTimerRef.current = window.setTimeout(() => {
            pokeCountRef.current = 0;
            angryTouchCountRef.current = 0;
            setAngryTouchCount(0);
          }, 15000);
        }

        if (personaModeRef.current !== 'helpful' && pokeCountRef.current >= 4) {
          playAngryHissSound();
          triggerJiggle(['BAS!!', 'GUSSA!', '😤', '🔥'], 'angry');
          triggerReaction(
            pokeCountRef.current >= 5
              ? {
                  mood: 'angry',
                  en: "OHHH BHAI BAS KARO!! Kitna dhakka doge yaar?! Ab aur chheda toh bhaag jaunga door! 😤💢",
                  ur: 'اوہ بھائی بس کرو!! کتنا دھکا دو گے یار؟! اب اور چھیڑا تو بھاگ جاؤں گا دور! 😤💢',
                  pointDirection: 'wave',
                }
              : {
                  mood: 'angry',
                  en: "BAS KARO YAAR!! Hata hata ke laal kar diya mujhe! Ab haath mat lagana warna bhaag jaunga! 😤🔥",
                  ur: 'بس کرو یار!! ہٹا ہٹا کر لال کر دیا مجھے! اب ہاتھ مت لگانا ورنہ بھاگ جاؤں گا! 😤🔥',
                  pointDirection: 'wave',
                },
            6800,
            'high'
          );
        } else {
          const pool = personaModeRef.current === 'helpful' ? DRAG_HELPFUL_LINES : DRAG_SARCASTIC_LINES;
          const line = pool[dragIdxRef.current % pool.length];
          dragIdxRef.current += 1;

          if (!calmMode) playMascotSound('boop');
          triggerJiggle(line.tags, line.mood);
          triggerReaction(
            {
              mood: line.mood,
              en: line.en,
              ur: line.ur,
              pointDirection: 'wave',
            },
            4800,
            'high'
          );
        }
      }

      if (start.hasMoved) {
        const pos = positionRef.current;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const nextLeft = Math.max(10, Math.min(vw - pos.bubbleW - 10, start.startLeft + dx));
        const nextTop = Math.max(88, Math.min(vh - pos.totalH - 16, start.startTop + dy));
        setDragPos({ left: Math.round(nextLeft), top: Math.round(nextTop) });

        const now = performance.now();
        if (now - lastDragAirRef.current > 80) {
          lastDragAirRef.current = now;
          const charCenterX =
            nextLeft + (nextLeft + pos.bubbleW / 2 < vw / 2 ? pos.charW * 0.5 : pos.bubbleW - pos.charW * 0.5);
          const charCenterY = nextTop + pos.totalH - pos.charH * 0.45;
          spawnWhiteAirTrail(charCenterX, charCenterY, dx, dy, 2);
        }
      }
    };

    const handlePointerUp = () => {
      const start = dragStartRef.current;
      if (!start) return;
      const moved = start.hasMoved;
      dragStartRef.current = null;
      setIsDragging(false);

      if (moved) {
        if (personaModeRef.current !== 'helpful' && pokeCountRef.current >= 5) {
          const nextAngry = angryTouchCountRef.current + 1;
          angryTouchCountRef.current = nextAngry;
          setAngryTouchCount(nextAngry);
          if (nextAngry >= 5) {
            triggerWalkOffExit();
          } else {
            fleeAwayFromUser(nextAngry);
          }
        }
        window.setTimeout(() => {
          wasDraggedRef.current = false;
        }, 160);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [calmMode, fleeAwayFromUser, playAngryHissSound, spawnWhiteAirTrail, triggerJiggle, triggerReaction, triggerWalkOffExit]);

  useEffect(() => {
    return () => {
      if (overrideTimerRef.current) window.clearTimeout(overrideTimerRef.current);
      if (glideTimerRef.current) window.clearTimeout(glideTimerRef.current);
      if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      if (idleFunnyTimerRef.current) window.clearTimeout(idleFunnyTimerRef.current);
      if (scanTauntTimerRef.current) window.clearTimeout(scanTauntTimerRef.current);
      if (walkOffTimerRef.current) window.clearTimeout(walkOffTimerRef.current);
      if (walkOffCooldownRef.current) window.clearTimeout(walkOffCooldownRef.current);
      if (pokeResetTimerRef.current) window.clearTimeout(pokeResetTimerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleMascotPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isInteractionDisabled) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startLeft: positionRef.current.left,
      startTop: positionRef.current.top,
      hasMoved: false,
    };
  };

  // Shared escalation while Tomy is ALREADY in the 'angry/red' state:
  // Touches/clicks 1..4 dodge across the screen; the 5th triggers walking off-screen + 30s lockout
  const recordAngryInteraction = useCallback(() => {
    const now = performance.now();
    if (now - lastAngryTouchAtRef.current < 580) return;
    lastAngryTouchAtRef.current = now;

    if (pokeResetTimerRef.current) window.clearTimeout(pokeResetTimerRef.current);
    pokeResetTimerRef.current = window.setTimeout(() => {
      pokeCountRef.current = 0;
      angryTouchCountRef.current = 0;
      setAngryTouchCount(0);
    }, 15000);

    const nextAngryCount = angryTouchCountRef.current + 1;
    angryTouchCountRef.current = nextAngryCount;
    setAngryTouchCount(nextAngryCount);

    if (nextAngryCount >= 5) {
      triggerWalkOffExit();
    } else {
      fleeAwayFromUser(nextAngryCount);
    }
  }, [fleeAwayFromUser, triggerWalkOffExit]);

  // Repeatedly touching / hovering Tomy triggers playful tongue-out teasing OR flees/walks off if already red angry
  const handleMascotTouch = (e?: React.MouseEvent<HTMLButtonElement> | React.TouchEvent<HTMLButtonElement>) => {
    if (isInteractionDisabled || isDragging || isSleepy) return;
    if (idleFunnyState) setIdleFunnyState(null);
    const now = performance.now();

    if (e?.type === 'touchstart') {
      lastTouchStartAtRef.current = now;
    }

    // If Tomy is already red angry, light touches/hovers make him flee 1..4 times and walk off on the 5th
    if (!isHelpful && activeMood === 'angry') {
      if (now - lastAngryTouchAtRef.current < 580) return;
      setTouchCount((prev) => prev + 1);
      recordAngryInteraction();
      return;
    }

    setTouchCount((prev) => prev + 1);
    touchCountRef.current += 1;
    const el = wrapperRef.current;

    if (now - lastTouchReactRef.current < 4500) {
      triggerJiggle(
        !isHelpful && touchCountRef.current >= 2 ? ['BLEHH!', '😜'] : ['HEHE!', '🤭'],
        !isHelpful && touchCountRef.current >= 2 ? 'tongue' : activeMood
      );
      return;
    }
    lastTouchReactRef.current = now;

    const pool = isHelpful ? TOUCH_HELPFUL_LINES : TOUCH_SARCASTIC_LINES;
    const line = pool[touchIdxRef.current % pool.length];
    touchIdxRef.current += 1;

    if (el) {
      const rect = el.getBoundingClientRect();
      spawnWhiteAirTrail(rect.left + rect.width / 2, rect.bottom - 38, -32, -34, 4);
    }

    const shown = triggerReaction(
      {
        mood: line.mood,
        en: line.en,
        ur: line.ur,
      },
      5200,
      'passive'
    );
    if (shown && line.mood === 'tongue' && !calmMode) {
      playMascotSound('giggle');
    }
    triggerJiggle(shown ? line.tags : ['BLEHH!', '😜'], line.mood);
  };

  // Tapping / Poking Tomy wakes him OR escalates -> FULL TOMATO-RED ANGER -> 5 angry clicks/touches walk off-screen for 30s
  const handleMascotPoke = () => {
    if (isInteractionDisabled || wasDraggedRef.current) return;

    const now = performance.now();
    // Avoid double-counting the click event generated immediately after touchstart on the same tap
    if (!isSleepy && !idleFunnyState && now - lastTouchStartAtRef.current < 420) {
      return;
    }

    setTouchCount((prev) => prev + 1);

    const el = wrapperRef.current;
    if (isSleepy || idleFunnyState) {
      setIsSleepy(false);
      setIdleFunnyState(null);
      if (!calmMode) playMascotSound('boop');
      triggerJiggle(['AAH!!', 'JAAG GAYA!', '☕', '😲'], 'shocked');
      if (el) {
        const rect = el.getBoundingClientRect();
        spawnWhiteAirTrail(rect.left + rect.width / 2, rect.bottom - 36, 0, -45, 5);
      }
      triggerReaction(
        isHelpful
          ? {
              mood: 'happy',
              en: "I'm ready! 😊 Let me know whenever you want to scan a tomato leaf!",
              ur: 'جی میں حاضر ہوں! 😊 جب چاہیں ٹماٹر کا پتہ اسکین کر لیں!',
            }
          : {
              mood: 'shocked',
              en: "AAH!! Oye darra diya!! Main yahan exercise aur patrol kar raha tha — aakhir waapis aa hi gaye?! ☕😲",
              ur: 'آہ!! اوئے ڈرا دیا!! میں یہاں ایکسرسائز اور پہرہ دے رہا تھا — آخر واپس آ ہی گئے؟! ☕😲',
            },
        5200,
        'high'
      );
      return;
    }

    pokeCountRef.current += 1;
    if (pokeResetTimerRef.current) window.clearTimeout(pokeResetTimerRef.current);
    pokeResetTimerRef.current = window.setTimeout(() => {
      pokeCountRef.current = 0;
      angryTouchCountRef.current = 0;
      setAngryTouchCount(0);
    }, 15000);

    if (el) {
      const rect = el.getBoundingClientRect();
      spawnWhiteAirTrail(rect.left + rect.width / 2, rect.bottom - 36, 40, -30, 5);
    }

    if (isHelpful) {
      const line = POKE_HELPFUL_LINES[(pokeCountRef.current - 1) % POKE_HELPFUL_LINES.length];
      if (!calmMode) playMascotSound('giggle');
      triggerJiggle(line.tags, line.mood);
      triggerReaction(
        {
          mood: line.mood,
          en: line.en,
          ur: line.ur,
        },
        5000,
        'high'
      );
      return;
    }

    // While Tomy is ALREADY in the 'angry/red' state, clicks 1..4 flee across screen and 5th walks off-screen
    if (activeMood === 'angry') {
      recordAngryInteraction();
      return;
    }

    if (pokeCountRef.current >= 4) {
      angryTouchCountRef.current = 0;
      setAngryTouchCount(0);
      lastAngryTouchAtRef.current = 0;
      playAngryHissSound();
      triggerJiggle(['BAS!!', 'GUSSA!', '😤', '🔥'], 'angry');
      triggerReaction(
        {
          mood: 'angry',
          en: "BAS KARO YAAR!! Itna chheda ke mera BP 200 cross kar gaya! Ab haath lagaya toh idhar udhar bhaag ke nikal jaunga! 😤🔥",
          ur: 'بس کرو یار!! اتنا چھیڑا کہ میرا بی پی 200 پار کر گیا! اب ہاتھ لگایا تو ادھر ادھر بھاگ کر نکل جاؤں گا! 😤🔥',
        },
        6800,
        'high'
      );
    } else {
      const line = POKE_SARCASTIC_LINES[(pokeCountRef.current - 1) % POKE_SARCASTIC_LINES.length];
      if (!calmMode) {
        playMascotSound(line.mood === 'laugh' ? 'giggle' : 'boop');
      }
      triggerJiggle(line.tags, line.mood);
      triggerReaction(
        {
          mood: line.mood,
          en: line.en,
          ur: line.ur,
        },
        5200,
        'high'
      );
    }
  };

  // Double clicking Tomy recalls him smoothly back to the tour (if dragged aside) OR spins 360 degrees
  const handleMascotDoubleClick = () => {
    if (isInteractionDisabled) return;
    setTouchCount((prev) => prev + 1);
    const wasDraggedAside = dragPos !== null;
    setIsSleepy(false);
    setIdleFunnyState(null);
    setDragPos(null);
    setIsSpinning(true);
    if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
    spinTimerRef.current = window.setTimeout(() => setIsSpinning(false), 750);

    const el = wrapperRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      spawnWhiteAirTrail(rect.left + rect.width / 2, rect.bottom - 36, 0, -50, 7);
    }

    if (!calmMode) playMascotSound('spin');

    if (wasDraggedAside) {
      triggerJiggle(['RECALLED!', '😏', '🍅'], isHelpful ? 'happy' : 'sarcastic');
      triggerReaction(
        isHelpful
          ? {
              mood: 'happy',
              en: "Back on the guided tour! Let's inspect a tomato leaf whenever you're ready. 🌱😊",
              ur: 'واپس ٹور پر آ گیا ہوں! جب چاہیں ٹماٹر کے پتے کا معائنہ کریں۔ 🌱😊',
            }
          : {
              mood: 'sarcastic',
              en: 'Acha ab yaad aayi? Chal ab kaam bhi kar le! 😏🍅',
              ur: 'اچھا اب یاد آئی؟ چل اب کام بھی کر لے! 😏🍅',
            },
        4800,
        'high'
      );
      return;
    }

    triggerJiggle(['WEEEE!', '360°!', '🌀', '🤣'], 'laugh');

    if (isHelpful) {
      triggerReaction(
        {
          mood: 'laugh',
          en: 'Weeeee! 360° greenhouse spin! Scroll to the Diagnostic Studio anytime to scan a leaf! 🌀🍅',
          ur: 'وِیییی! 360 ڈگری چکر! پتے کا معائنہ کرنے کے لیے اسکینر سیکشن پر جائیں! 🌀🍅',
        },
        5000,
        'high'
      );
    } else {
      triggerReaction(
        {
          mood: 'laugh',
          en: "Weeeee!! 360 spin — bilkul uss ceiling fan ki tarah jo tum greenhouse mein lagana bhool gaye bestie! Hahaha ab scan bhi kar lo! 🌀🤣",
          ur: 'وِیییی!! 360 چکر — بالکل اس پنکھے کی طرح جو تم گرین ہاؤس میں لگانا بھول گئے بھائی! ہاہاہا اب اسکین بھی کر لو! 🌀🤣',
        },
        5200,
        'high'
      );
    }
  };

  // Theme colors strictly aligned with AgroVision AI palette per mood
  const palette = useMemo(() => {
    if (activeMood === 'angry') {
      return {
        bodyMain: '#dc2626',
        bodyDark: '#991b1b',
        leafLeft: '#b91c1c',
        leafRight: '#991b1b',
        calyx: '#7f1d1d',
        scarf: '#fef2f2',
        bubbleBorder: '#dc2626',
        bubbleBg: '#fef2f2',
        bubbleText: '#7f1d1d',
      };
    }
    if (activeMood === 'tongue') {
      return {
        bodyMain: '#16a34a',
        bodyDark: '#15803d',
        leafLeft: '#4ade80',
        leafRight: '#facc15',
        calyx: '#13281c',
        scarf: '#fb7185',
        bubbleBorder: '#e11d48',
        bubbleBg: '#fff1f2',
        bubbleText: '#881337',
      };
    }
    if (activeMood === 'laugh') {
      return {
        bodyMain: '#16a34a',
        bodyDark: '#15803d',
        leafLeft: '#facc15',
        leafRight: '#4ade80',
        calyx: '#14532d',
        scarf: '#f59e0b',
        bubbleBorder: '#d97706',
        bubbleBg: '#fffbeb',
        bubbleText: '#78350f',
      };
    }
    if (activeMood === 'sarcastic') {
      return {
        bodyMain: '#1b5e3a',
        bodyDark: '#13281c',
        leafLeft: '#65a30d',
        leafRight: '#84cc16',
        calyx: '#13281c',
        scarf: '#f59e0b',
        bubbleBorder: '#92400e',
        bubbleBg: '#fefce8',
        bubbleText: '#451a03',
      };
    }
    if (activeMood === 'shocked') {
      return {
        bodyMain: '#15803d',
        bodyDark: '#14532d',
        leafLeft: '#4ade80',
        leafRight: '#22c55e',
        calyx: '#13281c',
        scarf: '#38bdf8',
        bubbleBorder: '#0284c7',
        bubbleBg: '#f0f9ff',
        bubbleText: '#0c4a6e',
      };
    }
    if (activeMood === 'happy') {
      return {
        bodyMain: '#16a34a',
        bodyDark: '#15803d',
        leafLeft: '#22c55e',
        leafRight: '#4ade80',
        calyx: '#166534',
        scarf: '#fef08a',
        bubbleBorder: '#166534',
        bubbleBg: '#f0fdf4',
        bubbleText: '#13281c',
      };
    }
    if (activeMood === 'idle-funny') {
      return {
        bodyMain: '#16a34a',
        bodyDark: '#15803d',
        leafLeft: '#facc15',
        leafRight: '#4ade80',
        calyx: '#13281c',
        scarf: '#fbbf24',
        bubbleBorder: '#b45309',
        bubbleBg: '#fffbeb',
        bubbleText: '#451a03',
      };
    }
    if (activeMood === 'sleepy') {
      return {
        bodyMain: '#15803d',
        bodyDark: '#14532d',
        leafLeft: '#86efac',
        leafRight: '#4ade80',
        calyx: '#13281c',
        scarf: '#a5b4fc',
        bubbleBorder: '#4f46e5',
        bubbleBg: '#eef2ff',
        bubbleText: '#1e1b4b',
      };
    }
    if (activeMood === 'tease') {
      return {
        bodyMain: '#15803d',
        bodyDark: '#14532d',
        leafLeft: '#22c55e',
        leafRight: '#4ade80',
        calyx: '#13281c',
        scarf: '#dc2626',
        bubbleBorder: '#166534',
        bubbleBg: '#faf8f2',
        bubbleText: '#13281c',
      };
    }
    // guide
    return {
      bodyMain: '#166534',
      bodyDark: '#14532d',
      leafLeft: '#16a34a',
      leafRight: '#22c55e',
      calyx: '#13281c',
      scarf: '#dc2626',
      bubbleBorder: '#13281c',
      bubbleBg: '#ffffff',
      bubbleText: '#13281c',
    };
  }, [activeMood]);

  const bodyAnimClass =
    walkOffState?.phase === 'walking'
      ? 'mascot-anim-walk-off'
      : activeMood === 'idle-funny'
      ? idleFunnyState?.action === 'stretch'
        ? 'mascot-anim-stretch'
        : 'mascot-anim-confused'
      : activeMood === 'angry'
      ? 'mascot-anim-angry'
      : activeMood === 'tongue'
      ? 'mascot-anim-tongue'
      : activeMood === 'laugh'
      ? 'mascot-anim-laugh'
      : activeMood === 'sarcastic'
      ? 'mascot-anim-sarcastic'
      : activeMood === 'shocked'
      ? 'mascot-anim-shocked'
      : activeMood === 'sleepy'
      ? 'mascot-anim-sleepy'
      : activeMood === 'happy'
      ? 'mascot-anim-happy'
      : activeMood === 'tease'
      ? 'mascot-anim-tease'
      : 'mascot-anim-idle';

  const alignRight = position.alignSide === 'right';
  const isMascotHidden = hasModalOpen || walkOffState?.phase === 'gone';

  return (
    <div className="no-print" aria-live="polite" aria-hidden={isMascotHidden || undefined}>
      {/* White Air / Vapor / Mist Trail Particle Layer */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none z-[54] overflow-hidden transition-opacity duration-300 ${
          isMascotHidden ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {airParticles.map((p) => {
          if (p.kind === 'streak') {
            return (
              <svg
                key={p.id}
                viewBox="0 0 48 16"
                style={
                  {
                    left: `${p.x - p.size / 2}px`,
                    top: `${p.y - 8}px`,
                    width: `${p.size}px`,
                    height: '16px',
                    '--air-dx': `${p.dx.toFixed(1)}px`,
                    '--air-dy': `${p.dy.toFixed(1)}px`,
                  } as React.CSSProperties
                }
                className="fixed mascot-wind-streak drop-shadow-[0_1px_4px_rgba(19,40,28,0.12)]"
                fill="none"
              >
                <g transform={`rotate(${p.angle * 0.25} 24 8)`}>
                  <path
                    d="M4 9 C16 4, 30 4, 44 8"
                    stroke="#ffffff"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M10 13 C20 10, 31 10, 40 12"
                    stroke="#f8fafc"
                    strokeOpacity="0.9"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </g>
              </svg>
            );
          }

          return (
            <svg
              key={p.id}
              viewBox="0 0 44 34"
              style={
                {
                  left: `${p.x - p.size * 0.65}px`,
                  top: `${p.y - p.size * 0.5}px`,
                  width: `${p.size * 1.35}px`,
                  height: `${p.size}px`,
                  '--air-dx': `${p.dx.toFixed(1)}px`,
                  '--air-dy': `${p.dy.toFixed(1)}px`,
                } as React.CSSProperties
              }
              className="fixed mascot-air-puff drop-shadow-[0_2px_8px_rgba(22,101,52,0.16)]"
              fill="none"
            >
              <path
                d="M12 26 C6.5 26 3 22 3.5 17 C4 12.8 7.5 10 11.5 10.5 C13.5 5.5 19.5 3.5 25 6 C28.5 4.5 33.5 6.5 34.5 10.5 C38.5 11.2 41 14.5 40.5 18.8 C40 23.2 36.2 26 31.5 26 Z"
                fill="#ffffff"
                fillOpacity="0.95"
                stroke="#e2ede5"
                strokeWidth="1.4"
              />
            </svg>
          );
        })}
      </div>

      {/* Floating Giggle & Drama Word/Emoji Bursts */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none z-[56] overflow-hidden transition-opacity duration-200 ${
          isMascotHidden ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {giggleBursts.map((b) => (
          <span
            key={b.id}
            style={
              {
                left: `${b.x}px`,
                top: `${b.y}px`,
                color: b.color,
                '--burst-dx': `${b.dx.toFixed(1)}px`,
                '--burst-dy': `${b.dy.toFixed(1)}px`,
              } as React.CSSProperties
            }
            className="fixed mascot-giggle-pop -translate-x-1/2 font-display text-xs font-extrabold px-2 py-0.5 rounded-full bg-white/95 border border-current shadow-sm whitespace-nowrap"
          >
            {b.text}
          </span>
        ))}
      </div>

      {/* Main Moving Mascot Wrapper */}
      <div
        ref={wrapperRef}
        dir="ltr"
        style={{
          left: `${position.left}px`,
          top: `${position.top}px`,
          width: `${position.bubbleW}px`,
          transition:
            walkOffState?.phase === 'walking'
              ? 'left 2.35s cubic-bezier(0.32, 0.06, 0.32, 1), top 0.4s ease, opacity 0.35s ease'
              : isDragging
              ? 'opacity 0.28s ease'
              : 'left 0.85s cubic-bezier(0.22, 1, 0.36, 1), top 0.85s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease',
        }}
        className={`fixed z-[55] flex flex-col select-none pointer-events-none ${
          alignRight ? 'items-end' : 'items-start'
        } ${isMascotHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      >
        {/* Dynamic Funny Bilingual Speech Bubble (Strictly Message Only) */}
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          style={
            {
              borderColor: palette.bubbleBorder,
              backgroundColor: palette.bubbleBg,
              '--bubble-border': palette.bubbleBorder,
              '--bubble-bg': palette.bubbleBg,
              '--tail-right': alignRight ? '38px' : 'auto',
              '--tail-left': alignRight ? 'auto' : '38px',
              '--tail-inner-right': alignRight ? '40px' : 'auto',
              '--tail-inner-left': alignRight ? 'auto' : '40px',
            } as React.CSSProperties
          }
          className={`mascot-speech-bubble relative mb-2.5 w-full rounded-2xl border-2 px-3.5 py-2.5 shadow-[0_12px_28px_rgba(19,40,28,0.16)] transition-colors duration-300 ${
            isInteractionDisabled ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          <p
            style={{ color: palette.bubbleText }}
            className={`text-xs sm:text-[13px] font-semibold leading-snug ${
              isUrdu ? 'text-right font-urdu' : 'text-left'
            }`}
          >
            {bubbleText}
          </p>
        </div>

        {/* Original AgroVision Heirloom Tomato-Leaf Companion SVG */}
        <button
          type="button"
          disabled={isInteractionDisabled}
          tabIndex={isInteractionDisabled ? -1 : 0}
          onPointerDown={handleMascotPointerDown}
          onMouseEnter={handleMascotTouch}
          onTouchStart={handleMascotTouch}
          onClick={handleMascotPoke}
          onDoubleClick={handleMascotDoubleClick}
          aria-label={
            isUrdu
              ? 'ٹومی ایگرو وژن گائیڈ — گھسیٹ کر سائیڈ پر کریں یا ٹچ کریں'
              : 'Tomy AgroVision Companion — drag aside, touch, or double-click'
          }
          title={isUrdu ? 'مجھے گھسیٹ کر سائیڈ پر کر سکتے ہیں!' : 'Drag me aside, touch, or double-click!'}
          style={{
            width: `${position.charW}px`,
            height: `${position.charH}px`,
            transform: isSpinning
              ? 'rotate(360deg) scale(1.12)'
              : isDragging
              ? 'rotate(-4deg) scale(1.06)'
              : isGliding
              ? `rotate(${alignRight ? '-6deg' : '6deg'}) scale(1.04)`
              : 'rotate(0deg) scale(1)',
            transition: isSpinning
              ? 'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)'
              : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className={`touch-none relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] rounded-full drop-shadow-[0_12px_18px_rgba(19,40,28,0.22)] ${
            isInteractionDisabled
              ? 'pointer-events-none cursor-default'
              : isDragging
              ? 'pointer-events-auto cursor-grabbing'
              : 'pointer-events-auto cursor-grab'
          } ${bodyAnimClass}`}
        >
          <svg
            ref={svgRef}
            viewBox="0 0 160 175"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="tomyGlaze" cx="35%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
                <stop offset="55%" stopColor="#ffffff" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
              </radialGradient>
            </defs>

            {/* Ambient Ground Breeze Shadow Ring */}
            <ellipse
              cx="80"
              cy="161"
              rx="34"
              ry="7"
              fill="#13281c"
              fillOpacity="0.14"
            />

            <g ref={jiggleGroupRef}>
              {/* Angry Ear Steam Puffs & Drama Tags */}
              {activeMood === 'angry' && (
                <g>
                  <circle className="mascot-steam-1" cx="28" cy="60" r="7" fill="#ffffff" stroke="#fca5a5" strokeWidth="1.5" />
                  <circle className="mascot-steam-1" cx="20" cy="48" r="5" fill="#fee2e2" />
                  <circle className="mascot-steam-2" cx="132" cy="60" r="7" fill="#ffffff" stroke="#fca5a5" strokeWidth="1.5" />
                  <circle className="mascot-steam-2" cx="140" cy="48" r="5" fill="#fee2e2" />
                  <text
                    x="14"
                    y="38"
                    fill="#dc2626"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    paintOrder="stroke"
                    fontSize="12"
                    fontWeight="800"
                    className="mascot-haha-1"
                  >
                    OYE!!
                  </text>
                  <text
                    x="112"
                    y="34"
                    fill="#991b1b"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    paintOrder="stroke"
                    fontSize="11.5"
                    fontWeight="800"
                    className="mascot-haha-2"
                  >
                    NOPE!
                  </text>
                </g>
              )}

              {/* Dramatic Sweat Drop when shocked or fuming */}
              {(activeMood === 'shocked' || activeMood === 'angry') && (
                <path
                  d="M126 74 C126 74, 132 82, 129 87 C127.5 89.5, 124.5 89.5, 123 87 C120 82, 126 74, 126 74 Z"
                  fill="#38bdf8"
                  stroke="#0369a1"
                  strokeWidth="1.3"
                  className="mascot-sweat-drop"
                />
              )}

              {/* Sarcastic Floating "SERIOUSLY?!" Tag */}
              {activeMood === 'sarcastic' && (
                <g>
                  <text
                    x="96"
                    y="38"
                    fill="#92400e"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    paintOrder="stroke"
                    fontSize="11.5"
                    fontWeight="800"
                    className="mascot-haha-1"
                  >
                    BRUH...
                  </text>
                </g>
              )}

              {/* Idle-Funny Floating "YAWN~" / "???" Tags (>30s idle) */}
              {activeMood === 'idle-funny' && (
                <g>
                  <text
                    x="10"
                    y="38"
                    fill="#b45309"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    paintOrder="stroke"
                    fontSize="13"
                    fontWeight="800"
                    className="mascot-haha-1"
                  >
                    {idleFunnyState?.action === 'stretch' ? 'YAWN~' : '???'}
                  </text>
                  <text
                    x="108"
                    y="34"
                    fill="#15803d"
                    stroke="#ffffff"
                    strokeWidth="2.4"
                    paintOrder="stroke"
                    fontSize="12"
                    fontWeight="800"
                    className="mascot-haha-2"
                  >
                    {idleFunnyState?.action === 'stretch' ? 'STRETCH!' : 'HELLO?!'}
                  </text>
                </g>
              )}

              {/* Sleepy Floating "Zzz" Snore Letters */}
              {activeMood === 'sleepy' && (
                <g>
                  <text
                    x="104"
                    y="48"
                    fill="#4f46e5"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    paintOrder="stroke"
                    fontSize="15"
                    fontWeight="800"
                    className="mascot-zzz-1"
                  >
                    Z
                  </text>
                  <text
                    x="120"
                    y="36"
                    fill="#4338ca"
                    stroke="#ffffff"
                    strokeWidth="2.4"
                    paintOrder="stroke"
                    fontSize="12.5"
                    fontWeight="800"
                    className="mascot-zzz-2"
                  >
                    z
                  </text>
                  <text
                    x="132"
                    y="24"
                    fill="#6366f1"
                    stroke="#ffffff"
                    strokeWidth="2.2"
                    paintOrder="stroke"
                    fontSize="10.5"
                    fontWeight="800"
                    className="mascot-zzz-3"
                  >
                    z
                  </text>
                </g>
              )}

              {/* Laughing Floating "HAHA!" & "HIHI!" Popups */}
              {activeMood === 'laugh' && (
                <g>
                  <text
                    x="6"
                    y="44"
                    fill="#d97706"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    paintOrder="stroke"
                    fontSize="14"
                    fontWeight="800"
                    className="mascot-haha-1"
                  >
                    HAHA!
                  </text>
                  <text
                    x="112"
                    y="38"
                    fill="#166534"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    paintOrder="stroke"
                    fontSize="13"
                    fontWeight="800"
                    className="mascot-haha-2"
                  >
                    HIHI!
                  </text>
                </g>
              )}

              {/* Happy Celebration Sparkles */}
              {(activeMood === 'happy' || activeMood === 'laugh') && (
                <g>
                  <path
                    className="mascot-sparkle-1"
                    d="M22 40 L25 48 L33 51 L25 54 L22 62 L19 54 L11 51 L19 48 Z"
                    fill="#f59e0b"
                  />
                  <path
                    className="mascot-sparkle-2"
                    d="M138 34 L140 41 L147 43 L140 45 L138 52 L136 45 L129 43 L136 41 Z"
                    fill="#16a34a"
                  />
                  <path
                    className="mascot-sparkle-3"
                    d="M134 86 L136 91 L141 93 L136 95 L134 100 L132 95 L127 93 L132 91 Z"
                    fill="#f59e0b"
                  />
                </g>
              )}

              {/* Tomato Vine Stem & Twin Serrated Botanical Leaflets */}
              <g className="mascot-leaf-bob">
                <path
                  d="M80 49 C80 36, 77 25, 81 15"
                  stroke="#13281c"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M78 29 C65 13, 42 16, 40 31 C45 36, 54 34, 58 38 C66 37, 73 34, 78 29 Z"
                  fill={palette.leafLeft}
                  stroke="#13281c"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  className="transition-colors duration-300"
                />
                <path
                  d="M82 25 C95 9, 118 12, 120 27 C115 32, 106 30, 102 34 C94 33, 87 30, 82 25 Z"
                  fill={palette.leafRight}
                  stroke="#13281c"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  className="transition-colors duration-300"
                />
              </g>

              {/* Cute Forest-Green Botanical Root Boots */}
              <g
                className={
                  walkOffState?.phase === 'walking'
                    ? ''
                    : activeMood === 'laugh' || activeMood === 'happy' || activeMood === 'tease' || activeMood === 'tongue'
                    ? 'mascot-feet-tap'
                    : ''
                }
              >
                <ellipse
                  cx="62"
                  cy="153"
                  rx="12"
                  ry="7"
                  fill="#13281c"
                  className={walkOffState?.phase === 'walking' ? 'mascot-walk-foot-l' : ''}
                />
                <ellipse
                  cx="98"
                  cy="153"
                  rx="12"
                  ry="7"
                  fill="#13281c"
                  className={walkOffState?.phase === 'walking' ? 'mascot-walk-foot-r' : ''}
                />
              </g>

              {/* Left Leaf Arm */}
              <g
                className={
                  activeMood === 'idle-funny' && idleFunnyState?.action === 'stretch'
                    ? ''
                    : activePoint === 'left' || activeMood === 'laugh' || activeMood === 'tongue'
                    ? 'mascot-arm-point-left'
                    : ''
                }
                transform={
                  activeMood === 'idle-funny' && idleFunnyState?.action === 'stretch'
                    ? 'rotate(36 38 98)'
                    : undefined
                }
              >
                <path
                  d="M36 99 C18 95, 11 83, 18 74 C24 67, 34 78, 41 88"
                  fill={palette.bodyMain}
                  stroke="#13281c"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  className="transition-colors duration-300"
                />
                {activePoint === 'left' && activeMood !== 'idle-funny' && (
                  <circle
                    cx="16"
                    cy="73"
                    r="5.2"
                    fill="#faf8f2"
                    stroke="#13281c"
                    strokeWidth="2.4"
                  />
                )}
              </g>

              {/* Right Leaf Arm */}
              <g
                className={
                  activeMood === 'idle-funny' && idleFunnyState?.action === 'stretch'
                    ? ''
                    : activePoint === 'wave' || activeMood === 'laugh' || activeMood === 'tongue'
                    ? 'mascot-arm-wave'
                    : activePoint === 'right'
                    ? 'mascot-arm-point-right'
                    : ''
                }
                transform={
                  activeMood === 'idle-funny' && idleFunnyState?.action === 'stretch'
                    ? 'rotate(-36 122 98)'
                    : undefined
                }
              >
                <path
                  d="M124 99 C142 95, 149 83, 142 74 C136 67, 126 78, 119 88"
                  fill={palette.bodyMain}
                  stroke="#13281c"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  className="transition-colors duration-300"
                />
                {activePoint === 'right' && activeMood !== 'idle-funny' && (
                  <circle
                    cx="144"
                    cy="73"
                    r="5.2"
                    fill="#faf8f2"
                    stroke="#13281c"
                    strokeWidth="2.4"
                  />
                )}
              </g>

              {/* Plump Heirloom Tomato Silhouette */}
              <path
                d="M80 48 C96 42, 128 50, 133 88 C137 123, 115 151, 80 151 C45 151, 23 123, 27 88 C32 50, 64 42, 80 48 Z"
                fill={palette.bodyMain}
                stroke="#13281c"
                strokeWidth="4"
                className="transition-colors duration-300"
              />

              {/* Specular Botanical Glaze */}
              <path
                d="M80 48 C96 42, 128 50, 133 88 C137 123, 115 151, 80 151 C45 151, 23 123, 27 88 C32 50, 64 42, 80 48 Z"
                fill="url(#tomyGlaze)"
              />

              {/* Star-Shaped Tomato Calyx Collar */}
              <path
                d="M54 54 L68 58 L80 45 L92 58 L106 54 L96 64 L80 61 L64 64 Z"
                fill={palette.calyx}
                stroke="#13281c"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />

              {/* AgroVision Accent Scarf */}
              <path
                d="M44 134 Q80 146 116 134 L110 144 Q80 154 50 144 Z"
                fill={palette.scarf}
                stroke="#13281c"
                strokeWidth="2.5"
                className="transition-colors duration-300"
              />

              {/* Rosy Cheeks (extra rosy when laughing!) */}
              <ellipse
                cx="47"
                cy="109"
                rx={activeMood === 'laugh' ? 9.5 : 7.5}
                ry={activeMood === 'laugh' ? 5.5 : 4.5}
                fill={activeMood === 'laugh' ? '#fb7185' : '#fda4af'}
                opacity={activeMood === 'laugh' ? 0.88 : 0.7}
              />
              <ellipse
                cx="113"
                cy="109"
                rx={activeMood === 'laugh' ? 9.5 : 7.5}
                ry={activeMood === 'laugh' ? 5.5 : 4.5}
                fill={activeMood === 'laugh' ? '#fb7185' : '#fda4af'}
                opacity={activeMood === 'laugh' ? 0.88 : 0.7}
              />

              {/* Expressive Eyes (Sleepy, Idle-Funny Stretch/Confused, Tongue 😜, Laughing, Happy, Sarcastic, OR Cursor-Tracking) */}
              {activeMood === 'sleepy' ? (
                <g>
                  {/* Closed peaceful sleeping eyelids + cute eyelashes */}
                  <path
                    d="M49 90 Q62 101 75 90"
                    stroke="#13281c"
                    strokeWidth="4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path d="M53 95 L50 100" stroke="#13281c" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M62 97 L62 102" stroke="#13281c" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M71 95 L74 100" stroke="#13281c" strokeWidth="2.2" strokeLinecap="round" />

                  <path
                    d="M85 90 Q98 101 111 90"
                    stroke="#13281c"
                    strokeWidth="4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path d="M89 95 L86 100" stroke="#13281c" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M98 97 L98 102" stroke="#13281c" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M107 95 L110 100" stroke="#13281c" strokeWidth="2.2" strokeLinecap="round" />
                </g>
              ) : activeMood === 'idle-funny' ? (
                idleFunnyState?.action === 'stretch' ? (
                  <g>
                    {/* Relaxed big-stretch squint eyes */}
                    <path d="M50 93 Q62 83 74 93" stroke="#13281c" strokeWidth="4" strokeLinecap="round" fill="none" />
                    <path d="M86 93 Q98 83 110 93" stroke="#13281c" strokeWidth="4" strokeLinecap="round" fill="none" />
                  </g>
                ) : (
                  <g>
                    {/* Confused darting pupils looking around */}
                    <circle cx="62" cy="91" r="13" fill="#ffffff" stroke="#13281c" strokeWidth="3" />
                    <g className="mascot-confused-pupils">
                      <circle cx="62" cy="91" r="5.4" fill="#13281c" />
                      <circle cx="60" cy="88.5" r="2" fill="#ffffff" />
                    </g>

                    <circle cx="98" cy="91" r="13" fill="#ffffff" stroke="#13281c" strokeWidth="3" />
                    <g className="mascot-confused-pupils">
                      <circle cx="98" cy="91" r="5.4" fill="#13281c" />
                      <circle cx="96" cy="88.5" r="2" fill="#ffffff" />
                    </g>
                  </g>
                )
              ) : activeMood === 'tongue' ? (
                <g>
                  {/* Cheeky 😜 wink on left eye + wide mischievous eye on right */}
                  <path
                    d="M50 83 L69 91 L50 99"
                    stroke="#13281c"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                  <circle cx="98" cy="91" r="13" fill="#ffffff" stroke="#13281c" strokeWidth="3" />
                  <g ref={pupilRightRef}>
                    <circle cx="98" cy="91" r="5.8" fill="#13281c" />
                    <circle cx="96" cy="88.5" r="2.2" fill="#ffffff" />
                  </g>
                </g>
              ) : activeMood === 'laugh' ? (
                <g>
                  <path
                    d="M51 83 L69 91 L51 99"
                    stroke="#13281c"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                  <path
                    d="M109 83 L91 91 L109 99"
                    stroke="#13281c"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </g>
              ) : activeMood === 'happy' ? (
                <g>
                  <path
                    d="M50 92 Q62 79 74 92"
                    stroke="#13281c"
                    strokeWidth="4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M86 92 Q98 79 110 92"
                    stroke="#13281c"
                    strokeWidth="4"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              ) : activeMood === 'sarcastic' ? (
                <g>
                  {/* Deadpan half-lidded side-eye look */}
                  <circle cx="62" cy="91" r="12.5" fill="#ffffff" stroke="#13281c" strokeWidth="3" />
                  <circle cx="66" cy="92" r="5" fill="#13281c" />
                  <circle cx="64.5" cy="90" r="1.8" fill="#ffffff" />
                  <path
                    d="M49 90 A13 13 0 0 1 75 90 Z"
                    fill={palette.bodyMain}
                    stroke="#13281c"
                    strokeWidth="2.8"
                  />

                  <circle cx="98" cy="91" r="12.5" fill="#ffffff" stroke="#13281c" strokeWidth="3" />
                  <circle cx="102" cy="92" r="5" fill="#13281c" />
                  <circle cx="100.5" cy="90" r="1.8" fill="#ffffff" />
                  <path
                    d="M85 90 A13 13 0 0 1 111 90 Z"
                    fill={palette.bodyMain}
                    stroke="#13281c"
                    strokeWidth="2.8"
                  />
                </g>
              ) : (
                <g>
                  <circle
                    cx="62"
                    cy="91"
                    r={activeMood === 'shocked' ? 14 : 12.5}
                    fill="#ffffff"
                    stroke="#13281c"
                    strokeWidth="3"
                  />
                  <g ref={pupilLeftRef}>
                    <circle cx="62" cy="91" r={activeMood === 'shocked' ? 4.2 : 5.8} fill="#13281c" />
                    <circle cx="60" cy="88.5" r="2.1" fill="#ffffff" />
                  </g>

                  <circle
                    cx="98"
                    cy="91"
                    r={activeMood === 'shocked' ? 14 : 12.5}
                    fill="#ffffff"
                    stroke="#13281c"
                    strokeWidth="3"
                  />
                  <g ref={pupilRightRef}>
                    <circle cx="98" cy="91" r={activeMood === 'shocked' ? 4.2 : 5.8} fill="#13281c" />
                    <circle cx="96" cy="88.5" r="2.1" fill="#ffffff" />
                  </g>
                </g>
              )}

              {/* Dynamic Eyebrows */}
              {activeMood === 'angry' ? (
                <g>
                  <path d="M49 69 L72 79" stroke="#450a0a" strokeWidth="3.8" strokeLinecap="round" fill="none" />
                  <path d="M111 69 L88 79" stroke="#450a0a" strokeWidth="3.8" strokeLinecap="round" fill="none" />
                </g>
              ) : activeMood === 'idle-funny' ? (
                idleFunnyState?.action === 'stretch' ? (
                  <g>
                    <path d="M49 69 Q62 61 73 70" stroke="#13281c" strokeWidth="3.4" strokeLinecap="round" fill="none" />
                    <path d="M87 70 Q98 61 111 69" stroke="#13281c" strokeWidth="3.4" strokeLinecap="round" fill="none" />
                  </g>
                ) : (
                  <g>
                    {/* Asymmetric puzzled eyebrows */}
                    <path d="M49 66 Q61 57 73 68" stroke="#13281c" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                    <path d="M87 75 Q99 71 111 77" stroke="#13281c" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                  </g>
                )
              ) : activeMood === 'tongue' ? (
                <g>
                  <path d="M49 71 Q61 65 73 74" stroke="#13281c" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                  <path d="M87 67 Q98 58 111 68" stroke="#13281c" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                </g>
              ) : activeMood === 'sleepy' ? (
                <g>
                  <path d="M50 76 Q62 72 73 77" stroke="#13281c" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                  <path d="M87 77 Q98 72 110 76" stroke="#13281c" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                </g>
              ) : activeMood === 'sarcastic' ? (
                <g>
                  {/* One skeptical raised brow, one flat deadpan brow */}
                  <path d="M49 69 Q61 60 73 71" stroke="#13281c" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                  <path d="M87 74 L111 73" stroke="#13281c" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                </g>
              ) : activeMood === 'laugh' || activeMood === 'shocked' ? (
                <g>
                  <path d="M49 67 Q62 59 73 67" stroke="#13281c" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                  <path d="M87 67 Q98 59 111 67" stroke="#13281c" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                </g>
              ) : activeMood === 'tease' ? (
                <g>
                  <path d="M50 69 Q62 63 72 72" stroke="#13281c" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                  <path d="M88 75 Q98 72 110 75" stroke="#13281c" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                </g>
              ) : (
                <g>
                  <path d="M50 73 Q62 68 72 74" stroke="#13281c" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                  <path d="M88 74 Q98 68 110 73" stroke="#13281c" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                </g>
              )}

              {/* Mouth States */}
              {activeMood === 'sleepy' ? (
                <ellipse cx="80" cy="119" rx="5.5" ry="6.5" fill="#991b1b" stroke="#13281c" strokeWidth="2.8" />
              ) : activeMood === 'idle-funny' ? (
                idleFunnyState?.action === 'stretch' ? (
                  <g>
                    {/* Big yawn mouth */}
                    <ellipse cx="80" cy="119" rx="8" ry="10" fill="#991b1b" stroke="#13281c" strokeWidth="2.8" />
                    <ellipse cx="80" cy="124" rx="4.5" ry="3" fill="#fb7185" />
                  </g>
                ) : (
                  /* Confused squiggly mouth */
                  <path
                    d="M66 118 Q73 113 80 118 T94 118"
                    stroke="#13281c"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                )
              ) : activeMood === 'tongue' ? (
                <g>
                  {/* Cheeky grin + playful little pink tongue sticking out */}
                  <path
                    d="M62 111 Q80 129 98 111 Z"
                    fill="#991b1b"
                    stroke="#13281c"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <g className="mascot-tongue-wiggle">
                    <path
                      d="M73 115 C73 134, 90 135, 91 115 Z"
                      fill="#fb7185"
                      stroke="#13281c"
                      strokeWidth="2.6"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M82 116 L82 126"
                      stroke="#be123c"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </g>
                </g>
              ) : activeMood === 'laugh' ? (
                <g>
                  <path
                    d="M60 110 Q80 138 100 110 Z"
                    fill="#991b1b"
                    stroke="#13281c"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <path d="M70 124 Q80 118 90 124 Q80 130 70 124 Z" fill="#fb7185" />
                </g>
              ) : activeMood === 'sarcastic' ? (
                <path
                  d="M66 119 Q82 120 96 112"
                  stroke="#13281c"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : activeMood === 'shocked' ? (
                <ellipse cx="80" cy="120" rx="7.5" ry="9.5" fill="#991b1b" stroke="#13281c" strokeWidth="3" />
              ) : activeMood === 'happy' ? (
                <path
                  d="M64 112 Q80 133 96 112 Z"
                  fill="#991b1b"
                  stroke="#13281c"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              ) : activeMood === 'angry' ? (
                <path
                  d="M64 123 Q80 109 96 123"
                  stroke="#450a0a"
                  strokeWidth="4"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : (
                <path
                  d="M67 115 Q80 125 94 113"
                  stroke="#13281c"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  fill="none"
                />
              )}
            </g>
          </svg>
        </button>
      </div>
    </div>
  );
};
