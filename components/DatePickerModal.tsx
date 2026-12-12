import React, { useState, useEffect, useMemo } from 'react';
import { tr, isEnglish } from '../utils/tr';
import { createPortal } from 'react-dom';
import Modal from './Modal';

interface DatePickerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (date: Date) => void;
    initialDate?: Date;
    title?: string;
    // Range mode: pick "from" then "to" in the same calendar.
    range?: boolean;
    initialRange?: { from?: Date; to?: Date };
    initialField?: 'from' | 'to';
    onSelectRange?: (from: Date, to: Date) => void;
}

const dayKey = (d: Date | null | undefined) => d ? d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate() : 0;
const atNoon = (d: Date) => { const c = new Date(d); c.setHours(12, 0, 0, 0); return c; };


interface YearListProps {
    years: number[];
    selectedYear: number;
    onSelect: (year: number) => void;
    onBack: () => void;
}

const YearList: React.FC<YearListProps> = ({ years, selectedYear, onSelect, onBack }) => {
    const selectedRef = React.useRef<HTMLButtonElement>(null);

    useEffect(() => {
        // Small timeout to ensure layout is ready
        const timer = setTimeout(() => {
            selectedRef.current?.scrollIntoView({ behavior: 'auto', block: 'center' });
        }, 100);
        return () => clearTimeout(timer);
    }, []);

    return (
        <div className="flex flex-col gap-2 w-full h-full text-slate-800 dark:text-slate-100 relative z-10">
            <button
                onClick={onBack}
                className="w-full text-center py-2.5 text-sm text-blue-700 dark:text-blue-300 font-bold rounded-xl bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 shrink-0"
            >
                &uarr; {tr('العودة للتقويم')}
            </button>
            <div className="flex flex-col items-center gap-2 overflow-y-auto w-full h-64 p-2">
                {years.map(year => (
                    <button
                        key={year}
                        ref={year === selectedYear ? selectedRef : null}
                        onClick={() => onSelect(year)}
                        className={`
                            text-lg font-medium w-full text-center py-2.5 rounded-xl shrink-0 block
                            ${year === selectedYear
                                ? 'text-2xl font-bold text-white bg-slate-950 dark:bg-white dark:text-slate-950 shadow-glow'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}
                        `}
                    >
                        {year}
                    </button>
                ))}
            </div>
        </div>
    );
};

const DatePickerModal: React.FC<DatePickerModalProps> = ({ isOpen, onClose, onSelect, initialDate, title, range = false, initialRange, initialField = 'from', onSelectRange }) => {
    const [selectedDate, setSelectedDate] = useState<Date>(initialDate || new Date());
    const [viewDate, setViewDate] = useState<Date>(initialDate || new Date());
    const [viewMode, setViewMode] = useState<'date' | 'year'>('date');
    const [rangeFrom, setRangeFrom] = useState<Date | null>(null);
    const [rangeTo, setRangeTo] = useState<Date | null>(null);
    const [editing, setEditing] = useState<'from' | 'to'>('from');

    useEffect(() => {
        if (isOpen) {
            const d = initialDate ? new Date(initialDate) : new Date();
            // Reset hours to avoid timezone issues affecting the stored date string
            d.setHours(12, 0, 0, 0);
            setSelectedDate(d);
            setViewDate(d);
            setViewMode('date');
            if (range) {
                const f = initialRange?.from ? atNoon(initialRange.from) : null;
                const t = initialRange?.to ? atNoon(initialRange.to) : null;
                setRangeFrom(f);
                setRangeTo(t);
                const field = initialField === 'to' && f ? 'to' : 'from';
                setEditing(field);
                setViewDate((field === 'to' ? t || f : f) || atNoon(new Date()));
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

    const getDayName = (date: Date) => new Intl.DateTimeFormat(isEnglish() ? 'en-GB' : 'ar-SA', { weekday: 'long', calendar: 'gregory' }).format(date);
    const getMonthName = (date: Date) => new Intl.DateTimeFormat(isEnglish() ? 'en-GB' : 'ar-SA', { month: 'long', calendar: 'gregory' }).format(date);

    // Arabic locales can be tricky with short names, so we might want manual ones if 'ar-SA' isn't perfect.
    // But let's try Intl first. 'ar-SA' usually formats well.

    const handleDaySelect = (day: number) => {
        const newDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day, 12, 0, 0, 0);
        if (range) {
            if (editing === 'from' || !rangeFrom) {
                setRangeFrom(newDate);
                if (rangeTo && dayKey(rangeTo) < dayKey(newDate)) setRangeTo(null);
                setEditing('to');
            } else if (dayKey(newDate) < dayKey(rangeFrom)) {
                // Tapped before the start: that day becomes the new start.
                setRangeFrom(newDate);
            } else {
                setRangeTo(newDate);
            }
            return;
        }
        setSelectedDate(newDate);
    };

    const handleMonthChange = (offset: number) => {
        setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1));
    };

    const handleYearChange = (offset: number) => {
        setViewDate(new Date(viewDate.getFullYear() + offset, viewDate.getMonth(), 1));
    };

    const handleYearSelect = (year: number) => {
        setViewDate(new Date(year, viewDate.getMonth(), 1));
        setViewMode('date');
    };

    const handleConfirm = () => {
        if (range) {
            if (!rangeFrom) return;
            onSelectRange?.(rangeFrom, rangeTo || rangeFrom);
            onClose();
            return;
        }
        onSelect(selectedDate);
        onClose();
    };

    const renderCalendar = () => {
        const year = viewDate.getFullYear();
        const month = viewDate.getMonth();
        const totalDays = daysInMonth(year, month);
        const firstDay = new Date(year, month, 1).getDay(); // 0 is Sunday, 6 is Saturday

        // Standard Arabic calendar usually starts on Sunday or Saturday?
        // In React/JS: 0=Sun. 
        // In the screenshot: Right to Left.
        // If we render standard RTL grid, flex-wrap, 7 cols.
        // We need to match the days correctly.
        // Let's use standard Sat-Fri or Sun-Sat based on locale?
        // Let's stick to standard 0-6 (Sun-Sat) and let CSS direction: rtl handle the order if needed.
        // Screenshot shows: Rightmost col is likely Sunday ('أ' for Ahad?).

        const blanks = Array(firstDay).fill(null);
        const days = Array.from({ length: totalDays }, (_, i) => i + 1);

        const weekDays = ['أ', 'إ', 'ث', 'ر', 'خ', 'ج', 'س']; // Ahad, Ithnayn, Thulatha, Arbi'a, Khamis, Jumu'a, Sabt?
        // Wait, standard order: Sun, Mon, Tue, Wed, Thu, Fri, Sat.
        // Arabic: الأحد, الإثنين, الثلاثاء, الأربعاء, الخميس, الجمعة, السبت
        // Initials: 
        // Sun: ح or أ
        // Mon: ن or إ
        // Tue: ث
        // Wed: ر or أ
        // Thu: خ
        // Fri: ج
        // Sat: س

        // Using simple initials to match likely design
        const weekHeaders = isEnglish() ? ['S', 'M', 'T', 'W', 'T', 'F', 'S'] : ['أ', 'إ', 'ث', 'ر', 'خ', 'ج', 'س']; // Sun -> Sat

        return (
            <div className="text-slate-800 dark:text-slate-100" >
                <div className="grid grid-cols-7 mb-2 text-center text-slate-400 text-xs font-bold">
                    {weekHeaders.map((d, i) => <div key={i}>{d}</div>)}
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                    {blanks.map((_, i) => <div key={`blank-${i}`} />)}
                    {days.map(d => {
                        const key = year * 10000 + month * 100 + d;
                        if (range) {
                            const isEdge = key === dayKey(rangeFrom) || key === dayKey(rangeTo);
                            const inside = !!rangeFrom && !!rangeTo && key > dayKey(rangeFrom) && key < dayKey(rangeTo);
                            return (
                                <div
                                    key={d}
                                    onClick={() => handleDaySelect(d)}
                                    className={`w-9 h-9 flex items-center justify-center rounded-xl cursor-pointer mx-auto text-sm transition-colors ${
                                        isEdge ? 'bg-slate-950 dark:bg-white dark:text-slate-950 text-white font-bold shadow-glow'
                                        : inside ? 'bg-slate-200/80 dark:bg-slate-700 text-slate-900 dark:text-white font-bold'
                                        : 'hover:bg-blue-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'}`}
                                >
                                    {d}
                                </div>
                            );
                        }
                        const isSelected =
                            selectedDate.getDate() === d &&
                            selectedDate.getMonth() === month &&
                            selectedDate.getFullYear() === year;

                        return (
                            <div
                                key={d}
                                onClick={() => handleDaySelect(d)}
                                className={`
                  w-9 h-9 flex items-center justify-center rounded-xl cursor-pointer mx-auto text-sm transition-colors
                  ${isSelected ? 'bg-slate-950 dark:bg-white dark:text-slate-950 text-white font-bold shadow-glow' : 'hover:bg-blue-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'}
                `}
                            >
                                {d}
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    const years = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const startYear = currentYear - 50;
        const endYear = currentYear + 50;
        return Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);
    }, []);

    // renderYears logic moved to YearList component


    if (!isOpen) return null;

    const modalContent = (
        <div className="modal-backdrop fixed inset-0 bg-slate-950/45 backdrop-blur-[6px] z-[9999] flex items-center justify-center p-4">
            <div className="modal-panel bg-white dark:bg-slate-900 rounded-[1.75rem] overflow-hidden shadow-2xl ring-1 ring-slate-900/5 dark:ring-white/10 w-full max-w-sm relative z-[10000]">
                {/* Header */}
                <div className="brand-hero p-5 text-white">
                    <div
                        onClick={() => setViewMode(prev => prev === 'year' ? 'date' : 'year')}
                        className={`text-sm font-medium mb-1 text-right cursor-pointer transition-colors flex items-center justify-end gap-1 ${viewMode === 'year' ? 'text-white font-bold' : 'text-white/70 hover:text-white'}`}
                    >
                        <span>{range ? viewDate.getFullYear() : selectedDate.getFullYear()}</span>
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-4 h-4 transition-transform ${viewMode === 'year' ? 'rotate-180' : ''}`}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                    </div>
                    {range ? (
                        <div className="grid grid-cols-2 gap-2 mt-1">
                            {(['from', 'to'] as const).map(field => {
                                const value = field === 'from' ? rangeFrom : rangeTo;
                                const active = editing === field;
                                return (
                                    <button
                                        key={field}
                                        type="button"
                                        onClick={() => {
                                            if (field === 'to' && !rangeFrom) return;
                                            setEditing(field);
                                            setViewMode('date');
                                            if (value) setViewDate(value);
                                        }}
                                        className={`rounded-2xl px-3 py-2 text-right transition-colors border ${active ? 'bg-white/20 border-white/70' : 'bg-white/5 border-white/15 hover:bg-white/10'}`}
                                    >
                                        <span className="block text-[11px] font-bold text-white/70">{field === 'from' ? (isEnglish() ? 'From' : 'من') : (isEnglish() ? 'To' : 'إلى')}</span>
                                        <span className="block font-display text-base font-semibold text-white">
                                            {value ? `${value.getDate()} ${getMonthName(value)}` : tr('اختر يوم')}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                    <div
                        onClick={() => setViewMode('date')}
                        className={`font-display text-2xl font-semibold text-right cursor-pointer transition-colors ${viewMode === 'date' ? 'text-white' : 'text-white/60 hover:text-white'}`}
                    >
                        {getDayName(selectedDate)}{isEnglish() ? ',' : '،'} {selectedDate.getDate()} {getMonthName(selectedDate)}
                    </div>
                    )}
                </div>

                {/* Body */}
                <div className="p-4" style={{ minHeight: '300px' }}>
                    {/* Month Navigation (Only in Date Mode) */}
                    {viewMode === 'date' && (
                        <div className="flex justify-between items-center mb-4 px-1 text-slate-800 dark:text-slate-100" >
                            <button onClick={() => handleMonthChange(-1)} className="icon-btn w-9 h-9">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                                </svg>
                            </button>
                            <div onClick={() => setViewMode('year')} className="font-display font-semibold text-base cursor-pointer hover:text-blue-700 dark:hover:text-blue-300 transition-colors">
                                {getMonthName(viewDate)} {viewDate.getFullYear()}
                            </div>
                            <button onClick={() => handleMonthChange(1)} className="icon-btn w-9 h-9">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                                </svg>
                            </button>
                        </div>
                    )}

                    {viewMode === 'date' ? renderCalendar() : (
                        <YearList
                            years={years}
                            selectedYear={viewDate.getFullYear()}
                            onSelect={handleYearSelect}
                            onBack={() => setViewMode('date')}
                        />
                    )}
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-2 p-4 pt-0 relative z-20">
                    <button onClick={onClose} className="btn-soft px-5 py-2.5 rounded-xl text-sm">
                        {tr('إلغاء')}
                    </button>
                    <button onClick={handleConfirm} disabled={range && !rangeFrom} className="btn-primary px-6 py-2.5 rounded-xl text-sm disabled:opacity-50">
                        {tr('تعيين')}
                    </button>
                </div>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};

export default DatePickerModal;
