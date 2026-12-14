import React, { useState } from 'react';
import { notify } from './Toaster';
import { useTranslation } from '../hooks/useTranslation';
import { setLandlordName, setDeletePassword, markSetupComplete } from '../services/dbService';

interface SetupModalProps {
  isOpen: boolean;
  onComplete: () => void;
}

const SetupModal: React.FC<SetupModalProps> = ({ isOpen, onComplete }) => {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [landlordName, setLandlordNameState] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [, setErrorState] = useState('');
  // Errors show as a toast at the top, like the rest of the site.
  const setError = (message: string) => {
    setErrorState(message);
    if (message) notify(message);
  };

  const handleLandlordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!landlordName.trim()) {
      setError(t('setupModal.error.nameRequired'));
      return;
    }
    setLandlordName(landlordName.trim());
    setError('');
    setStep(2);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
        setError(t('setupModal.error.passwordRequired'));
        return;
    }
    if (password !== confirmPassword) {
      setError(t('setupModal.error.passwordMismatch'));
      return;
    }
    setDeletePassword(password);
    markSetupComplete();
    onComplete();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop fixed inset-0 bg-slate-950/60 backdrop-blur-[6px] z-50 flex justify-center items-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl p-6 w-full max-w-md m-4">
        {step === 1 && (
          <form onSubmit={handleLandlordSubmit}>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 text-center mb-2">{t('setupModal.title')}</h2>
            <p className="text-center text-slate-600 dark:text-slate-400 mb-6">{t('setupModal.welcome')}</p>
            <div className="space-y-4">
              <div>
                <label htmlFor="landlordName" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('setupModal.landlordNameLabel')}
                </label>
                <input
                  type="text"
                  id="landlordName"
                  value={landlordName}
                  onChange={(e) => setLandlordNameState(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950/60 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
                />
              </div>
              <button type="submit" className="w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white py-2 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors">
                {t('setupModal.nextButton')}
              </button>
            </div>
          </form>
        )}
        {step === 2 && (
          <form onSubmit={handlePasswordSubmit}>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 text-center mb-6">{t('setupModal.passwordTitle')}</h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('setupModal.passwordLabel')}
                </label>
                <input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950/60 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
                />
              </div>
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('setupModal.confirmPasswordLabel')}
                </label>
                <input
                  type="password"
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950/60 focus:outline-none focus:ring-4 focus:ring-blue-500/15"
                />
              </div>
              <button type="submit" className="w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white py-2 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors">
                {t('setupModal.finishButton')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default SetupModal;
