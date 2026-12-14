import React, { useState, useEffect } from 'react';
import { notify } from '../components/Toaster';
import { cleanNumberInput } from '../utils/digits';
import { Share2 } from '../components/icons';
import { tr } from '../utils/tr';
import { Icon, EmptyState } from '../components/ui';
import { useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import Header from '../components/Header';
import Modal from '../components/Modal';
import { getExpenses, addExpense, deleteExpense, getDeposits, addDeposit, deleteDeposit } from '../services/dbService';
import { Expense } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { formatDateForInput, formatDateForDisplay, formatDateForUi, formatDateForDisplayPadded, parseDate } from '../utils/dateUtils';
import { createRoot } from 'react-dom/client';
import { SettingsProvider } from '../contexts/SettingsContext';
import PrintableReport from '../components/PrintableReport';
import { shareFile } from '../utils/shareUtils';
import { Capacitor } from '@capacitor/core';
import DateRangeFilter from '../components/DateRangeFilter';
import DatePickerModal from '../components/DatePickerModal';
import AccessDenied from '../components/AccessDenied';
import { usePermissions } from '../hooks/usePermissions';

import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

// The same page lists expenses (money spent) or deposits (money deposited).
const KINDS = {
    expenses: { get: getExpenses, add: addExpense, remove: deleteExpense, text: 'expensesPage', reportTitle: 'printableReport.expensesReportTitle', listTitle: 'المصروفات', icon: 'receipt', tile: 'tile-peach' },
    deposits: { get: getDeposits, add: addDeposit, remove: deleteDeposit, text: 'depositsPage', reportTitle: 'printableReport.depositsReportTitle', listTitle: 'الإيداعات', icon: 'cash', tile: 'tile-mint' },
} as const;

const ExpensesPage: React.FC<{ kind?: keyof typeof KINDS }> = ({ kind = 'expenses' }) => {
    const K = KINDS[kind];
    const { buildingName } = useParams<{ buildingName: string }>();
    const decodedBuildingName = buildingName ? decodeURIComponent(buildingName) : '';
    const { t: translate } = useTranslation();
    // expensesPage.* keys read from depositsPage.* on the deposits page.
    const t = (key: string) => translate(key.startsWith('expensesPage.') ? `${K.text}.${key.slice('expensesPage.'.length)}` : key);
    const { isOwner, can, canAccessBuilding } = usePermissions();
    const canViewExpenses = can('canViewExpenses');

    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [newExpense, setNewExpense] = useState({ amount: '', note: '', date: formatDateForInput(new Date()) });
    const [forceUpdate, setForceUpdate] = useState(0);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');

    const [isShareFallbackOpen, setShareFallbackOpen] = useState(false);
    const [shareableFile, setShareableFile] = useState<{ blob: Blob; name: string } | null>(null);
    const [isSharing, setIsSharing] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

    useEffect(() => {
        if (isShareFallbackOpen && shareableFile) {
            const url = URL.createObjectURL(shareableFile.blob);
            setDownloadUrl(url);
            return () => {
                URL.revokeObjectURL(url);
                setDownloadUrl(null);
            };
        }
    }, [isShareFallbackOpen, shareableFile]);

    useEffect(() => {
        const allExpenses = K.get(decodedBuildingName);

        const from = parseDate(fromDate);
        const to = parseDate(toDate);

        if (!from || !to) {
            setExpenses(allExpenses);
            return;
        }

        const filteredExpenses = allExpenses.filter(e => {
            const expenseDate = parseDate(e.date);
            return expenseDate && expenseDate >= from && expenseDate <= to;
        });

        setExpenses(filteredExpenses);
    }, [decodedBuildingName, forceUpdate, fromDate, toDate, kind]);

    const handleAddExpense = () => {
        if (!newExpense.amount || !newExpense.note.trim() || !newExpense.date || !(Number(newExpense.amount) > 0)) {
            notify(t('expensesPage.fillAllFields'));
            return;
        }
        K.add({ building: decodedBuildingName, amount: Number(newExpense.amount), note: newExpense.note, date: newExpense.date });
        setIsModalOpen(false);
        setNewExpense({ amount: '', note: '', date: formatDateForInput(new Date()) });
        setForceUpdate(f => f + 1);
    };

    const handleDateSelect = (date: Date) => {
        const formatted = formatDateForInput(date);
        setNewExpense(prev => ({ ...prev, date: formatted }));
        setShowDatePicker(false);
    };

    const promptDelete = (expense: Expense) => {
        setExpenseToDelete(expense);
        setIsDeleteModalOpen(true);
    };

    const handleConfirmDelete = () => {
        if (expenseToDelete) {
            K.remove(expenseToDelete.id);
            setIsDeleteModalOpen(false);
            setExpenseToDelete(null);
            setForceUpdate(f => f + 1);
        }
    };

    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);

    const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);

    const handleShareReport = async () => {
        if (!fromDate || !toDate) {
            setIsErrorModalOpen(true);
            return;
        }

        const container = document.createElement('div');
        container.style.position = 'absolute';
        container.style.top = '-9999px';
        container.style.left = '-9999px';
        container.style.width = '800px';
        document.body.appendChild(container);

        const root = createRoot(container);

        const headerStyle: React.CSSProperties = {
            padding: '0.75rem',
            textAlign: 'right',
            backgroundColor: '#f3f4f6',
            fontWeight: 'bold',
            borderBottom: '1px solid #ddd',
        };

        const cellStyle: React.CSSProperties = {
            padding: '0.75rem',
            textAlign: 'right',
            borderBottom: '1px solid #ddd',
            verticalAlign: 'middle',
        };

        root.render(
            <SettingsProvider>
                <PrintableReport
                    buildingName={decodedBuildingName}
                    reportTitle={t(K.reportTitle)}
                    subtitle={`${t('expensesPage.from')} ${formatDateForUi(fromDate, '', '-')} ${t('expensesPage.to')} ${formatDateForUi(toDate, '', '-')}`}
                >
                    {(() => {
                        const accent = kind === 'deposits' ? '#0284c7' : '#dc2626';
                        const tint = kind === 'deposits' ? '#e0f2fe' : '#fee2e2';
                        const head: React.CSSProperties = { padding: '11px 12px', fontSize: '0.8rem', fontWeight: 700, color: '#475569', textAlign: 'right', backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0' };
                        const cell: React.CSSProperties = { padding: '12px', fontSize: '0.9rem', textAlign: 'right', borderBottom: '1px solid #eef2f6', verticalAlign: 'middle' };
                        return (
                            <>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.75rem' }}>
                                    <div style={{ border: '1px solid #e2e8f0', borderTop: `4px solid ${accent}`, borderRadius: '12px', padding: '0.9rem 1rem' }}>
                                        <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 700, color: '#64748b' }}>{t('expensesPage.total')}</p>
                                        <p style={{ margin: '0.35rem 0 0', fontSize: '1.6rem', fontWeight: 800, color: accent, fontFamily: 'Inter, sans-serif' }}>{totalExpenses.toFixed(2)}</p>
                                    </div>
                                    <div style={{ border: '1px solid #e2e8f0', borderTop: '4px solid #0f172a', borderRadius: '12px', padding: '0.9rem 1rem' }}>
                                        <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 700, color: '#64748b' }}>{tr('عدد العمليات')}</p>
                                        <p style={{ margin: '0.35rem 0 0', fontSize: '1.6rem', fontWeight: 800, color: '#0f172a', fontFamily: 'Inter, sans-serif' }}>{expenses.length}</p>
                                    </div>
                                </div>
                                <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
                                    <thead>
                                        <tr>
                                            <th style={{ ...head, width: '40px', textAlign: 'center' }}>#</th>
                                            <th style={head}>{t('expensesPage.date')}</th>
                                            <th style={head}>{t('expensesPage.note')}</th>
                                            <th style={{ ...head, textAlign: 'left' }}>{t('expensesPage.amount')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {expenses.map((expense, idx) => (
                                            <tr key={expense.id} style={{ backgroundColor: idx % 2 ? '#fafbfc' : '#fff' }}>
                                                <td style={{ ...cell, textAlign: 'center', color: '#94a3b8', fontFamily: 'Inter, sans-serif' }}>{idx + 1}</td>
                                                <td style={{ ...cell, fontFamily: 'Inter, sans-serif', color: '#475569', whiteSpace: 'nowrap' }}>{formatDateForDisplayPadded(expense.date, '', '/')}</td>
                                                <td style={{ ...cell, fontWeight: 600, color: '#0f172a' }}>{expense.note || '—'}</td>
                                                <td style={{ ...cell, textAlign: 'left', fontWeight: 800, color: accent, fontFamily: 'Inter, sans-serif' }}>{expense.amount.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr style={{ backgroundColor: tint }}>
                                            <td colSpan={3} style={{ ...cell, fontWeight: 800, borderBottom: 'none' }}>{t('expensesPage.total')}</td>
                                            <td style={{ ...cell, textAlign: 'left', fontWeight: 800, color: accent, fontFamily: 'Inter, sans-serif', borderBottom: 'none' }}>{totalExpenses.toFixed(2)}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </>
                        );
                    })()}
                </PrintableReport>
            </SettingsProvider>
        );

        await new Promise(resolve => setTimeout(resolve, 500));

        try {
            const canvas = await html2canvas(container.firstChild as HTMLElement, { scale: 2, useCORS: true });

            const pdf = new jsPDF({
                orientation: 'p',
                unit: 'px',
                format: [canvas.width, canvas.height]
            });
            pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, canvas.width, canvas.height);

            const pdfBlob = pdf.output('blob');
            const fileName = `${t('expensesPage.shareReportTitle')} - ${decodedBuildingName}.pdf`;

            if (Capacitor.isNativePlatform()) {
                try {
                    await shareFile(pdfBlob, fileName, t('expensesPage.shareReportTitle'));
                    return;
                } catch (error) {
                    console.error('Native share failed:', error);
                }
            }

            const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

            if (navigator.share && !Capacitor.isNativePlatform()) {
                try {
                    await navigator.share({
                        files: [pdfFile],
                        title: t('expensesPage.shareReportTitle'),
                    });
                    return;
                } catch (error: any) {
                    if (error.name === 'AbortError') {
                        return;
                    }
                    console.error('Sharing failed, falling back:', error);
                }
            }

            setShareableFile({ blob: pdfBlob, name: fileName });
            setShareFallbackOpen(true);

        } catch (err) {
            console.error('Failed to generate report for sharing:', err);
            notify(t('share.generationError'));
        } finally {
            setIsSharing(false);
            root.unmount();
            document.body.removeChild(container);
        }
    };

    if (!canViewExpenses || !canAccessBuilding(decodedBuildingName)) {
        return (
            <Layout>
                <Header title={`${t('expensesPage.title')} - ${decodedBuildingName}`} showBackButton backTo={`/${buildingName}`} />
                <AccessDenied backTo={`/${buildingName}`} />
            </Layout>
        );
    }

    return (
        <Layout>
            <Header title={`${t('expensesPage.title')} - ${decodedBuildingName}`} showBackButton backTo={`/${buildingName}`} />

            {/* Total + filter + actions */}
            <section className="surface p-4 mb-5 animate-fade-in">
                <div className={`${K.tile} rounded-[1.4rem] p-4 mb-4 flex items-center justify-between gap-3`}>
                    <div>
                        <p className="text-xs font-bold opacity-75">{t('expensesPage.total')}</p>
                        {/* The total only means something for a chosen period, so it shows once both dates are set. */}
                        {fromDate && toDate ? (
                            <p className="font-display text-3xl font-bold mt-1 font-inter animate-fade-in">{totalExpenses.toFixed(2)}</p>
                        ) : (
                            <p className="text-sm font-bold mt-2 opacity-75">{tr('حدد التاريخ من وإلى لعرض المبلغ')}</p>
                        )}
                    </div>
                    <span className="flex-none h-12 w-12 rounded-2xl bg-white/60 dark:bg-white/10 flex items-center justify-center">
                        <Icon name={K.icon} className="w-6 h-6" />
                    </span>
                </div>

                <DateRangeFilter
                    fromDate={fromDate}
                    toDate={toDate}
                    onFromDateChange={setFromDate}
                    onToDateChange={setToDate}
                    onClear={() => {
                        setFromDate('');
                        setToDate('');
                    }}
                />

                {isOwner && (
                    <div className="grid grid-cols-2 gap-2 mt-4">
                        <button onClick={() => setIsModalOpen(true)} className="btn-primary py-3 rounded-2xl text-sm">
                            <Icon name="plus" className="w-5 h-5" />
                            {t('expensesPage.add')}
                        </button>
                        <button onClick={handleShareReport} disabled={isSharing} className={`btn-soft py-3 rounded-2xl text-sm ${isSharing ? 'opacity-70 cursor-wait' : ''}`}>
                            {isSharing ? (
                                <>
                                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    {t('share.processing')}
                                </>
                            ) : (
                                <>
                                    <Share2 className="w-5 h-5" aria-hidden="true" />
                                    {t('expensesPage.shareReport')}
                                </>
                            )}
                        </button>
                    </div>
                )}
            </section>

            {expenses.length > 0 ? (
                <>
                    <div className="flex items-center justify-between mb-3 px-1">
                        <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">{tr(K.listTitle)}</h2>
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full px-3 py-1">{expenses.length}</span>
                    </div>
                    <div className="surface divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden stagger">
                        {expenses.map((expense) => (
                            <div key={expense.id} className="flex items-center gap-3 p-4">
                                <span className={`flex-none h-11 w-11 rounded-2xl ${K.tile} flex items-center justify-center`}>
                                    <Icon name={K.icon} className="w-5 h-5" />
                                </span>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-slate-950 dark:text-white truncate">{expense.note || '—'}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-inter mt-0.5"><span dir="ltr">{formatDateForDisplayPadded(expense.date, '', '/')}</span></p>
                                </div>
                                <p className="flex-none font-display text-base font-bold text-slate-950 dark:text-white font-inter">{expense.amount.toFixed(2)}</p>
                                {isOwner && (
                                    <button
                                        onClick={() => promptDelete(expense)}
                                        aria-label={t('expensesPage.delete')}
                                        title={t('expensesPage.delete')}
                                        className="flex-none h-9 w-9 rounded-full flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                                    >
                                        <Icon name="trash" className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </>
            ) : (
                <EmptyState icon={K.icon} text={t('expensesPage.noExpenses')}>
                    {isOwner && (
                        <button onClick={() => setIsModalOpen(true)} className="btn-primary mt-5 rounded-full text-sm">
                            <Icon name="plus" className="w-5 h-5" />
                            {t('expensesPage.addNew')}
                        </button>
                    )}
                </EmptyState>
            )}

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={t('expensesPage.addModalTitle')}>
                <form
                    className="space-y-5"
                    onSubmit={e => { e.preventDefault(); handleAddExpense(); }}
                >
                    {/* Amount: the main thing, big and centred */}
                    <label className={`block ${K.tile} rounded-[1.4rem] px-4 pt-3 pb-4 text-center cursor-text ring-current/25 focus-within:ring-2 transition-shadow`}>
                        <span className="block text-xs font-bold opacity-75">{t('expensesPage.amount')}</span>
                        <input
                            type="text"
                            inputMode="decimal"
                            autoFocus
                            placeholder="0.00"
                            value={newExpense.amount}
                            onChange={e => setNewExpense(p => ({ ...p, amount: cleanNumberInput(e.target.value, true) }))}
                            dir="ltr"
                            className="mt-1 w-full bg-transparent focus:outline-none focus-visible:outline-none text-center font-display font-inter text-4xl font-bold outline-none placeholder:opacity-40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                    </label>

                    <div>
                        <label htmlFor="money-note" className="field-label">{t('expensesPage.note')}</label>
                        <input
                            id="money-note"
                            type="text"
                            value={newExpense.note}
                            onChange={e => setNewExpense(p => ({ ...p, note: e.target.value }))}
                            placeholder={kind === 'deposits' ? tr('مثال: باقي مبلغ رجع من الحارس') : tr('مثال: صيانة مكيف الوحدة 3')}
                            className="field"
                        />
                    </div>

                    <div>
                        <span className="field-label">{t('expensesPage.date')}</span>
                        {(() => {
                            const today = formatDateForInput(new Date());
                            const y = new Date(); y.setDate(y.getDate() - 1);
                            const yesterday = formatDateForInput(y);
                            const isOther = newExpense.date !== today && newExpense.date !== yesterday;
                            const chip = (active: boolean) => `flex-1 rounded-2xl py-2.5 text-sm font-bold transition-colors ${active ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'}`;
                            return (
                                <div className="flex gap-2">
                                    <button type="button" aria-pressed={newExpense.date === today} onClick={() => setNewExpense(p => ({ ...p, date: today }))} className={chip(newExpense.date === today)}>{tr('اليوم')}</button>
                                    <button type="button" aria-pressed={newExpense.date === yesterday} onClick={() => setNewExpense(p => ({ ...p, date: yesterday }))} className={chip(newExpense.date === yesterday)}>{tr('أمس')}</button>
                                    <button type="button" aria-pressed={isOther} onClick={() => setShowDatePicker(true)} className={`${chip(isOther)} inline-flex items-center justify-center gap-1.5`}>
                                        <Icon name="calendar" className="w-4 h-4" />
                                        {isOther ? <span dir="ltr" className="font-inter">{formatDateForDisplayPadded(newExpense.date, '', '/')}</span> : tr('تاريخ آخر')}
                                    </button>
                                </div>
                            );
                        })()}
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                        <button type="submit" className="btn-primary w-full py-3.5 rounded-2xl">
                            <Icon name="plus" className="w-5 h-5" />
                            {t('expensesPage.add')}
                        </button>
                        <button type="button" onClick={() => setIsModalOpen(false)} className="w-full py-2.5 text-sm font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">{t('expensesPage.cancel')}</button>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                title={t('expensesPage.deleteModalTitle')}
            >
                <div className="space-y-4">
                    <p className="text-slate-700 dark:text-slate-300">
                        {t('expensesPage.deleteModalMessage')}
                    </p>
                    {expenseToDelete && (
                        <div className="bg-slate-100 dark:bg-slate-700 p-3 rounded-lg text-slate-900 dark:text-slate-200">
                            <p><span className="font-semibold">{t('expensesPage.date')}:</span> <span style={{ direction: 'ltr' }} className="inline-block">{formatDateForDisplayPadded(expenseToDelete.date, '', '/')}</span></p>
                            <p><span className="font-semibold">{t('expensesPage.note')}:</span> {expenseToDelete.note}</p>
                            <p><span className="font-semibold">{t('expensesPage.amount')}:</span> {expenseToDelete.amount.toFixed(2)}</p>
                        </div>
                    )}
                    <div className="flex justify-end gap-3">
                        <button type="button" onClick={() => setIsDeleteModalOpen(false)} className="btn-soft px-5 py-2.5">{t('expensesPage.cancel')}</button>
                        <button type="button" onClick={handleConfirmDelete} className="bg-gradient-to-r from-red-500 to-rose-600 text-white px-5 py-2.5 rounded-2xl font-bold shadow-lg shadow-red-500/30 hover:-translate-y-0.5 active:scale-95 transition-all duration-300">{t('expensesPage.delete')}</button>
                    </div>
                </div>
            </Modal>

            <Modal
                isOpen={isShareFallbackOpen}
                onClose={() => setShareFallbackOpen(false)}
                title={t('share.fallbackTitle')}
            >
                <div className="text-center space-y-4">
                    <p>{t('share.fallbackMessage1')}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{t('share.fallbackMessage2')}</p>
                    {downloadUrl && shareableFile && (
                        <a
                            href={downloadUrl}
                            download={shareableFile.name}
                            onClick={() => setTimeout(() => setShareFallbackOpen(false), 300)}
                            className="inline-block w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white px-6 py-3 rounded-lg shadow-soft hover:shadow-lg transition-all duration-300 mt-4"
                        >
                            {t('share.downloadButton')}
                        </a>
                    )}
                </div>
            </Modal>

            <Modal
                isOpen={isErrorModalOpen}
                onClose={() => setIsErrorModalOpen(false)}
                title={t('rentalsReportPage.validationErrorTitle')}
            >
                <div className="text-center space-y-4">
                    <p className="text-slate-700 dark:text-slate-300 text-lg">
                        {t('rentalsReportPage.datesRequired')}
                    </p>
                    <div className="flex justify-center mt-6">
                        <button
                            onClick={() => setIsErrorModalOpen(false)}
                            className="bg-slate-950 dark:bg-white dark:text-slate-950 text-white px-6 py-2 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors"
                        >
                            {t('settings.buttons.back')}
                        </button>
                    </div>
                </div>
            </Modal>

            <DatePickerModal
                isOpen={showDatePicker}
                onClose={() => setShowDatePicker(false)}
                onSelect={handleDateSelect}
                initialDate={newExpense.date ? parseDate(newExpense.date) || undefined : undefined}
            />
        </Layout>
    );
};

export default ExpensesPage;