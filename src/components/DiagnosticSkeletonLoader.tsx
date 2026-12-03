import React, { useEffect, useState } from 'react';
import { Sparkles, Cpu, ShieldCheck, Crosshair, Layers, Clock } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface DiagnosticSkeletonLoaderProps {
  stepText: string;
  imageUri?: string | null;
}

export const DiagnosticSkeletonLoader: React.FC<DiagnosticSkeletonLoaderProps> = ({
  stepText,
  imageUri
}) => {
  const { isUrdu } = useLanguage();
  const [elapsedTenths, setElapsedTenths] = useState<number>(0);

  useEffect(() => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      setElapsedTenths(Math.floor((Date.now() - start) / 100));
    }, 200);
    return () => window.clearInterval(timer);
  }, []);

  const elapsedSeconds = (elapsedTenths / 10).toFixed(1);
  const isTakingLonger = elapsedTenths >= 100; // >= 10s

  return (
    <div
      className="w-full mt-6 pt-6 border-t border-[#cbdcd0]/70 animate-in fade-in duration-300"
      role="status"
      aria-live="polite"
    >
      {/* Honest Live Status Header & Indeterminate Activity Track */}
      <div className="max-w-3xl mx-auto mb-8 space-y-3">
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
        >
          <span className="text-emerald-950 flex items-center gap-2 font-bold tracking-tight">
            <span className="relative flex h-3 w-3 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-600" />
            </span>
            <span>
              {stepText ||
                (isUrdu
                  ? 'جیمنائی وژن اے آئی تصویر کا معائنہ کر رہا ہے...'
                  : 'Analyzing specimen with Gemini Vision AI...')}
            </span>
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] uppercase tracking-wider text-emerald-800 font-semibold px-2.5 py-0.5 rounded bg-[#edf5ef] border border-[#cbdcd0]">
              {isUrdu ? 'اے آئی تجزیہ جاری' : 'Live AI Scan'}
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-950 font-bold bg-emerald-100 px-2.5 py-0.5 rounded-md border border-emerald-300 tabular-nums">
              <Clock className="w-3 h-3 text-emerald-700" />
              <span>{elapsedSeconds}s</span>
            </span>
          </div>
        </div>

        {/* Honest Indeterminate Activity Bar (no artificial percentage numbers) */}
        <div className="w-full h-3 rounded-full bg-[#edf5ef] border border-[#cbdcd0] overflow-hidden p-0.5 shadow-inner relative">
          <div className="h-full w-2/5 bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-500 rounded-full animate-[shimmer_1.4s_ease-in-out_infinite] shadow-xs" />
        </div>

        {isTakingLonger && (
          <p
            dir={isUrdu ? 'rtl' : 'ltr'}
            className="text-[11px] text-center text-[#3d5947] font-medium"
          >
            {isUrdu
              ? 'تفصیلی نباتاتی تجزیہ جاری ہے (زیادہ سے زیادہ 45 سیکنڈ کی حد)۔ براہ کرم انتظار کریں...'
              : 'Detailed visual analysis is still running (automatically times out at 45s if server does not respond).'}
          </p>
        )}
      </div>

      {/* Holographic Diagnostic Chamber & Honest Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Specimen Scan Chamber */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="relative rounded-3xl overflow-hidden border-2 border-emerald-500/60 bg-[#0a1811] aspect-square shadow-xl flex items-center justify-center select-none group">
            {imageUri ? (
              <img
                src={imageUri}
                alt="Specimen under scan"
                className="w-full h-full object-contain filter contrast-105 brightness-95 opacity-85"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0c2419] to-[#06140e] flex items-center justify-center">
                <Cpu className="w-20 h-20 text-emerald-600/40 animate-pulse" />
              </div>
            )}

            {/* Neural Mesh Coordinate Grid Overlay */}
            <div
              className="absolute -inset-6 opacity-25 pointer-events-none animate-neural-grid"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(6,182,212,0.3) 1px, transparent 1px), linear-gradient(to bottom, rgba(6,182,212,0.3) 1px, transparent 1px)',
                backgroundSize: '24px 24px'
              }}
            />

            {/* Sweeping Laser Beam */}
            <div className="absolute inset-0 pointer-events-none z-20 animate-laser-sweep">
              <div className="relative inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_20px_#06b6d4,0_0_35px_#10b981]">
                <div className="absolute -top-12 inset-x-0 h-12 bg-gradient-to-t from-cyan-400/25 to-transparent pointer-events-none" />
                <div className="absolute -bottom-12 inset-x-0 h-12 bg-gradient-to-b from-emerald-400/25 to-transparent pointer-events-none" />
              </div>
            </div>

            {/* Corner Bounding Brackets */}
            <div className="absolute inset-4 border border-cyan-500/30 rounded-2xl pointer-events-none z-10">
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-400" />
              <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-400" />
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-400" />
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-400" />
            </div>

            {/* Center Diagnostic Reticle */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
              <div className="w-32 h-32 rounded-full border border-dashed border-emerald-400/40 animate-reticle-spin flex items-center justify-center">
                <div className="w-20 h-20 rounded-full border border-cyan-400/50 flex items-center justify-center">
                  <Crosshair className="w-8 h-8 text-cyan-300 animate-pulse" />
                </div>
              </div>
            </div>

            {/* Honest Pending Verification Badge */}
            <div className="absolute bottom-3 inset-x-3 bg-[#0a1811]/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-emerald-500/40 text-[11px] font-mono text-emerald-200 z-20 flex items-center justify-between shadow-md">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>{isUrdu ? 'اسٹیج 1 → اسٹیج 2 جانچ' : 'STAGE 1 → STAGE 2 CHECK'}</span>
              </span>
              <span className="text-cyan-300 font-bold tabular-nums">
                {elapsedSeconds}s
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#faf8f2] border border-[#cbdcd0] flex items-center justify-between text-xs font-mono text-[#3d5947]">
            <span className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-700" />
              <strong className="text-[#13281c]">
                {isUrdu ? 'تصویری معائنہ:' : 'Pipeline:'}
              </strong>{' '}
              {isUrdu ? 'پتہ تصدیق ← بیماری تشخیص' : 'Leaf Auth · Pathology'}
            </span>
            <span className="text-emerald-800 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              {isUrdu ? 'انتظار کریں' : 'Processing'}
            </span>
          </div>
        </div>

        {/* Right Column: Honest Pending Diagnostic Skeleton */}
        <div className="lg:col-span-7 flex flex-col gap-5 text-left">
          <div className="p-5 sm:p-6 rounded-3xl bg-white border border-emerald-300/80 shadow-md space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                  <span>
                    {isUrdu ? 'جیمنائی وژن اے آئی پائپ لائن' : 'Gemini Multimodal Vision Pipeline'}
                  </span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#13281c]">
                  {isUrdu
                    ? 'تصویر کی تصدیق اور بیماری کی جانچ ہو رہی ہے...'
                    : 'Verifying plant species & inspecting leaf pathology...'}
                </h3>
                <div className="text-xs text-[#3d5947]">
                  {isUrdu
                    ? 'نتائج صرف اصل اے آئی جواب موصول ہونے کے بعد دکھائے جائیں گے۔'
                    : 'Waiting for verified server response. Results appear automatically once Gemini Vision completes.'}
                </div>
              </div>

              <div className="text-center px-4 py-2 rounded-2xl bg-[#edf5ef] border border-emerald-300 shrink-0">
                <div className="text-[10px] font-mono text-[#3d5947] uppercase font-bold">
                  {isUrdu ? 'وقت' : 'Elapsed'}
                </div>
                <div className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
                  {elapsedSeconds}s
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#cbdcd0]/60 grid grid-cols-3 gap-2 text-center text-xs font-mono">
              <div className="p-2 rounded-xl border bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold">
                <div className="text-[10px] text-emerald-700">01. Foliage Auth</div>
                <div className="text-xs mt-0.5">{isUrdu ? 'جاری' : 'Running'}</div>
              </div>

              <div className="p-2 rounded-xl border bg-[#faf8f2] border-[#cbdcd0] text-[#3d5947]">
                <div className="text-[10px] text-emerald-700">02. Pathology Scan</div>
                <div className="text-xs mt-0.5">{isUrdu ? 'مرحلہ 2' : 'Stage 2'}</div>
              </div>

              <div className="p-2 rounded-xl border bg-[#faf8f2] border-[#cbdcd0] text-[#3d5947]">
                <div className="text-[10px] text-emerald-700">03. Treatment Plan</div>
                <div className="text-xs mt-0.5">{isUrdu ? 'نتیجہ پر' : 'On Result'}</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-2xl bg-white border border-emerald-200 shadow-xs space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 text-xs font-bold">
                  ✓
                </div>
                <div className="h-4 w-32 bg-emerald-100 rounded-md animate-pulse" />
              </div>
              <div className="h-3 w-full bg-[#edf5ef] rounded-md animate-pulse" />
              <div className="h-3 w-4/5 bg-[#edf5ef] rounded-md animate-pulse" />
            </div>

            <div className="p-4 rounded-2xl bg-white border border-[#cbdcd0] shadow-xs space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-lg bg-[#edf5ef] flex items-center justify-center text-[#3d5947] text-xs font-bold">
                  🌱
                </div>
                <div className="h-4 w-32 bg-[#e2ede5] rounded-md animate-pulse" />
              </div>
              <div className="h-3 w-full bg-[#edf5ef] rounded-md animate-pulse" />
              <div className="h-3 w-3/4 bg-[#edf5ef] rounded-md animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
