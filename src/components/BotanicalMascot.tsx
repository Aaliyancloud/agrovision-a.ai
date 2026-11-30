import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMotion } from '../context/MotionContext';
import { MascotMood, subscribeMascotEvents } from '../utils/mascotEvents';

interface TourStageConfig {
  id: string;
  selector: string;
  side: 'left' | 'right' | 'center-right' | 'center-left';
  verticalRatio: number; // 0.25 (upper) to 0.78 (lower)
  point: 'left' | 'right' | 'wave';
  mood: MascotMood;
  en: string;
  ur: string;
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
  },
  {
    id: 'why-leaves',
    selector: '#why-leaves',
    side: 'left',
    verticalRatio: 0.56,
    point: 'right',
    mood: 'guide',
    en: "Suno bhai! Bimari pehle patte pe aati hai — warna jab tamatar kharab hoga to sirf chatni banegi! 😂🌿",
    ur: 'سنو بھائی! بیماری پہلے پتے پر آتی ہے — ورنہ جب ٹماٹر خراب ہو گا تو صرف چٹنی ہی بنے گی! 😂🌿',
  },
  {
    id: 'weather',
    selector: '#weather',
    side: 'right',
    verticalRatio: 0.52,
    point: 'left',
    mood: 'guide',
    en: "Mausam check karo! Zara 'Sindh Belt' dabao aur dekho 78% garmi-nemi mein meri shakal kaise laal hoti hai! 🥵🌦️",
    ur: "موسم چیک کرو! ذرا 'سندھ بیلٹ' دباؤ اور دیکھو 78% گرمی نمی میں میری شکل کیسے لال ہوتی ہے! 🥵🌦️",
  },
  {
    id: 'inside-leaf',
    selector: '#inside-leaf',
    side: 'left',
    verticalRatio: 0.58,
    point: 'right',
    mood: 'guide',
    en: "X-Ray chashma pehn lo! Chalo patte ke andar jhaank ke dekhein ke fungus kahan chhup ke baithi hai! 🔍🔬",
    ur: 'ایکس رے چشمہ پہن لو! چلو پتے کے اندر جھانک کر دیکھیں کہ فنگس کہاں چھپ کر بیٹھی ہے! 🔍🔬',
  },
  {
    id: 'smart-sensors',
    selector: '#smart-sensors',
    side: 'right',
    verticalRatio: 0.48,
    point: 'left',
    mood: 'guide',
    en: "Mitti ke sliders hilao! Zyada pani dala to main doob jaunga, aur bilkul sukha diya to papad ban jaunga! 💧🤣",
    ur: 'مٹی کے سلائیڈر ہلاؤ! زیادہ پانی ڈالا تو میں ڈوب جاؤں گا، اور خشک رکھا تو پاپڑ بن جاؤں گا! 💧🤣',
  },
  {
    id: 'care-library',
    selector: '#care-library',
    side: 'left',
    verticalRatio: 0.54,
    point: 'right',
    mood: 'guide',
    en: "Tamatar Hospital khul gaya! Yahan 10 bimarion ka desi ilaj aur neem spray recipes free mil rahi hain! 🏥🌿",
    ur: 'ٹماٹر ہسپتال کھل گیا! یہاں 10 بیماریوں کا دیسی علاج اور نیم اسپرے نسخے بالکل مفت مل رہے ہیں! 🏥🌿',
  },
  {
    id: 'diagnostic',
    selector: '#diagnostic',
    side: 'right',
    verticalRatio: 0.34,
    point: 'left',
    mood: 'tease',
    en: "Asli AI Scanner! Aam (Mango) ya dhundhli photo daal ke dekho — Stage 1 bouncer foran bahar phenk dega! 😎📸",
    ur: 'اصلی اے آئی اسکینر! آم یا دھندلی تصویر ڈال کر دیکھو — اسٹیج 1 باؤنسر فوراً باہر پھینک دے گا! 😎📸',
  },
  {
    id: 'how-ai-sees',
    selector: '#how-ai-sees',
    side: 'left',
    verticalRatio: 0.55,
    point: 'right',
    mood: 'guide',
    en: "AI tukka nahi maarta bhai! Pehle rang aur shape check karta hai, phir doctor ban ke ilaj batata hai! 🧠✨",
    ur: 'اے آئی تکا نہیں مارتا بھائی! پہلے رنگ اور شکل چیک کرتا ہے، پھر ڈاکٹر بن کر علاج بتاتا ہے! 🧠✨',
  },
  {
    id: 'questions',
    selector: '#questions',
    side: 'right',
    verticalRatio: 0.52,
    point: 'left',
    mood: 'guide',
    en: "Dimagh mein sawal ghoom rahe hain? Yahan saare jugadu aur scientific jawab likhe hain — parh lo! 💡🤓",
    ur: 'دماغ میں سوال گھوم رہے ہیں؟ یہاں سارے جگاڑو اور سائنسی جواب لکھے ہیں — پڑھ لو! 💡🤓',
  },
  {
    id: 'project-credits',
    selector: '#project-credits',
    side: 'left',
    verticalRatio: 0.56,
    point: 'right',
    mood: 'happy',
    en: "Milo hamare boss Sir Abdul Razak aur genius team se! Card pe touch karo to palat ke secret bio niklega! 🎓🔥",
    ur: 'ملو ہمارے باس سر عبدالرزاق اور جینئس ٹیم سے! کارڈ پر ٹچ کرو تو پلٹ کر سیکرٹ بائیو نکلے گا! 🎓🔥',
  },
  {
    id: 'investors',
    selector: '#investors',
    side: 'right',
    verticalRatio: 0.46,
    point: 'left',
    mood: 'happy',
    en: "VIP section! Ye crop experts aur supporters hamare AgroVision rocket ko upar urra rahe hain! 🚀🌱",
    ur: 'وی آئی پی سیکشن! یہ ماہرین اور سپورٹرز ہمارے ایگرو وژن راکٹ کو اوپر اڑا رہے ہیں! 🚀🌱',
  },
  {
    id: 'footer',
    selector: 'footer',
    side: 'left',
    verticalRatio: 0.58,
    point: 'wave',
    mood: 'laugh',
    en: "Safar khatam bhai! Ab upar ja ke ek tamatar ka patta to scan kar lo — Tata Bye-Bye hahahaha! 👋😂",
    ur: 'سفر ختم بھائی! اب اوپر جا کر ایک ٹماٹر کا پتہ تو اسکین کر لو — ٹاٹا بائے بائے ہاہاہا! 👋😂',
  },
];

const TOUCH_INTERACTION_LINES: Array<{
  mood: MascotMood;
  en: string;
  ur: string;
}> = [
  {
    mood: 'laugh',
    en: "Hehe! Don't tease me yaar! Mujhe gudgudi hoti hai — go bother your overwatered basil instead! 😂🌿",
    ur: 'ہاہاہا! مجھے چھیڑو مت یار! مجھے گدگدی ہوتی ہے — جا کر اپنے زیادہ پانی والے پودے کو دیکھو! 😂🌿',
  },
  {
    mood: 'sarcastic',
    en: "Oh look, 'Plant Parent of the Year'! Subah shaam balti bhar paani daal ke kehte ho 'pata nahi roots kyun sadh gayin' — classic! 🙄💧",
    ur: 'واہ پلانٹ پیرنٹ آف دی ایئر! صبح شام بالٹی بھر پانی ڈال کر کہتے ہو پتا نہیں جڑیں کیوں گل گئیں — کمال ہے! 🙄💧',
  },
  {
    mood: 'laugh',
    en: "Oye hath hatao! Don't tease me bro, main koi mint chutney ka patta nahi hoon hahaha! 🤣🍅",
    ur: 'اوئے ہاتھ ہٹاؤ! مجھے تنگ مت کرو بھائی، میں کوئی پودینے کی چٹنی کا پتہ نہیں ہوں ہاہاہا! 🤣🍅',
  },
  {
    mood: 'sarcastic',
    en: "Seriously? Ek din paani bhool ke agle din poori swimming pool daalne ko 'plant care' nahi kehte, bestie! 🪣😒",
    ur: 'سچ میں؟ ایک دن پانی بھول کر اگلے دن پورا سوئمنگ پول ڈالنے کو پودوں کی دیکھ بھال نہیں کہتے! 🪣😒',
  },
  {
    mood: 'sarcastic',
    en: "Tomato plant drama level: 1000. Ek hawa ka jhonka aaya nahi aur patte aise latak jaate hain jaise Oscar jeetna ho! 🎭🌱",
    ur: 'ٹماٹر کے پودے کا ڈرامہ لیول 1000۔ ذرا سی ہوا چلی نہیں اور پتے ایسے لٹک جاتے ہیں جیسے آسکر جیتنا ہو! 🎭🌱',
  },
  {
    mood: 'laugh',
    en: "Hahaha bas kar bhai! Touch karne se pehle 'Scan a Tomato Leaf' dabao — Google pe 'why is leaf yellow' search mat karo! 😆🔍",
    ur: 'ہاہاہا بس کر بھائی! مجھے چھیڑنے سے پہلے اسکین بٹن دباؤ — گوگل پر پتے پیلے ہونے کی وجہ مت ڈھونڈو! 😆🔍',
  },
];

const POKE_SARCASTIC_LINES: Array<{
  mood: MascotMood;
  en: string;
  ur: string;
}> = [
  {
    mood: 'laugh',
    en: "Haha! Don't tease me yaar! Jao apni 'I totally watered it yesterday' wali story kisi aur ko sunao! 😂💧",
    ur: 'ہاہا! مجھے چھیڑو مت یار! جاؤ اپنی کل پانی دینے والی جھوٹی کہانی کسی اور کو سناؤ! 😂💧',
  },
  {
    mood: 'sarcastic',
    en: "Bhai main AI plant scanner hoon, tumhara emotional support Tamatar nahi! Thodi dhoop aur drainage de do bas! 🙄☀️",
    ur: 'بھائی میں اے آئی پلانٹ اسکینر ہوں، تمہارا ایموشنل سپورٹ ٹماٹر نہیں! بس تھوڑی دھوپ اور نکاسی دے دو! 🙄☀️',
  },
  {
    mood: 'sarcastic',
    en: "Waah, 3rd tap! Itna effort agar pruning aur soil pH check karne pe laga lete to ab tak salsa ban chuka hota! 😏🧪",
    ur: 'واہ تیسری بار کلک! اتنی محنت اگر پودے کی کانٹ چھانٹ اور مٹی کے پی ایچ پر کر لیتے تو اب تک چٹنی بن چکی ہوتی! 😏🧪',
  },
];

export const BotanicalMascot: React.FC = () => {
  const { isUrdu } = useLanguage();
  const { calmMode } = useMotion();

  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [scrollYPos, setScrollYPos] = useState(0);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [hasModalOpen, setHasModalOpen] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [reactionOverride, setReactionOverride] = useState<{
    mood: MascotMood;
    en: string;
    ur: string;
    pointDirection?: 'left' | 'right' | 'wave';
  } | null>(null);
  const [isGliding, setIsGliding] = useState(false);
  const [airParticles, setAirParticles] = useState<AirParticle[]>([]);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const pupilLeftRef = useRef<SVGGElement | null>(null);
  const pupilRightRef = useRef<SVGGElement | null>(null);
  const overrideTimerRef = useRef<number | null>(null);
  const glideTimerRef = useRef<number | null>(null);
  const spinTimerRef = useRef<number | null>(null);
  const pokeCountRef = useRef(0);
  const touchIdxRef = useRef(0);
  const lastTouchReactRef = useRef(0);
  const pokeResetTimerRef = useRef<number | null>(null);
  const particleIdRef = useRef(1);
  const prevPosRef = useRef<{ left: number; top: number } | null>(null);
  const lastScrollSpawnRef = useRef(0);
  const prevScrollYRef = useRef(0);
  const positionRef = useRef({
    left: 0,
    top: 0,
    bubbleW: 268,
    charW: 124,
    charH: 136,
    totalH: 242,
    alignSide: 'right' as 'left' | 'right',
  });

  // Track viewport size cleanly
  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Step aside cleanly when any modal dialog opens
  useEffect(() => {
    const checkModals = () => {
      const openModal = document.querySelector('[role="dialog"][aria-modal="true"]');
      setHasModalOpen(Boolean(openModal));
    };
    checkModals();
    const observer = new MutationObserver(checkModals);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    return () => observer.disconnect();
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

  // Helper to show temporary reaction cleanly
  const triggerReaction = useCallback(
    (
      payload: {
        mood: MascotMood;
        en: string;
        ur: string;
        pointDirection?: 'left' | 'right' | 'wave';
      },
      durationMs = 4200
    ) => {
      if (overrideTimerRef.current) {
        window.clearTimeout(overrideTimerRef.current);
      }
      setReactionOverride(payload);
      overrideTimerRef.current = window.setTimeout(() => {
        setReactionOverride(null);
      }, durationMs);
    },
    []
  );

  // Compute current scroll-choreographed position
  const stage = TOUR_STAGES[activeStageIdx] ?? TOUR_STAGES[0];
  const activeMood: MascotMood = reactionOverride?.mood ?? stage.mood;
  const activePoint: 'left' | 'right' | 'wave' = reactionOverride?.pointDirection ?? stage.point;
  const bubbleText = reactionOverride
    ? isUrdu
      ? reactionOverride.ur
      : reactionOverride.en
    : isUrdu
    ? stage.ur
    : stage.en;

  const position = useMemo(() => {
    const vw = viewport.w;
    const vh = viewport.h;
    const isMobile = vw < 768;

    const charW = isMobile ? 102 : 124;
    const charH = isMobile ? 114 : 136;
    const bubbleW = isCollapsed ? charW : isMobile ? 222 : 276;
    const totalH = isCollapsed ? charH : isMobile ? 210 : 246;

    // Gentle scroll-linked horizontal wander so it never sits static even inside tall sections
    const wanderX = isMobile
      ? Math.sin(scrollYPos * 0.0065) * 18
      : Math.sin(scrollYPos * 0.0042) * Math.min(72, vw * 0.06);
    const wanderY = Math.cos(scrollYPos * 0.0055) * (isMobile ? 10 : 18);

    let baseLeft = vw - bubbleW - 28;
    if (stage.side === 'left') {
      baseLeft = isMobile ? 12 : Math.max(24, vw * 0.035);
    } else if (stage.side === 'center-left') {
      baseLeft = isMobile ? 16 : Math.max(24, vw * 0.24);
    } else if (stage.side === 'center-right') {
      baseLeft = isMobile ? vw - bubbleW - 14 : Math.min(vw - bubbleW - 28, vw * 0.62);
    } else {
      baseLeft = isMobile ? vw - bubbleW - 14 : vw - bubbleW - Math.max(28, vw * 0.038);
    }

    let targetLeft = baseLeft + wanderX;
    let targetTop = vh * stage.verticalRatio - totalH * 0.5 + wanderY;

    // Strict horizontal bounds
    targetLeft = Math.max(10, Math.min(vw - bubbleW - 10, targetLeft));

    // Strict vertical bounds: never overlap Navbar (76px -> clamp >= 88px)
    const minTop = 88;
    const isRightCornerZone = targetLeft + bubbleW > vw - 140;
    const bottomSafePadding = scrollYPos > 200 && isRightCornerZone ? 112 : 18;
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
  }, [viewport, stage.side, stage.verticalRatio, scrollYPos, isCollapsed]);

  positionRef.current = position;

  // Trigger white air burst & lean animation whenever mascot position changes meaningfully
  useEffect(() => {
    const prev = prevPosRef.current;
    if (prev) {
      const dx = position.left - prev.left;
      const dy = position.top - prev.top;
      const dist = Math.hypot(dx, dy);
      if (dist > 34) {
        setIsGliding(true);
        if (glideTimerRef.current) window.clearTimeout(glideTimerRef.current);
        glideTimerRef.current = window.setTimeout(() => setIsGliding(false), 680);

        const charCenterX = prev.left + (position.alignSide === 'left' ? position.charW * 0.5 : position.bubbleW - position.charW * 0.5);
        const charCenterY = prev.top + position.totalH - position.charH * 0.45;
        spawnWhiteAirTrail(charCenterX, charCenterY, dx, dy, dist > 160 ? 6 : 4);
      }
    }
    prevPosRef.current = { left: position.left, top: position.top };
  }, [position.left, position.top, position.alignSide, position.bubbleW, position.charW, position.charH, position.totalH, spawnWhiteAirTrail]);

  // Track scroll across window/containers + emit white air trail + fast-scroll shocked reaction
  useEffect(() => {
    const getScrollTop = () =>
      Math.max(
        window.scrollY || 0,
        window.pageYOffset || 0,
        document.scrollingElement?.scrollTop || 0,
        document.documentElement?.scrollTop || 0
      );

    const handleScroll = () => {
      const currentY = getScrollTop();
      setScrollYPos(currentY);

      const midY = window.innerHeight * 0.48;
      let matchedIdx = 0;

      for (let i = 0; i < TOUR_STAGES.length; i++) {
        const el =
          i === 0
            ? document.querySelector('main > section')
            : document.querySelector(TOUR_STAGES[i].selector);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= midY && rect.bottom >= 90) {
          matchedIdx = i;
        }
      }

      const docHeight = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight
      );
      if (currentY + window.innerHeight >= docHeight - 160) {
        matchedIdx = TOUR_STAGES.length - 1;
      }

      setActiveStageIdx(matchedIdx);

      const now = performance.now();
      const scrollDelta = currentY - prevScrollYRef.current;
      prevScrollYRef.current = currentY;

      // Fast scroll comedic reaction
      if (Math.abs(scrollDelta) > 210 && now - lastScrollSpawnRef.current > 240) {
        triggerReaction(
          {
            mood: 'shocked',
            en: "Whoa! Aaram se scroll karo bhai — hawa mein ud ke gir jaunga! 💨😲",
            ur: 'اوئے! آرام سے سکرول کرو بھائی — ہوا میں اڑ کر گر جاؤں گا! 💨😲',
          },
          2100
        );
      }

      if (Math.abs(scrollDelta) > 3 && now - lastScrollSpawnRef.current > 68) {
        lastScrollSpawnRef.current = now;
        const el = wrapperRef.current;
        const pos = positionRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          const charCenterX =
            pos.alignSide === 'left'
              ? rect.left + pos.charW * 0.5
              : rect.right - pos.charW * 0.5;
          const charCenterY = rect.bottom - pos.charH * 0.42;
          const swayDx = Math.cos(currentY * 0.005) * 48;
          spawnWhiteAirTrail(
            charCenterX,
            charCenterY,
            swayDx,
            scrollDelta > 0 ? 52 : -52,
            3
          );
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('scroll', handleScroll, { passive: true, capture: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('scroll', handleScroll, { capture: true });
    };
  }, [spawnWhiteAirTrail, triggerReaction]);

  // Cursor-tracking pupils (mouse + touch)
  useEffect(() => {
    const trackPupils = (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      const pLeft = pupilLeftRef.current;
      const pRight = pupilRightRef.current;
      if (!svg || !pLeft || !pRight) return;

      const rect = svg.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const angle = Math.atan2(clientY - cy, clientX - cx);
      const maxOffset = 3.8;
      const mx = (Math.cos(angle) * maxOffset).toFixed(1);
      const my = (Math.sin(angle) * maxOffset).toFixed(1);

      pLeft.setAttribute('transform', `translate(${mx}, ${my})`);
      pRight.setAttribute('transform', `translate(${mx}, ${my})`);
    };

    const onMouseMove = (e: MouseEvent) => trackPupils(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) trackPupils(e.touches[0].clientX, e.touches[0].clientY);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  // Subscribe to organic app events
  useEffect(() => {
    return subscribeMascotEvents((payload) => {
      triggerReaction(
        {
          mood: payload.mood,
          en: payload.en,
          ur: payload.ur,
          pointDirection: payload.pointDirection,
        },
        payload.durationMs ?? 4800
      );
    });
  }, [triggerReaction]);

  useEffect(() => {
    return () => {
      if (overrideTimerRef.current) window.clearTimeout(overrideTimerRef.current);
      if (glideTimerRef.current) window.clearTimeout(glideTimerRef.current);
      if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
      if (pokeResetTimerRef.current) window.clearTimeout(pokeResetTimerRef.current);
    };
  }, []);

  // Touching / Hovering Tomy triggers funny/sarcastic Roman Urdu + casual English banter
  const handleMascotTouch = () => {
    const now = performance.now();
    if (now - lastTouchReactRef.current < 900) return;
    lastTouchReactRef.current = now;

    if (isCollapsed) {
      setIsCollapsed(false);
    }

    const line = TOUCH_INTERACTION_LINES[touchIdxRef.current % TOUCH_INTERACTION_LINES.length];
    touchIdxRef.current += 1;

    const el = wrapperRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      spawnWhiteAirTrail(rect.left + rect.width / 2, rect.bottom - 38, -32, -34, 4);
    }

    triggerReaction(
      {
        mood: line.mood,
        en: line.en,
        ur: line.ur,
      },
      4200
    );
  };

  // Tapping / Poking Tomy cycles through sarcastic gardening roasts -> dramatic tomato-red anger!
  const handleMascotPoke = () => {
    if (isCollapsed) {
      setIsCollapsed(false);
    }

    pokeCountRef.current += 1;
    if (pokeResetTimerRef.current) window.clearTimeout(pokeResetTimerRef.current);
    pokeResetTimerRef.current = window.setTimeout(() => {
      pokeCountRef.current = 0;
    }, 7000);

    const el = wrapperRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      spawnWhiteAirTrail(rect.left + rect.width / 2, rect.bottom - 36, 40, -30, 5);
    }

    if (pokeCountRef.current >= 4) {
      triggerReaction(
        {
          mood: 'angry',
          en: "BAS BHAI! Itna poke karoge to main full 'dramatic indoor plant' ban ke saari leaves drop kar dunga — ja ke leaf scan karo! 😤🔥",
          ur: 'بس بھائی! اتنا تنگ کرو گے تو میں پورا ڈرامہ پلانٹ بن کر سارے پتے گرا دوں گا — جا کر اسکین کرو! 😤🔥',
        },
        4500
      );
    } else {
      const line = POKE_SARCASTIC_LINES[(pokeCountRef.current - 1) % POKE_SARCASTIC_LINES.length];
      triggerReaction(
        {
          mood: line.mood,
          en: line.en,
          ur: line.ur,
        },
        4200
      );
    }
  };

  // Double clicking Tomy makes him spin 360 degrees with a gardening roast
  const handleMascotDoubleClick = () => {
    setIsSpinning(true);
    if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
    spinTimerRef.current = window.setTimeout(() => setIsSpinning(false), 750);

    const el = wrapperRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      spawnWhiteAirTrail(rect.left + rect.width / 2, rect.bottom - 36, 0, -50, 7);
    }

    triggerReaction(
      {
        mood: 'laugh',
        en: "Weeeee!! 360 spin — bilkul uss ceiling fan ki tarah jo tum greenhouse mein lagana bhool gaye bestie! 🌀🤣",
        ur: 'وِیییی!! 360 چکر — بالکل اس پنکھے کی طرح جو تم گرین ہاؤس میں لگانا بھول گئے بھائی! 🌀🤣',
      },
      4200
    );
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
    activeMood === 'angry'
      ? 'mascot-anim-angry'
      : activeMood === 'laugh'
      ? 'mascot-anim-laugh'
      : activeMood === 'sarcastic'
      ? 'mascot-anim-sarcastic'
      : activeMood === 'shocked'
      ? 'mascot-anim-shocked'
      : activeMood === 'happy'
      ? 'mascot-anim-happy'
      : activeMood === 'tease'
      ? 'mascot-anim-tease'
      : 'mascot-anim-idle';

  const alignRight = position.alignSide === 'right';

  return (
    <div className="no-print" aria-live="polite">
      {/* White Air / Vapor / Mist Trail Particle Layer */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none z-[54] overflow-hidden transition-opacity duration-300 ${
          hasModalOpen ? 'opacity-0' : 'opacity-100'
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

      {/* Main Moving Mascot Wrapper */}
      <div
        ref={wrapperRef}
        dir="ltr"
        style={{
          left: `${position.left}px`,
          top: `${position.top}px`,
          width: `${position.bubbleW}px`,
          transition:
            'left 1.05s cubic-bezier(0.22, 1, 0.36, 1), top 1.05s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease',
        }}
        className={`fixed z-[55] flex flex-col select-none pointer-events-none ${
          alignRight ? 'items-end' : 'items-start'
        } ${hasModalOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      >
        {/* Dynamic Funny Bilingual Speech Bubble */}
        {!isCollapsed && (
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
            className="mascot-speech-bubble pointer-events-auto relative mb-2.5 w-full rounded-2xl border-2 px-3.5 py-2.5 shadow-[0_12px_28px_rgba(19,40,28,0.16)] transition-colors duration-300"
          >
            <div className="flex items-start justify-between gap-2">
              <p
                style={{ color: palette.bubbleText }}
                className={`text-xs sm:text-[13px] font-semibold leading-snug ${
                  isUrdu ? 'text-right font-urdu' : 'text-left'
                }`}
              >
                {bubbleText}
              </p>

              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                aria-label={isUrdu ? 'گائیڈ پیغام چھپائیں' : 'Minimize guide message'}
                title={isUrdu ? 'چھپائیں' : 'Minimize message'}
                className="p-0.5 rounded-md text-[#2f4739]/70 hover:text-[#13281c] hover:bg-black/5 shrink-0 cursor-pointer transition-colors"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Original AgroVision Heirloom Tomato-Leaf Companion SVG */}
        <button
          type="button"
          onMouseEnter={handleMascotTouch}
          onTouchStart={handleMascotTouch}
          onClick={handleMascotPoke}
          onDoubleClick={handleMascotDoubleClick}
          aria-label={
            isUrdu
              ? 'ٹومی ایگرو وژن گائیڈ'
              : 'Tomy AgroVision Companion — touch or click for funny reactions'
          }
          title={isUrdu ? 'مجھے ٹچ مت کرو ہاہاہا!' : "Touch me — Don't tease me!"}
          style={{
            width: `${position.charW}px`,
            height: `${position.charH}px`,
            transform: isSpinning
              ? 'rotate(360deg) scale(1.12)'
              : isGliding
              ? `rotate(${alignRight ? '-6deg' : '6deg'}) scale(1.04)`
              : 'rotate(0deg) scale(1)',
            transition: isSpinning
              ? 'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)'
              : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className={`pointer-events-auto relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] rounded-full cursor-pointer drop-shadow-[0_12px_18px_rgba(19,40,28,0.22)] ${bodyAnimClass}`}
        >
          {isCollapsed && (
            <span
              aria-hidden="true"
              className="absolute -top-1.5 right-0 w-5 h-5 rounded-full bg-white border border-[#13281c] text-[#13281c] flex items-center justify-center shadow-sm"
            >
              <ChevronUp className="w-3 h-3" />
            </span>
          )}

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

            {/* Angry Ear Steam Puffs */}
            {activeMood === 'angry' && (
              <g>
                <circle className="mascot-steam-1" cx="28" cy="60" r="7" fill="#ffffff" stroke="#fca5a5" strokeWidth="1.5" />
                <circle className="mascot-steam-1" cx="20" cy="48" r="5" fill="#fee2e2" />
                <circle className="mascot-steam-2" cx="132" cy="60" r="7" fill="#ffffff" stroke="#fca5a5" strokeWidth="1.5" />
                <circle className="mascot-steam-2" cx="140" cy="48" r="5" fill="#fee2e2" />
              </g>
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

            {/* Laughing Floating "HAHA!" Popups */}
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
                  x="114"
                  y="38"
                  fill="#166534"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                  paintOrder="stroke"
                  fontSize="13"
                  fontWeight="800"
                  className="mascot-haha-2"
                >
                  HEHE!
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
            <g>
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
            <ellipse cx="62" cy="153" rx="12" ry="7" fill="#13281c" />
            <ellipse cx="98" cy="153" rx="12" ry="7" fill="#13281c" />

            {/* Left Leaf Arm */}
            <g className={activePoint === 'left' || activeMood === 'laugh' ? 'mascot-arm-point-left' : ''}>
              <path
                d="M36 99 C18 95, 11 83, 18 74 C24 67, 34 78, 41 88"
                fill={palette.bodyMain}
                stroke="#13281c"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="transition-colors duration-300"
              />
              {activePoint === 'left' && (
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
                activePoint === 'wave' || activeMood === 'laugh'
                  ? 'mascot-arm-wave'
                  : activePoint === 'right'
                  ? 'mascot-arm-point-right'
                  : ''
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
              {activePoint === 'right' && (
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

            {/* Expressive Eyes (Laughing > <, Happy ^ ^, Sarcastic half-lidded side-eye, OR Cursor-Tracking) */}
            {activeMood === 'laugh' ? (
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
            {activeMood === 'laugh' ? (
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
          </svg>
        </button>
      </div>
    </div>
  );
};
