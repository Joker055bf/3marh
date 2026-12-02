import React from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { formatDateForInput, formatDateForDisplayPadded, parseDate } from '../utils/dateUtils';
import DatePickerModal from './DatePickerModal';
import { useState } from 'react';

interface DateRangeFilterProps {
    fromDate: string;
    toDate: string;
    onFromDateChange: (date: string) => void;
    onToDateChange: (date: string) => void;
    onClear?: () => void;
}

const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
    fromDate,
    toDate,
    onFromDateChange,
    onToDateChange,
    onClear,
}) => {
    const { t } = useTranslation();

    const [showDatePicker, setShowDatePicker] = useState(false);
    const [activeDateField, setActiveDateField] = useState<'from' | 'to' | null>(null);

    const [activeQuick, setActiveQuick] = useState<'day' | 'week' | 'month' | 'year' | null>(null);

    const handleQuickFilter = (type: 'day' | 'week' | 'month' | 'year') => {
        const now = new Date();
        const start = new Date(now);
        const end = new Date(now);

        switch (type) {
            case 'day':
                break;
            case 'week': {
                // Saturday-based week (local convention)
                const offset = (now.getDay() + 1) % 7;
                start.setDate(now.getDate() - offset);
                break;
            }
            case 'month':
                start.setDate(1);
                end.setDate(new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate());
                break;
            case 'year':
                start.setMonth(0, 1);
                end.setMonth(11, 31);
                break;
        }

        setActiveQuick(type);
        onFromDateChange(formatDateForInput(start));
        onToDateChange(formatDateForInput(end));
    };

    const openDatePicker = (field: 'from' | 'to') => {
        setActiveDateField(field);
        setShowDatePicker(true);
    };

    const handleDateSelect = (date: Date) => {
        setActiveQuick(null);
        if (activeDateField === 'from') {
            onFromDateChange(formatDateForInput(date));
        } else if (activeDateField === 'to') {
            onToDateChange(formatDateForInput(date));
        }
        setShowDatePicker(false);
        setActiveDateField(null);
    };

    const from = parseDate(fromDate);
    const to = parseDate(toDate);
    const isInvalidRange = !!from && !!to && from.getTime() > to.getTime();

    const dateField = (which: 'from' | 'to') => {
        const value = which === 'from' ? fromDate : toDate;
        const invalid = which === 'to' && isInvalidRange;
        return (
            <div className="flex-1 min-w-0">
                <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1 px-1">{t(which === 'from' ? 'dateFilter.from' : 'dateFilter.to')}</span>
                <button
                    type="button"
                    onClick={() => openDatePicker(which)}
                    className={`w-full h-11 rounded-2xl border bg-slate-50 dark:bg-slate-950/60 px-3 flex items-center gap-2 text-sm font-bold transition-colors hover:border-slate-400 dark:hover:border-slate-600 ${invalid ? 'border-red-400 dark:border-red-600' : 'border-slate-200 dark:border-slate-800'}`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4 text-slate-400 flex-shrink-0" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                    </svg>
                    <span className={`flex-1 text-start truncate ${value ? 'text-slate-900 dark:text-white' : 'text-slate-400 font-medium'}`} style={{ fontFamily: value ? 'Inter, sans-serif' : undefined }}>
                        {value ? formatDateForDisplayPadded(value, '', '/') : t(which === 'from' ? 'dateFilter.startDate' : 'dateFilter.endDate')}
                    </span>
                </button>
            </div>
        );
    };

    return (
        <div className="space-y-3">
            {/* Quick ranges */}
            <div className="segmented w-full grid grid-cols-4">
                {(['day', 'week', 'month', 'year'] as const).map(type => (
                    <button
                        key={type}
                        type="button"
                        onClick={() => handleQuickFilter(type)}
                        aria-pressed={activeQuick === type}
                        className="text-center transition-all duration-200"
                    >
                        {t(`dateFilter.${type}`)}
                    </button>
                ))}
            </div>

            {/* Custom range */}
            <div className="flex items-end gap-2">
                {dateField('from')}
                {dateField('to')}
                {onClear && (fromDate || toDate) && (
                    <button
                        type="button"
                        onClick={() => {
                            setActiveQuick(null);
                            onClear?.();
                        }}
                        className="flex-none h-11 w-11 rounded-2xl flex items-center justify-center text-red-600 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-300"
                        title={t('dateFilter.clear')}
                        aria-label={t('dateFilter.clear')}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                )}
            </div>

            {isInvalidRange && (
                <p className="text-[11px] font-bold text-red-500 dark:text-red-400 text-center">{t('dateFilter.invalidRange')}</p>
            )}

            <DatePickerModal
                isOpen={showDatePicker}
                onClose={() => setShowDatePicker(false)}
                onSelect={handleDateSelect}
                initialDate={activeDateField === 'from' && fromDate ? parseDate(fromDate) : (activeDateField === 'to' && toDate ? parseDate(toDate) : undefined)}
                title={activeDateField === 'from' ? t('dateFilter.modalStartTitle') : t('dateFilter.modalEndTitle')}
            />
        </div>
    );
};

export default DateRangeFilter;
