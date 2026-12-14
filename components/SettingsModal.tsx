import React, { useState, useEffect } from 'react';
import { notify } from './Toaster';
import { Bell, ChevronLeft, ChevronRight, CircleCheck, Database, Download, Eye, EyeOff, Lock, LogOut, Mail, Moon, Smartphone, ShieldCheck, Sun, Trash, Upload, User, Users } from './icons';
import { tr } from '../utils/tr';
import { useNavigate } from 'react-router-dom';
import Modal from './Modal';
import { useSettings } from '../contexts/SettingsContext';
import { useTranslation } from '../hooks/useTranslation';
import { setDeletePassword, verifyPassword, verifySecretWord, getLandlordName, setLandlordName, exportAllData, importAllData } from '../services/dbService';
import { hasFirebaseSession, changeOwnPassword, changeOwnEmail, requestPasswordReset, authErrorMessage, MIN_PASSWORD_LENGTH } from '../services/authService';
import { formatDateForInput } from '../utils/dateUtils';
import { Share } from '@capacitor/share';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';

import { useAuth } from '../contexts/AuthContext';
import { checkIsAdmin } from '../services/adminService';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { getPushStatus, enablePush, disablePush, showTestNotification, pushStatusMessage, PushStatus, getPushPrefs, savePushPrefs, PushPrefs } from '../services/pushService';


export type View = 'main' | 'changePassword_auth' | 'changePassword_new' | 'forgotPassword_email' | 'forgotPassword_otp' | 'changeLandlord_auth' | 'changeLandlord_new' | 'showContract_auth' | 'data_management' | 'workerManagement_auth' | 'workerManagement_new' | 'changeEmail_auth' | 'changeEmail_new';

const SunIcon = () => (
  <Sun className="w-5 h-5" aria-hidden="true" />
);

const MoonIcon = () => (
  <Moon className="w-5 h-5" aria-hidden="true" />
);

const DataIcon = () => (
  <Database className="w-5 h-5" aria-hidden="true" />
);

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialView?: View;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, initialView }) => {
  const {
    theme, language, showContractInfo, showDeleteTerminatedTenant,
    setTheme, setLanguage, setShowContractInfo, setShowDeleteTerminatedTenant
  } = useSettings();
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    if (isOpen) checkIsAdmin(user?.uid).then(setIsAdmin);
  }, [isOpen, user?.uid]);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isInstallable, handleInstallClick } = useInstallPrompt();


  const [view, setView] = useState<View>('main');
  const [isLoading, setIsLoading] = useState(false);

  const [isDataPasswordOpen, setIsDataPasswordOpen] = useState(false);
  const [isDeleteTenantPasswordOpen, setIsDeleteTenantPasswordOpen] = useState(false);
  const [dataPassword, setDataPassword] = useState('');
  const [deleteTenantPasswordError, setDeleteTenantPasswordError] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState<string[]>(new Array(6).fill(''));
  const [generatedCode, setGeneratedCode] = useState('');
  const [newLandlordName, setNewLandlordName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [, setErrorState] = useState('');
  // Errors show as a toast at the top, like the rest of the site.
  const setError = (message: string) => {
    setErrorState(message);
    if (message) notify(message);
  };
  const [success, setSuccess] = useState('');

  const isNative = Capacitor.isNativePlatform();
  const isWorker = !isNative && user?.role === 'worker';

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [versionClickCount, setVersionClickCount] = useState(0);

  // Late-payment notifications on this device.
  const [pushStatus, setPushStatus] = useState<PushStatus>('off');
  const [pushBusy, setPushBusy] = useState(false);
  const [pushNote, setPushNote] = useState('');
  useEffect(() => {
    if (isOpen) getPushStatus().then(setPushStatus).catch(() => setPushStatus('unsupported'));
  }, [isOpen]);
  const canGetOverdueAlerts = user?.role === 'owner' || !!user?.permissions?.canViewAlerts;
  const [pushPrefs, setPushPrefs] = useState<PushPrefs>(getPushPrefs);
  const togglePref = (key: keyof PushPrefs) => {
    const next = { ...pushPrefs, [key]: !pushPrefs[key] };
    setPushPrefs(next);
    savePushPrefs(user, next).catch(err => console.error('Saving notification choices failed:', err));
  };

  const handlePushToggle = async () => {
    if (!user || pushBusy) return;
    setPushBusy(true);
    setPushNote('');
    try {
      if (pushStatus === 'enabled') {
        await disablePush(user);
        setPushStatus('off');
      } else {
        const status = await enablePush(user);
        setPushStatus(status);
        setPushNote(status === 'enabled' ? tr('تم التفعيل ✅ اختر أدناه أنواع الإشعارات التي تريدها.') : pushStatusMessage(status));
        if (status === 'enabled') void showTestNotification();
      }
    } catch (err) {
      console.error('Push toggle failed:', err);
      setPushNote(tr('تعذر تفعيل الإشعارات، حاول مرة أخرى.'));
    } finally {
      setPushBusy(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setView(initialView || 'main');
    } else {
      // If modal is closed, reset everything.
      setView('main');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNewLandlordName('');
      setRecoveryEmail('');
      setRecoveryCode(new Array(6).fill(''));
      setGeneratedCode('');
      setError('');
      setSuccess('');
      setVersionClickCount(0);
    }
  }, [isOpen, initialView]);

  const handleClose = () => {
    onClose();
  };

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await verifyPassword(currentPassword)) {
      setView('changePassword_new');
      setError('');
    } else {
      setError(t('settings.passwordFlow.errorIncorrect'));
    }
  };

  const handleStartRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);
    try {
      // Firebase emails a secure reset link; nothing secret passes through the app.
      await requestPasswordReset(recoveryEmail);
      setSuccess(tr('إذا كان هذا البريد مسجلاً، ستصلك رسالة فيها رابط لتعيين كلمة مرور جديدة.'));
    } catch (err) {
      setError(authErrorMessage(err));
    }
    setIsLoading(false);
  };

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    const enteredCode = recoveryCode.join('');
    if (enteredCode === generatedCode) {
      setView('changePassword_new');
      setError('');
    } else {
      setError(tr('رمز التحقق غير صحيح، حاول مرة أخرى.'));
    }
  };

  const handleCodeChange = (element: HTMLInputElement, index: number) => {
    if (isNaN(Number(element.value))) return;
    const newCode = [...recoveryCode];
    newCode[index] = element.value;
    setRecoveryCode(newCode);

    if (element.value !== '' && element.nextElementSibling) {
      (element.nextElementSibling as HTMLInputElement).focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace' && !recoveryCode[index] && e.currentTarget.previousElementSibling) {
      (e.currentTarget.previousElementSibling as HTMLInputElement).focus();
    }
  };

  const handleNewPasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError(t('settings.passwordFlow.errorMismatch'));
      return;
    }
    if (hasFirebaseSession()) {
      // Signed-in account: the password lives in Firebase Authentication.
      if (newPassword.length < MIN_PASSWORD_LENGTH) {
        setError(`${tr('كلمة المرور يجب أن تكون')} ${MIN_PASSWORD_LENGTH} ${tr('خانات على الأقل')}`);
        return;
      }
      try {
        await changeOwnPassword(newPassword);
      } catch (err) {
        setError(authErrorMessage(err));
        return;
      }
    } else {
      // Native app without an account: device-only password.
      await setDeletePassword(newPassword);
    }
    
    // Also sync the owner's AuthContext if they are currently logged in with this session? Not strictly necessary.
    // The "Delete Password" essentially IS the Owner Password now.
    
    setSuccess(t('settings.passwordFlow.success'));
    
    setTimeout(() => {
      handleClose();
      // Optional: force a reload if you want to ensure session consistency, 
      // but setDeletePassword already updates local state and global users.
    }, 1500);
  };



  const handleLandlordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await verifyPassword(currentPassword)) {
      setNewLandlordName(getLandlordName());
      setView('changeLandlord_new');
      setError('');
    } else {
      setError(t('settings.passwordFlow.errorIncorrect'));
    }
  };

  const handleContractAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await verifyPassword(currentPassword)) {
      setShowContractInfo(true);
      setView('main');
      setCurrentPassword('');
      setError('');
    } else {
      setError(t('settings.passwordFlow.errorIncorrect'));
    }
  };

  const handleNewLandlordNameSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLandlordName.trim()) return;
    setLandlordName(newLandlordName.trim());
    setSuccess(t('settings.landlordFlow.success'));
    setTimeout(() => {
      handleClose();
    }, 1500);
  };

  const handleWorkerAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await verifyPassword(currentPassword)) {
      handleClose();
      navigate('/worker-management');
      setError('');
    } else {
      setError(t('settings.passwordFlow.errorIncorrect'));
    }
  };



  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await verifyPassword(currentPassword)) {
      setNewEmail(user?.email || '');
      setView('changeEmail_new');
      setError('');
    } else {
      setError(t('settings.passwordFlow.errorIncorrect'));
    }
  };

  const handleNewEmailSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailToSave = newEmail.trim();
    if (!emailToSave) return;
    
    try {
      if (!hasFirebaseSession()) {
        setError(tr('خطأ: لم يتم العثور على هوية المستخدم'));
        return;
      }
      const { verificationSent } = await changeOwnEmail(emailToSave);

      // Update the cached session so the new email shows immediately.
      const session = localStorage.getItem('rentals_active_session');
      if (session) {
        const parsed = JSON.parse(session);
        parsed.email = emailToSave;
        localStorage.setItem('rentals_active_session', JSON.stringify(parsed));
      }

      const message = verificationSent
        ? tr('تم حفظ البريد ✅ أرسلنا رسالة تأكيد إلى البريد الجديد؛ بعد الضغط على الرابط يمكنك استخدامه لاستعادة كلمة المرور.')
        : tr('تم حفظ البريد الإلكتروني بنجاح ✅');
      setSuccess(message);
      notify(message, 'success');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      console.error('Email save failed:', err);
      setError(authErrorMessage(err));
    }
  };

  const handleExportData = async () => {
    const dataStr = exportAllData();
    const fileName = `property_tracking_backup_${formatDateForInput(new Date())}.json`;

    if (Capacitor.isNativePlatform()) {
      try {
        // Write file to cache
        const result = await Filesystem.writeFile({
          path: fileName,
          data: dataStr,
          directory: Directory.Cache,
          encoding: Encoding.UTF8,
        });

        // Share the file
        await Share.share({
          title: t('settings.data.export'),
          files: [result.uri],
        });

        setSuccess(t('settings.data.exportSuccess'));
      } catch (e) {
        console.error('Export failed:', e);
        setError('Export failed: ' + (e as any).message);
      }
    } else {
      // Web fallback
      try {
        const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        }, 100);
        setSuccess(t('settings.data.exportSuccess'));
      } catch (e: any) {
        setError('Export failed: ' + e.message);
      }
    }
  };

  const handleImportClick = () => {
    if (window.confirm(t('settings.data.importConfirm'))) {
      fileInputRef.current?.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (importAllData(content)) {
        setSuccess(t('settings.data.importSuccess'));
        setTimeout(() => {
          window.location.reload(); // Reload to reflect changes
        }, 1500);
      } else {
        setError(t('settings.data.importError'));
      }
    };
    reader.readAsText(file);
    // Reset input so same file can be selected again if needed
    e.target.value = '';
  };


  const renderBackButton = (targetView: View) => (
    <button onClick={() => { setView(targetView); setError(''); setCurrentPassword(''); }} className="absolute top-6 left-6 rtl:right-6 rtl:left-auto text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200">
      <ChevronLeft className="w-6 h-6 transform rtl:scale-x-[-1]" aria-hidden="true" />
    </button>
  );

  return (
    <>
      <Modal
        isOpen={isDeleteTenantPasswordOpen}
        onClose={() => {
          setIsDeleteTenantPasswordOpen(false);
          setDataPassword('');
          setDeleteTenantPasswordError('');
        }}
        title={t('buildingPage.secretCode')}
      >
        <div className="space-y-4">
          <p className="text-slate-700 dark:text-slate-300 text-sm mb-4">
            {tr('الرجاء إدخال الرقم السري لتفعيل زر الحذف للمستأجر المفسوخ.')}
          </p>
          <input
            type="password"
            value={dataPassword}
            onChange={(e) => {
              setDataPassword(e.target.value);
              setDeleteTenantPasswordError('');
            }}
            placeholder={t('buildingPage.secretCode')}
            className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-red-500"
            onKeyDown={async (e) => {
              if (e.key === 'Enter') {
                if (await verifyPassword(dataPassword)) {
                  setShowDeleteTerminatedTenant(true);
                  setIsDeleteTenantPasswordOpen(false);
                  setDataPassword('');
                  setDeleteTenantPasswordError('');
                } else {
                  setDeleteTenantPasswordError(t('deleteBuildingModal.incorrectPasswordError'));
                }
              }
            }}
          />
          {deleteTenantPasswordError && (
            <div className="text-xs text-red-600 dark:text-red-400 bg-red-100/50 dark:bg-red-900/20 p-2 rounded-lg text-center font-bold">
              {deleteTenantPasswordError}
            </div>
          )}
          <div className="flex justify-end gap-3 mt-4">
            <button onClick={() => { setIsDeleteTenantPasswordOpen(false); setDataPassword(''); setDeleteTenantPasswordError(''); }} className="bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 px-5 py-2.5 rounded-xl font-bold">{t('addBuildingModal.cancel')}</button>
            <button onClick={async () => {
              if (await verifyPassword(dataPassword)) {
                setShowDeleteTerminatedTenant(true);
                setIsDeleteTenantPasswordOpen(false);
                setDataPassword('');
                setDeleteTenantPasswordError('');
              } else {
                setDeleteTenantPasswordError(t('deleteBuildingModal.incorrectPasswordError'));
              }
            }} className="bg-red-600 text-white px-5 py-2.5 rounded-xl font-bold">{t('addBuildingModal.save')}</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={isOpen} onClose={handleClose} title={t('settings.title')}>
      {success && <div className="bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300 p-3 rounded-lg mb-4 text-center">{success}</div>}

      {/* Main View */}
      {view === 'main' && (
        <div className="space-y-5">
          {/* Theme & Language in one row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mb-2">{t('settings.theme.label')}</p>
              <div className="flex gap-2">
                <button onClick={() => setTheme('light')} className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 text-sm font-bold transition-colors ${theme === 'light' ? 'bg-slate-950 dark:bg-white dark:text-slate-950 text-white shadow-soft' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'}`}>
                  <SunIcon />{t('settings.theme.light')}
                </button>
                <button onClick={() => setTheme('dark')} className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 text-sm font-bold transition-colors ${theme === 'dark' ? 'bg-slate-950 dark:bg-white dark:text-slate-950 text-white shadow-soft' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'}`}>
                  <MoonIcon />{t('settings.theme.dark')}
                </button>
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mb-2">{t('settings.language.label')}</p>
              <div className="flex gap-2">
                <button onClick={() => setLanguage('ar')} className={`flex-1 py-2 rounded-xl text-sm font-bold transition-colors ${language === 'ar' ? 'bg-slate-950 dark:bg-white dark:text-slate-950 text-white shadow-soft' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'}`}>{t('settings.language.ar')}</button>
                <button onClick={() => setLanguage('en')} className={`flex-1 py-2 rounded-xl text-sm font-bold transition-colors ${language === 'en' ? 'bg-slate-950 dark:bg-white dark:text-slate-950 text-white shadow-soft' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'}`}>{t('settings.language.en')}</button>
              </div>
            </div>
          </div>

          {isInstallable && (
            <button onClick={handleInstallClick} className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold py-3.5 rounded-2xl text-base flex items-center justify-center gap-2 active:scale-95 transition-all shadow-soft">
              <Smartphone className="w-5 h-5" aria-hidden="true" />
              {t('settings.installApp')}
            </button>
          )}

          {!isNative && user && canGetOverdueAlerts && (
            <div className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-100 dark:border-amber-900/30 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-amber-500 flex-shrink-0" aria-hidden="true" />
                  <div>
                    <span className="block text-sm font-bold text-amber-800 dark:text-amber-300">{tr('إشعارات الدفعات والعقود')}</span>
                    <span className="block text-[11px] text-amber-700/80 dark:text-amber-400/80">{tr('كل صباح الساعة 9 على هذا الجهاز')}</span>
                  </div>
                </div>
                <label className={`relative flex-shrink-0 select-none ${pushBusy ? 'cursor-wait opacity-60' : 'cursor-pointer'}`}>
                  <input type="checkbox" className="sr-only" checked={pushStatus === 'enabled'} disabled={pushBusy} onChange={handlePushToggle} />
                  <div className={`block w-12 h-7 rounded-full transition-colors ${pushStatus === 'enabled' ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-600'}`}></div>
                  <div className={`dot absolute left-1 top-1 bg-white w-5 h-5 rounded-full transition-transform ${pushStatus === 'enabled' ? 'transform translate-x-5' : ''}`}></div>
                </label>
              </div>
              {pushStatus === 'enabled' && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {([
                    ['overdue', tr('الدفعات المتأخرة')],
                    ['today', tr('المستحقة اليوم')],
                    ['upcoming', tr('القادمة خلال 3 أيام')],
                    ['contracts', tr('العقود قريبة الانتهاء')],
                  ] as [keyof PushPrefs, string][]).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200 bg-white/60 dark:bg-slate-800/50 rounded-lg px-2 py-1.5 cursor-pointer">
                      <input type="checkbox" checked={pushPrefs[key]} onChange={() => togglePref(key)} className="accent-amber-500 w-4 h-4" />
                      {label}
                    </label>
                  ))}
                </div>
              )}
              {pushStatus === 'enabled' && (
                <button
                  type="button"
                  onClick={async () => { if (!(await showTestNotification())) notify(tr('تعذر عرض الإشعار، تأكد أن الإشعارات مسموحة للموقع في إعدادات الجهاز.')); }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 px-3 py-2 text-xs font-bold text-white transition-colors"
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />{tr('جرّب إشعار الآن')}
                </button>
              )}
              {(pushNote || (pushStatus !== 'enabled' && pushStatus !== 'off')) && (
                <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">{pushNote || pushStatusMessage(pushStatus)}</p>
              )}
            </div>
          )}

          {user?.role === 'owner' && (
            <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/30">
              <div className="flex items-center gap-2">
                <Trash className="w-5 h-5 text-red-500 flex-shrink-0" aria-hidden="true" />
                <span className="text-sm font-bold text-red-700 dark:text-red-400">{tr('إظهار زر حذف المستأجر المفسوخ')}</span>
              </div>
              <label className="relative cursor-pointer flex-shrink-0 select-none">
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={showDeleteTerminatedTenant}
                  onChange={() => {
                    if (showDeleteTerminatedTenant) {
                      setShowDeleteTerminatedTenant(false);
                    } else {
                      setIsDeleteTenantPasswordOpen(true);
                    }
                  }}
                />
                <div className={`block w-12 h-7 rounded-full transition-colors ${showDeleteTerminatedTenant ? 'bg-red-500' : 'bg-slate-300 dark:bg-slate-600'}`}></div>
                <div className={`dot absolute left-1 top-1 bg-white w-5 h-5 rounded-full transition-transform ${showDeleteTerminatedTenant ? 'transform translate-x-5' : ''}`}></div>
              </label>
            </div>
          )}

          <div className="border-t border-slate-200 dark:border-slate-700" />

          {(isNative || user?.role === 'owner') && (
            <div className="space-y-2">
              {versionClickCount >= 5 && (
                <div onClick={() => setView('data_management')} className="px-4 py-3.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-2xl cursor-pointer flex justify-between items-center group transition-colors">
                  <div className="flex items-center gap-3 text-base font-medium text-slate-700 dark:text-slate-200"><DataIcon /><span>{t('settings.data.label')}</span></div>
                  <ChevronRight className="w-5 h-5 text-slate-400 rtl:rotate-180" aria-hidden="true" />
                </div>
              )}
              <div onClick={() => setView('changePassword_auth')} className="px-4 py-3.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-2xl cursor-pointer flex justify-between items-center transition-colors">
                <span className="text-base font-medium text-slate-700 dark:text-slate-200">{t('settings.passwordFlow.changeTitle')}</span>
                <ChevronRight className="w-5 h-5 text-slate-400 rtl:rotate-180" aria-hidden="true" />
              </div>
              <div onClick={() => setView('changeEmail_auth')} className="px-4 py-3.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-2xl cursor-pointer flex justify-between items-center transition-colors">
                <div className="flex items-center gap-3">
                  <div className="bg-indigo-50 dark:bg-indigo-900/30 p-2 rounded-xl text-indigo-600 dark:text-indigo-400">
                    <Mail className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-base font-bold text-slate-700 dark:text-slate-200">{tr('البريد الإلكتروني')}</p>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full mt-1 inline-block ${user?.email ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'}`}>
                      {user?.email ? tr('مفعّل ✅') : tr('غير محدد')}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 rtl:rotate-180" aria-hidden="true" />
              </div>
              <div onClick={() => setView('changeLandlord_auth')} className="px-4 py-3.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-2xl cursor-pointer flex justify-between items-center transition-colors">
                <span className="text-base font-medium text-slate-700 dark:text-slate-200">{t('settings.landlordFlow.changeTitle')}</span>
                <ChevronRight className="w-5 h-5 text-slate-400 rtl:rotate-180" aria-hidden="true" />
              </div>
              <div onClick={() => { handleClose(); navigate('/worker-management'); }} className="px-4 py-3.5 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 rounded-2xl cursor-pointer flex justify-between items-center border border-indigo-100 dark:border-indigo-800 transition-all group">
                <div className="flex items-center gap-3">
                  <div className="bg-indigo-100 dark:bg-indigo-800 p-2 rounded-xl text-indigo-600 dark:text-indigo-400">
                    <User className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-base font-bold text-indigo-700 dark:text-indigo-300">{tr('إدارة حسابات العمال')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-indigo-400 rtl:rotate-180" aria-hidden="true" />
              </div>
            </div>
          )}

          {isAdmin && (
            <div onClick={() => { handleClose(); navigate('/admin'); }} className="px-4 py-3.5 bg-violet-50 dark:bg-violet-900/20 hover:bg-violet-100 dark:hover:bg-violet-900/30 rounded-2xl cursor-pointer flex justify-between items-center border border-violet-100 dark:border-violet-800 transition-all">
              <div className="flex items-center gap-3">
                <div className="bg-violet-100 dark:bg-violet-800 p-2 rounded-xl text-violet-700 dark:text-violet-300">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="text-base font-bold text-violet-700 dark:text-violet-300">{tr('لوحة التحكم')}</span>
              </div>
              <ChevronRight className="w-5 h-5 text-violet-400 rtl:rotate-180" aria-hidden="true" />
            </div>
          )}

          <div className="border-t border-slate-200 dark:border-slate-700" />

          {(isNative || user?.role === 'owner') && (
            <div onClick={() => { if (showContractInfo) { setShowContractInfo(false); } else { setView('showContract_auth'); } }} className="px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl cursor-pointer flex justify-between items-center">
              <span className={`text-sm ${showContractInfo ? 'text-blue-600 font-bold' : ''}`}>{showContractInfo ? t('settings.contractInfo.hide') : t('settings.contractInfo.show')}</span>
              {showContractInfo ? <Eye className="w-4 h-4 text-slate-400" aria-hidden="true" /> : <EyeOff className="w-4 h-4 text-slate-400" aria-hidden="true" />}
            </div>
          )}

          <div onClick={() => setVersionClickCount(prev => prev + 1)} className="text-center text-xs text-slate-400 dark:text-slate-600 font-mono cursor-pointer select-none pt-1">
            Version 1.1.52
          </div>
        </div>
      )}

      {/* Data Management View */}
      {view === 'data_management' && (
        <div className="relative">
          {renderBackButton('main')}
          <h3 className="text-lg font-medium text-center mb-6">{t('settings.data.title')}</h3>

          <div className="space-y-4">
            <button onClick={handleExportData} className="w-full bg-slate-950 dark:bg-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 text-white py-4 rounded-xl shadow-soft transition-colors flex items-center justify-center gap-2">
              <Download className="w-6 h-6" aria-hidden="true" />
              <span className="text-lg font-medium">{t('settings.data.export')}</span>
            </button>

            <button onClick={handleImportClick} className="w-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 py-4 rounded-xl border-dashed border-2 border-slate-300 dark:border-slate-500 transition-colors flex items-center justify-center gap-2">
              <Upload className="w-6 h-6" aria-hidden="true" />
              <span className="text-lg font-medium">{t('settings.data.import')}</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json"
              className="hidden"
            />
          </div>
        </div>
      )}

      {/* Worker Management - Step 1: Auth */}
      {view === 'workerManagement_auth' && (
        <div className="relative text-center p-4">
          {renderBackButton('main')}
          <div className="flex justify-center mb-4">
            <div className="bg-indigo-100 dark:bg-indigo-900/30 p-4 rounded-3xl">
              <Users className="w-10 h-10 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            </div>
          </div>
          <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 mb-2">{tr('إدارة العمال')}</h3>
          <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">{tr('أدخل كلمة مرور المالك للمتابعة')}</p>
          <form onSubmit={handleWorkerAuth} className="space-y-4">
            <input 
              type="password" 
              placeholder={tr('كلمة المرور')} 
              value={currentPassword} 
              onChange={e => setCurrentPassword(e.target.value)} 
              required 
              className="w-full p-4 border-2 border-slate-100 dark:border-slate-700 rounded-2xl bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center font-bold text-lg" 
            />
            <button type="submit" className="w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white py-4 rounded-2xl font-bold shadow-lg hover: transition-all active:scale-95 flex items-center justify-center gap-2">
              <span>{tr('دخول')}</span>
              <LogOut className="w-5 h-5" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}

      {/* Change Email - Step 1: Auth */}
      {view === 'changeEmail_auth' && (
        <div className="relative text-center p-4">
          {renderBackButton('main')}
          <div className="flex justify-center mb-4">
            <div className="bg-red-100 dark:bg-red-900/30 p-4 rounded-3xl">
              <Lock className="w-10 h-10 text-red-600 dark:text-red-400" aria-hidden="true" />
            </div>
          </div>
          <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 mb-2">{tr('تغيير البريد الإلكتروني')}</h3>
          <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">{tr('يجب إدخال كلمة المرور لتغيير البريد')}</p>
          <form onSubmit={handleEmailAuth} className="space-y-4">
            <input 
              type="password" 
              placeholder={tr('كلمة المرور الحالية')} 
              value={currentPassword} 
              onChange={e => setCurrentPassword(e.target.value)} 
              required 
              className="w-full p-4 border-2 border-slate-100 dark:border-slate-700 rounded-2xl bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500 text-center font-bold text-lg" 
            />
            <button type="submit" className="w-full bg-red-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-red-500/30 hover:bg-red-700 transition-all flex items-center justify-center gap-2">
              {tr('التالي')}
            </button>
          </form>
        </div>
      )}

      {/* Change Email - Step 2: New Email */}
      {view === 'changeEmail_new' && (
        <div className="relative text-center p-4">
          {renderBackButton('changeEmail_auth')}
          <div className="flex justify-center mb-4">
            <div className="bg-indigo-100 dark:bg-indigo-900/30 p-4 rounded-3xl">
              <Mail className="w-10 h-10 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            </div>
          </div>
          <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 mb-2">{tr('البريد الجديد')}</h3>
          <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">{tr('أدخل عنوان البريد الإلكتروني الجديد')}</p>
          <form onSubmit={handleNewEmailSave} className="space-y-4">
            <input 
              type="email" 
              placeholder="example@mail.com" 
              value={newEmail} 
              onChange={e => setNewEmail(e.target.value)} 
              required 
              className="w-full p-4 border-2 border-slate-100 dark:border-slate-700 rounded-2xl bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center font-bold text-lg" 
            />
            <button type="submit" className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2">
              {tr('حفظ البريد الجديد')}
            </button>
          </form>
        </div>
      )}

      {/* Change Password - Step 1: Auth */}
      {view === 'changePassword_auth' && (
        <div className="relative text-center p-4">
          {renderBackButton('main')}
          <div className="flex justify-center mb-4">
            <div className="bg-blue-100 dark:bg-blue-900/30 p-4 rounded-3xl">
              <Lock className="w-10 h-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            </div>
          </div>
          <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 mb-2">{t('settings.passwordFlow.authTitle')}</h3>
          <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">{t('settings.passwordFlow.authMessage')}</p>
          <form onSubmit={handlePasswordAuth} className="space-y-4">
            <input 
              type="password" 
              placeholder={t('settings.passwordFlow.currentPassword')} 
              value={currentPassword} 
              onChange={e => setCurrentPassword(e.target.value)} 
              required 
              className="w-full p-4 border-2 border-slate-100 dark:border-slate-700 rounded-2xl bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 text-center font-bold text-lg" 
            />
            <button type="button" onClick={() => { setView('forgotPassword_email'); setError(''); }} className="text-sm text-blue-600 font-bold hover:underline mb-2 block">{t('settings.passwordFlow.forgotLink')}</button>
            <button type="submit" className="w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white py-4 rounded-2xl font-bold shadow-lg hover: transition-all active:scale-95 flex items-center justify-center gap-2">
              <span>{t('settings.buttons.next')}</span>
            </button>
          </form>
        </div>
      )}

      {/* Forgot Password - Step 1: Email */}
      {view === 'forgotPassword_email' && (
        <div className="relative text-center p-4">
          {renderBackButton('changePassword_auth')}
          <div className="flex justify-center mb-4">
            <div className="bg-blue-100 dark:bg-blue-900/30 p-4 rounded-3xl">
              <Mail className="w-10 h-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            </div>
          </div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white mb-2">{tr('نسيت كلمة المرور؟')}</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-8 font-medium">{tr('أدخل البريد الإلكتروني المسجل وسنرسل لك رابطاً لتعيين كلمة مرور جديدة')}</p>
          
          <form onSubmit={handleStartRecovery} className="space-y-5">
            <input 
              type="email" 
              placeholder={tr('البريد الإلكتروني')} 
              value={recoveryEmail} 
              onChange={e => setRecoveryEmail(e.target.value)} 
              required 
              className="w-full p-4 border-2 border-slate-100 dark:border-slate-700 rounded-2xl bg-slate-50 dark:bg-slate-800 text-center font-bold" 
            />
            {success && <p className="text-emerald-600 dark:text-emerald-400 text-sm font-bold leading-relaxed">{success}</p>}
            <button type="submit" disabled={isLoading} className={`w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white py-4 rounded-xl font-bold shadow-lg ${isLoading ? 'opacity-50' : ''}`}>
              {isLoading ? tr('جاري الإرسال...') : tr('إرسال رابط استعادة كلمة المرور')}
            </button>
          </form>
        </div>
      )}

      {/* Forgot Password - Step 2: OTP */}
      {view === 'forgotPassword_otp' && (
        <div className="relative text-center p-4">
          {renderBackButton('forgotPassword_email')}
          <div className="flex justify-center mb-6">
            <div className="bg-blue-100 dark:bg-blue-900/30 p-5 rounded-full text-blue-600 dark:text-blue-400">
               <Mail className="w-12 h-12" aria-hidden="true" />
            </div>
          </div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white mb-2">{tr('أدخل رمز التحقق')}</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-8 font-medium">{tr('تم إرسال الرمز إلى')} {recoveryEmail}</p>
          
          <form onSubmit={handleVerifyCode} className="space-y-8">
            <div className="flex justify-between gap-2" dir="ltr">
              {recoveryCode.map((data, index) => (
                <input
                  key={index}
                  type="text"
                  maxLength={1}
                  value={data}
                  onChange={e => handleCodeChange(e.target, index)}
                  onKeyDown={e => handleKeyDown(e, index)}
                  className="w-10 h-12 border-2 border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xl font-black text-center focus:border-blue-500 outline-none"
                />
              ))}
            </div>
            <button type="submit" className="w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white py-4 rounded-xl font-bold">{tr('تأكيد الرمز')}</button>
          </form>
        </div>
      )}

      {/* Change/Forgot Password - Step 2: Set New */}

      {view === 'changePassword_new' && (
        <div className="relative text-center p-4">
          {renderBackButton('changePassword_auth')}
          <div className="flex justify-center mb-4">
            <div className="bg-blue-100 dark:bg-blue-900/30 p-4 rounded-3xl">
              <Lock className="w-10 h-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            </div>
          </div>
          <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 mb-2">{t('settings.passwordFlow.newTitle')}</h3>
          <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">{t('settings.passwordFlow.authMessage')}</p>
          
          <form onSubmit={handleNewPasswordSave} className="space-y-4">
            <div className="space-y-3">
              <input 
                type="password" 
                placeholder={t('settings.passwordFlow.newPassword')} 
                value={newPassword} 
                onChange={e => setNewPassword(e.target.value)} 
                required 
                className="w-full p-4 border-2 border-slate-100 dark:border-slate-700 rounded-2xl bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 text-center font-bold" 
              />
              <input 
                type="password" 
                placeholder={t('settings.passwordFlow.confirmPassword')} 
                value={confirmPassword} 
                onChange={e => setConfirmPassword(e.target.value)} 
                required 
                className="w-full p-4 border-2 border-slate-100 dark:border-slate-700 rounded-2xl bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 text-center font-bold" 
              />
            </div>
            
            
            <button 
              type="submit" 
              className="w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white py-4 rounded-2xl font-bold shadow-lg hover: transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <CircleCheck className="w-5 h-5" aria-hidden="true" />
              {t('settings.buttons.save')}
            </button>
          </form>
        </div>
      )}



      {/* Show Contract Info - Auth */}
      {view === 'showContract_auth' && (
        <div className="relative">
          {renderBackButton('main')}
          <h3 className="text-lg font-medium text-center mb-4">{t('settings.contractInfo.authTitle')}</h3>
          <p className="text-center text-sm text-slate-500 dark:text-slate-400 mb-4">{t('settings.passwordFlow.authMessage')}</p>
          <form onSubmit={handleContractAuth} className="space-y-4">
            <input type="password" placeholder={t('settings.passwordFlow.currentPassword')} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950/60 focus:outline-none focus:ring-4 focus:ring-blue-500/15" />
            <button type="button" onClick={() => { setView('forgotPassword_email'); setError(''); }} className="text-sm text-blue-600 hover:underline">{t('settings.passwordFlow.forgotLink')}</button>
            <button type="submit" className="w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white py-2 rounded-lg">{t('settings.buttons.next')}</button>
          </form>
        </div>
      )}

      {/* Change Landlord Name - Step 1: Auth */}
      {view === 'changeLandlord_auth' && (
        <div className="relative">
          {renderBackButton('main')}
          <h3 className="text-lg font-medium text-center mb-4">{t('settings.passwordFlow.authTitle')}</h3>
          <p className="text-center text-sm text-slate-500 dark:text-slate-400 mb-4">{t('settings.landlordFlow.authMessage')}</p>
          <form onSubmit={handleLandlordAuth} className="space-y-4">
            <input type="password" placeholder={t('settings.passwordFlow.currentPassword')} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950/60 focus:outline-none focus:ring-4 focus:ring-blue-500/15" />
            <button type="button" onClick={() => { setView('forgotPassword_email'); setError(''); }} className="text-sm text-blue-600 hover:underline">{t('settings.passwordFlow.forgotLink')}</button>
            <button type="submit" className="w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white py-2 rounded-lg">{t('settings.buttons.next')}</button>
          </form>
        </div>
      )}

      {/* Change Landlord Name - Step 2: Set New */}
      {view === 'changeLandlord_new' && (
        <div className="relative">
          {renderBackButton('main')}
          <h3 className="text-lg font-medium text-center mb-4">{t('settings.landlordFlow.changeTitle')}</h3>
          <form onSubmit={handleNewLandlordNameSave} className="space-y-4">
            <input type="text" placeholder={t('settings.landlordFlow.newName')} value={newLandlordName} onChange={e => setNewLandlordName(e.target.value)} required className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950/60 focus:outline-none focus:ring-4 focus:ring-blue-500/15" />
            <button type="submit" className="w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white py-2 rounded-lg">{t('settings.buttons.save')}</button>
          </form>
        </div>
      )}





    </Modal>
    </>
  );
};

export default SettingsModal;