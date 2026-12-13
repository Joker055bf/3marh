import React, { useState } from 'react';
import { Building, ChevronLeft, Info, Lock, Mail, TriangleExclamationPoint, User } from 'lucide-react';
import { tr } from '../utils/tr';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../hooks/useTranslation';
import { setLandlordName } from '../services/dbService';
import { signIn, registerOwner, requestPasswordReset, authErrorMessage, MIN_PASSWORD_LENGTH } from '../services/authService';

interface LoginPageProps {
  initialMode?: 'login' | 'register';
  onShowIntro?: () => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ initialMode = 'login', onShowIntro }) => {
  const [view, setView] = useState<'login' | 'forgot_email'>('login');
  const [isRegisterMode, setIsRegisterMode] = useState(initialMode === 'register');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [landlordName, setLandlordNameState] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  // Forgot Password States
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const { t } = useTranslation();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError(t('auth.errorRequired'));
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      if (isRegisterMode) {
        if (password !== confirmPassword) {
          setError(t('setupModal.error.passwordMismatch'));
          return;
        }
        if (password.length < MIN_PASSWORD_LENGTH) {
          setError(`${tr('كلمة المرور يجب أن تكون')} ${MIN_PASSWORD_LENGTH} ${tr('خانات على الأقل')}`);
          return;
        }
        if (!landlordName.trim()) {
          setError(t('setupModal.error.nameRequired'));
          return;
        }
        const account = await registerOwner(username.trim(), password, email.trim());
        await login(account);
        setLandlordName(landlordName.trim());
      } else {
        const account = await signIn(username.trim(), password);
        await login(account);
      }
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  // Firebase emails a secure reset link; the code never passes through the browser.
  const handleStartRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      await requestPasswordReset(recoveryEmail);
      setResetSent(true);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const renderLoginForm = () => (
    <div className="animate-fade-in">
      <h2 className="font-display text-[1.75rem] font-semibold mb-2 text-center text-slate-900 dark:text-white">
        {isRegisterMode ? tr('إنشاء حساب مالك') : t('auth.loginTitle')}
      </h2>
      {isRegisterMode ? (
        <p className="text-slate-500 dark:text-slate-400 mb-8 font-medium text-center">
          {tr('قم بإعداد حسابك كمالك عقار وابدأ الآن')}
        </p>
      ) : (
        <p className="text-slate-500 dark:text-slate-400 mb-7 font-medium text-center">
          {tr('أهلاً بعودتك، سجّل دخولك لمتابعة عقاراتك')}
        </p>
      )}

      <form onSubmit={handleAuth} className="space-y-5">
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
            {t('auth.username')}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 rtl:right-0 rtl:left-auto pl-3 rtl:pr-3 flex items-center pointer-events-none">
              <User className="w-5 h-5 text-slate-400" aria-hidden="true" />
            </div>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full pl-10 rtl:pr-10 rtl:pl-4 p-3.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 focus:border-transparent transition-all"
              placeholder={t('auth.username')}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
            {t('auth.password')}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 rtl:right-0 rtl:left-auto pl-3 rtl:pr-3 flex items-center pointer-events-none">
              <Lock className="w-5 h-5 text-slate-400" aria-hidden="true" />
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 rtl:pr-10 rtl:pl-4 p-3.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 focus:border-transparent transition-all"
              placeholder={t('auth.password')}
            />
          </div>
          {!isRegisterMode && (
            <button
              type="button"
              onClick={() => { setView('forgot_email'); setError(''); }}
              className="mt-2 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline block w-full text-right rtl:text-right"
            >
              {tr('نسيت كلمة المرور؟')}
            </button>
          )}
        </div>

        {isRegisterMode && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                {t('setupModal.confirmPasswordLabel')}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 rtl:right-0 rtl:left-auto pl-3 rtl:pr-3 flex items-center pointer-events-none">
                  <Lock className="w-5 h-5 text-slate-400" aria-hidden="true" />
                </div>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('setupModal.confirmPasswordLabel')}
                  className="w-full pl-10 rtl:pr-10 rtl:pl-4 p-3.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 focus:border-transparent transition-all"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                {tr('البريد الإلكتروني')}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 rtl:right-0 rtl:left-auto pl-3 rtl:pr-3 flex items-center pointer-events-none">
                  <Mail className="w-5 h-5 text-slate-400" aria-hidden="true" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 rtl:pr-10 rtl:pl-4 p-3.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 focus:border-transparent transition-all"
                  placeholder="example@mail.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                {t('setupModal.landlordNameLabel')}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 rtl:right-0 rtl:left-auto pl-3 rtl:pr-3 flex items-center pointer-events-none">
                  <Building className="w-5 h-5 text-slate-400" aria-hidden="true" />
                </div>
                <input
                  type="text"
                  value={landlordName}
                  onChange={(e) => setLandlordNameState(e.target.value)}
                  placeholder={t('setupModal.landlordNameLabel')}
                  className="w-full pl-10 rtl:pr-10 rtl:pl-4 p-3.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 focus:border-transparent transition-all"
                />
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-900/30 border border-red-100 dark:border-red-800 text-red-600 dark:text-red-400 rounded-xl text-sm flex items-start gap-2 animate-shake">
            <TriangleExclamationPoint className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className={`w-full bg-slate-950 dark:bg-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 text-white font-bold py-4 px-4 rounded-2xl shadow-lg transition-all text-lg mt-2 flex justify-center items-center gap-2 ${isLoading ? 'opacity-70 cursor-wait' : ' hover:shadow-xl hover: hover:-translate-y-0.5 active:scale-[0.98]'}`}
        >
          {isLoading ? (
            <>
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {isRegisterMode ? tr('جاري إنشاء الحساب...') : tr('جاري تسجيل الدخول...')}
            </>
          ) : (
            isRegisterMode ? tr('إنشاء حساب جديد') : t('auth.loginButton')
          )}
        </button>
      </form>

      <div className="mt-7 pt-6 border-t border-slate-100 dark:border-slate-800 text-center">
        <p className="text-slate-500 dark:text-slate-400 text-sm">
          {isRegisterMode ? tr('لديك حساب مسجل مسبقاً؟') : tr('مستخدم جديد؟')}{' '}
          <button
            onClick={() => {
              setIsRegisterMode(!isRegisterMode);
              setError('');
            }}
            className="text-blue-600 dark:text-blue-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-extrabold transition-colors underline-offset-4 hover:underline focus:outline-none"
          >
            {isRegisterMode ? tr('سجل دخولك من هنا') : tr('قم بإنشاء حساب جديد الآن')}
          </button>
        </p>
      </div>
    </div>
  );

  const renderForgotEmail = () => (
    <div className="animate-fade-in">
      <button onClick={() => { setView('login'); setRecoveryEmail(''); setResetSent(false); setError(''); }} className="mb-6 flex items-center gap-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors font-bold">
        <ChevronLeft className="w-5 h-5 rtl:rotate-180" aria-hidden="true" />
        {tr('رجوع لتسجيل الدخول')}
      </button>
      <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white mb-2">{tr('نسيت كلمة المرور؟')}</h2>
      <p className="text-slate-500 dark:text-slate-400 mb-6 font-medium">{tr('أدخل البريد الإلكتروني المسجل في حسابك وسنرسل لك رابطاً لتعيين كلمة مرور جديدة')}</p>
      
      {resetSent ? (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rounded-xl text-sm font-medium leading-relaxed">
          {tr('إذا كان هذا البريد مسجلاً لدينا، ستصلك رسالة خلال دقائق تحتوي على رابط لتعيين كلمة مرور جديدة. تحقق أيضاً من مجلد الرسائل غير المرغوب فيها.')}
        </div>
      ) : (
      <form onSubmit={handleStartRecovery} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{tr('البريد الإلكتروني المسجل')}</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 rtl:right-0 rtl:left-auto pl-3 rtl:pr-3 flex items-center pointer-events-none">
              <Mail className="w-5 h-5 text-slate-400" aria-hidden="true" />
            </div>
            <input
              type="email"
              value={recoveryEmail}
              onChange={e => setRecoveryEmail(e.target.value)}
              required
              className="w-full pl-10 rtl:pr-10 rtl:pl-4 p-3.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-950/40 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500"
              placeholder="example@mail.com"
            />
          </div>
        </div>
        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-900/30 border border-red-100 dark:border-red-800 text-red-600 dark:text-red-400 rounded-xl text-sm flex items-start gap-2 animate-shake">
            <TriangleExclamationPoint className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        <button type="submit" disabled={isLoading} className={`w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white py-4 rounded-xl font-bold shadow-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-all ${isLoading ? 'opacity-50' : ''}`}>
          {isLoading ? tr('جاري الإرسال...') : tr('إرسال رابط استعادة كلمة المرور')}
        </button>
        <p className="text-xs text-slate-400 dark:text-slate-500 text-center leading-relaxed">
          {tr('إذا لم يكن لحسابك بريد إلكتروني، تواصل مع الدعم لإعادة تعيين كلمة المرور. حسابات العمال يعيد تعيينها المالك.')}
        </p>
      </form>
      )}
    </div>
  );

  return (
    <div className="min-h-dvh flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background blobs */}
      <div aria-hidden="true" className="pointer-events-none absolute top-[-12%] right-[-12%] w-[55%] h-[55%] bg-blue-500/15 blur-[120px] rounded-full animate-float" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-[-15%] left-[-10%] w-[50%] h-[50%] bg-sand-400/15 blur-[120px] rounded-full" />

      <div className="w-full max-w-md z-10 page-enter">
        <div className="glass-card p-7 md:p-10 rounded-[2.25rem]">
          
          {/* App Icon */}
          <div className="flex justify-center mb-7">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-500 rounded-3xl blur-xl opacity-30 scale-110" />
              <div className="relative brand-mark p-4 rounded-3xl animate-float">
                <Building className="w-11 h-11 text-white" aria-hidden="true" />
              </div>
            </div>
          </div>

          {view === 'login' && renderLoginForm()}
          {view === 'forgot_email' && renderForgotEmail()}
        </div>

        {/* Footer */}
        {onShowIntro && (
          <div className="text-center mt-5">
            <button
              type="button"
              onClick={onShowIntro}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-blue-700 dark:text-slate-400 dark:hover:text-blue-300"
            >
              <Info className="w-4 h-4" aria-hidden="true" />
              {tr('تعرّف على التطبيق')}
            </button>
          </div>
        )}
        <p className="text-center text-xs text-slate-400 dark:text-slate-600 mt-4 font-medium">
          {tr('تطوير وبرمجة:')} <span className="text-sand-600 dark:text-sand-400 font-bold">JokeR_β</span>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
