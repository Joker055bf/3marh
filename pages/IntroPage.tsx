import React from 'react';
import { tr } from '../utils/tr';

// Shown to visitors before their first sign-in: what the app is and what it does.
// The two buttons hand over to the login screen, in sign-up or sign-in mode.

interface IntroPageProps {
  onStart: (mode: 'login' | 'register') => void;
}

type Feature = { title: string; text: string; icon: React.ReactNode; tint: string };

const Icon: React.FC<{ d: string; className?: string }> = ({ d, className = 'w-6 h-6' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className={className} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const ICONS = {
  building: 'M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21',
  contract: 'M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z',
  bell: 'M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0',
  chart: 'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z',
  receipt: 'M9 14.25l6-6m4.5-3.493V21.75l-3.75-1.5-3.75 1.5-3.75-1.5-3.75 1.5V4.757c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0c1.1.128 1.907 1.077 1.907 2.185zM9.75 9h.008v.008H9.75V9zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 4.5h.008v.008h-.008V13.5zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z',
  team: 'M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z',
  phone: 'M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3',
  shield: 'M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z',
  check: 'M4.5 12.75l6 6 9-13.5',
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
                <Icon d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" className="w-5 h-5 ltr:rotate-180" />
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
