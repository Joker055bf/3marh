import React from 'react';
import { tr } from '../utils/tr';
import { Building, FileText, Bell, ChartNoAxesCombined, ReceiptText, Users, Smartphone, ShieldCheck, Check, ArrowLeft, type AppIcon } from '../components/icons';

// Shown to visitors before their first sign-in: what the app is and what it does.
// The two buttons hand over to the login screen, in sign-up or sign-in mode.

interface IntroPageProps {
  onStart: (mode: 'login' | 'register') => void;
}

type Feature = { title: string; text: string; icon: React.ReactNode; tint: string };

const Icon: React.FC<{ d: AppIcon; className?: string }> = ({ d: Glyph, className = 'w-6 h-6' }) => (
  <Glyph className={className} aria-hidden="true" />
);

const ICONS = {
  building: Building,
  contract: FileText,
  bell: Bell,
  chart: ChartNoAxesCombined,
  receipt: ReceiptText,
  team: Users,
  phone: Smartphone,
  shield: ShieldCheck,
  check: Check,
};

const FEATURES: Feature[] = [
  { title: 'العقارات والوحدات', text: 'أضف مبانيك وعدد وحداتها، واعرف المؤجَّر منها والشاغر بنظرة وحدة.', icon: <Icon d={ICONS.building} />, tint: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300' },
  { title: 'المستأجرين والعقود', text: 'بيانات كل مستأجر وعقده ومدته، مع التجديد والفسخ وسجل العقود السابقة.', icon: <Icon d={ICONS.contract} />, tint: 'bg-sand-100 text-sand-700 dark:bg-sand-900/40 dark:text-sand-300' },
  { title: 'الدفعات والتنبيهات', text: 'جدول دفعات تلقائي، وتنبيه بالمتأخر والمستحق اليوم والقادم والعقود القريبة من الانتهاء.', icon: <Icon d={ICONS.bell} />, tint: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300' },
  { title: 'التقارير والمصروفات', text: 'إجمالي المستحق والمحصّل والمصروفات وصافي الدخل لأي فترة تختارها.', icon: <Icon d={ICONS.chart} />, tint: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  { title: 'إيصالات وكشوف PDF', text: 'إيصال لكل دفعة وكشف حساب للمستأجر وتقارير جاهزة للمشاركة.', icon: <Icon d={ICONS.receipt} />, tint: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300' },
  { title: 'حسابات للعمال', text: 'أعطِ من يساعدك حساباً خاصاً بصلاحيات تحددها أنت ولمباني معيّنة.', icon: <Icon d={ICONS.team} />, tint: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300' },
];

const STEPS = [
  { title: 'أنشئ حسابك', text: 'حساب مالك باسم مستخدم وكلمة مرور.' },
  { title: 'أضف عقاراتك', text: 'المباني ثم المستأجرين وعقودهم.' },
  { title: 'تابع وارتاح', text: 'الدفعات والتنبيهات والتقارير تتحدث تلقائياً.' },
];

const IntroPage: React.FC<IntroPageProps> = ({ onStart }) => {
  return (
    <div className="min-h-dvh overflow-x-hidden">
      {/* Top bar */}
      <header className="sticky top-0 z-40 px-4 pt-3">
        <div className="glass mx-auto max-w-5xl rounded-2xl px-3 py-2.5 flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2.5">
            <span className="brand-mark h-9 w-9 rounded-xl">
              <Icon d={ICONS.building} className="w-5 h-5" />
            </span>
            <span className="font-display text-base font-semibold text-slate-900 dark:text-white">{tr('متابعة عقاراتي')}</span>
          </div>
          <button
            onClick={() => onStart('login')}
            className="rounded-xl px-4 py-2 text-sm font-bold text-blue-700 dark:text-blue-300 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/40 dark:hover:bg-blue-900/60"
          >
            {tr('تسجيل الدخول')}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4">
        {/* Hero */}
        <section className="grid md:grid-cols-2 gap-10 items-center pt-10 pb-14 md:pt-16 md:pb-20">
          <div className="stagger text-center md:text-start">
            <span className="inline-flex items-center gap-2 rounded-full bg-sand-100 dark:bg-sand-900/40 text-sand-800 dark:text-sand-200 px-3 py-1 text-xs font-bold">
              <span className="h-1.5 w-1.5 rounded-full bg-sand-500" />
              {tr('لملّاك العقارات ومن يدير إيجاراتهم')}
            </span>
            <h1 className="font-display mt-4 text-[2.1rem] leading-[1.25] md:text-5xl md:leading-[1.2] font-semibold text-slate-900 dark:text-white">
              {tr('عقاراتك ومستأجرينك')}
              <br />
              <span className="bg-gradient-to-l from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-300 bg-clip-text text-transparent">{tr('في مكان واحد')}</span>
            </h1>
            <p className="mt-4 text-base md:text-lg leading-relaxed text-slate-600 dark:text-slate-300 max-w-md mx-auto md:mx-0">
              {tr('سجّل العقود، وتابع الدفعات، واعرف مين متأخر ومين دفع، وطلّع التقارير والإيصالات بضغطة — من جوالك أو كمبيوترك.')}
            </p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
              <button onClick={() => onStart('register')} className="btn-primary text-base px-7">
                {tr('ابدأ الآن — أنشئ حسابك')}
                <Icon d={ArrowLeft} className="w-5 h-5 ltr:rotate-180" />
              </button>
              <button onClick={() => onStart('login')} className="btn-soft text-base px-7">
                {tr('عندي حساب')}
              </button>
            </div>
          </div>

          {/* Illustration: a small preview of the app built from real UI pieces */}
          <div className="relative mx-auto w-full max-w-sm animate-scale-in" aria-hidden="true">
            <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-blue-400/25 via-transparent to-sand-300/30 blur-2xl" />
            <div className="relative glass-card rounded-[2rem] overflow-hidden">
              <div className="brand-hero px-5 pt-5 pb-10 text-white">
                <p className="text-xs text-white/70 font-bold">{tr('عمارة النخيل')}</p>
                <p className="font-display text-2xl font-semibold mt-1">{tr('12 وحدة')}</p>
                <div className="mt-3 h-2 rounded-full bg-white/20 overflow-hidden">
                  <div className="h-full w-3/4 rounded-full bg-white/80" />
                </div>
                <p className="text-[11px] text-white/70 mt-1.5">{tr('9 مؤجرة · 3 شاغرة')}</p>
              </div>
              <div className="-mt-6 relative rounded-t-[1.5rem] bg-white dark:bg-slate-900 p-4 space-y-2.5">
                {[
                  { n: tr('محمد'), u: tr('وحدة 3'), s: tr('مدفوعة'), c: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
                  { n: tr('سارة'), u: tr('وحدة 7'), s: tr('مستحقة اليوم'), c: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' },
                  { n: tr('خالد'), u: tr('وحدة 11'), s: tr('متأخرة'), c: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
                ].map(r => (
                  <div key={r.n} className="flex items-center justify-between rounded-2xl border border-slate-200/70 dark:border-slate-700/60 p-3">
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{r.n}</p>
                      <p className="text-[11px] text-slate-400">{r.u}</p>
                    </div>
                    <span className={`text-[11px] font-bold rounded-full px-2.5 py-1 ${r.c}`}>{r.s}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -left-3 -bottom-5 glass rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 animate-float">
              <span className="h-8 w-8 rounded-xl bg-sand-100 dark:bg-sand-900/50 text-sand-700 dark:text-sand-300 flex items-center justify-center">
                <Icon d={ICONS.bell} className="w-4 h-4" />
              </span>
              <div>
                <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100">{tr('تنبيه الصباح')}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">{tr('دفعة مستحقة اليوم')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="pb-16">
          <div className="text-center mb-8">
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-slate-900 dark:text-white">{tr('وش يسوي لك التطبيق؟')}</h2>
            <p className="mt-2 text-slate-500 dark:text-slate-400">{tr('كل اللي تحتاجه لإدارة الإيجارات بدون دفاتر ولا جداول.')}</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
            {FEATURES.map(f => (
              <div key={f.title} className="surface card-hover p-4 sm:p-5 flex sm:block gap-4">
                <span className={`flex-none inline-flex h-11 w-11 items-center justify-center rounded-xl ${f.tint}`}>{f.icon}</span>
                <div>
                  <h3 className="font-display sm:mt-4 text-base sm:text-lg font-semibold text-slate-900 dark:text-white">{tr(f.title)}</h3>
                  <p className="mt-1 sm:mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{tr(f.text)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="pb-16">
          <div className="surface p-6 md:p-10">
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white text-center">{tr('تبدأ في ثلاث خطوات')}</h2>
            <ol className="mt-8 grid md:grid-cols-3 gap-6 stagger">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex md:flex-col items-start md:items-center gap-4 md:text-center">
                  <span className="flex-none brand-mark h-12 w-12 rounded-2xl font-display text-xl font-semibold">{i + 1}</span>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">{tr(s.title)}</h3>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tr(s.text)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Extras */}
        <section className="pb-16 grid md:grid-cols-2 gap-4">
          <div className="surface p-6 flex gap-4">
            <span className="flex-none inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
              <Icon d={ICONS.phone} />
            </span>
            <div>
              <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">{tr('على جوالك مثل التطبيق')}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{tr('ثبّته على الشاشة الرئيسية، وفعّل الإشعارات عشان يوصلك كل صباح ملخص الدفعات والعقود.')}</p>
            </div>
          </div>
          <div className="surface p-6 flex gap-4">
            <span className="flex-none inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
              <Icon d={ICONS.shield} />
            </span>
            <div>
              <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">{tr('بياناتك محفوظة في حسابك')}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{tr('تدخل من أي جهاز بحسابك وتلقى بياناتك نفسها، والعامل ما يشوف إلا اللي سمحت له فيه.')}</p>
            </div>
          </div>
        </section>

        {/* Final call to action */}
        <section className="pb-14">
          <div className="brand-hero relative overflow-hidden rounded-[2rem] px-6 py-10 md:py-14 text-center text-white shadow-lift">
            <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-10 h-56 w-56 rounded-full border border-white/10" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full border border-white/10" />
            <h2 className="relative font-display text-2xl md:text-3xl font-semibold">{tr('جاهز ترتّب عقاراتك؟')}</h2>
            <p className="relative mt-2 text-white/75">{tr('أنشئ حسابك الآن وابدأ بإضافة أول مبنى.')}</p>
            <div className="relative mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <button onClick={() => onStart('register')} className="btn bg-white text-blue-800 hover:bg-blue-50 shadow-lg px-7">
                {tr('إنشاء حساب')}
              </button>
              <button onClick={() => onStart('login')} className="btn bg-white/10 hover:bg-white/20 text-white ring-1 ring-white/30 px-7">
                {tr('تسجيل الدخول')}
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="pb-8 text-center text-xs text-slate-400 dark:text-slate-500">
        {tr('تطوير وبرمجة:')} <span className="font-bold text-sand-600 dark:text-sand-400">JokeR_β</span>
      </footer>
    </div>
  );
};

export default IntroPage;
