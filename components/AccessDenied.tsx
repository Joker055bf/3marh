import React from 'react';
import { Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../hooks/useTranslation';

interface AccessDeniedProps {
    backTo?: string;
}

const AccessDenied: React.FC<AccessDeniedProps> = ({ backTo = '..' }) => {
    const navigate = useNavigate();
    const { t } = useTranslation();

    return (
        <div className="flex flex-col items-center justify-center text-center py-16 px-6 animate-fade-in">
            <div className="w-16 h-16 rounded-2xl bg-red-50 dark:bg-red-900/30 border border-red-100 dark:border-red-800/60 flex items-center justify-center mb-4">
                <Lock className="w-8 h-8 text-red-500" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mb-1">{t('access.deniedTitle')}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-xs leading-relaxed">{t('access.deniedMessage')}</p>
            <button
                onClick={() => navigate(backTo)}
                className="btn-primary px-6 py-2.5 rounded-xl text-sm"
            >
                {t('access.backToApp')}
            </button>
        </div>
    );
};

export default AccessDenied;
