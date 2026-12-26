import { tr } from '../utils/tr';
import React, { useState, useEffect, useMemo } from 'react';
import { notify } from '../components/Toaster';
import { ArrowDownUp, Banknote, CalendarDays, CircleCheck, ClipboardList, type AppIcon, Share2 } from '../components/icons';
import { useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import Header from '../components/Header';
import { getPaymentsByBuilding, getExpenses, getDeposits, getTenantByFlatNo, getTenantsByBuilding, findPaymentOwner, cleanFlatNo, isPaymentActiveAndValid } from '../services/dbService';
import { Payment, Tenant } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { parseDate, formatDateForDisplay, formatDateForUi, formatDateForDisplayPadded } from '../utils/dateUtils';
import { createRoot } from 'react-dom/client';
import { SettingsProvider } from '../contexts/SettingsContext';
import PrintableReport from '../components/PrintableReport';
import DateRangeFilter from '../components/DateRangeFilter';
import UnitFilter, { type UnitOption } from '../components/UnitFilter';
import Modal from '../components/Modal';
import { shareFile } from '../utils/shareUtils';
import { Capacitor } from '@capacitor/core';

import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { usePermissions } from '../hooks/usePermissions';
import AccessDenied from '../components/AccessDenied';

interface ReportTransaction {
    id: string;
    date: string;
    amount: number;
    kind: 'rent' | 'expense' | 'deposit';
    label: string;
    detail: string;
    // Rent only: the payment's full amount, and whether this receipt covered only part of it.
    paymentAmount?: number;
    partial?: boolean;
}

interface DueRow {
    id: string;
    date: string;
    amount: number;
    label: string;
    detail: string;
    status: 'paid' | 'partial' | 'unpaid';
    paidAmount: number;
}

type CardKey = 'due' | 'paid' | 'expenses';

const RentalsReportPage: React.FC = () => {
    const { buildingName } = useParams<{ buildingName: string }>();
    const decodedBuildingName = buildingName ? decodeURIComponent(buildingName) : '';
    const { t } = useTranslation();
    const { can, canAccessBuilding, canAccessUnit } = usePermissions();
    const canViewReports = can('canViewReports');

    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    // Empty = all units.
    const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
    const byUnit = selectedUnits.length > 0;

    useEffect(() => { setSelectedUnits([]); }, [decodedBuildingName]);

    // Every unit with a tenant or a recorded payment, in number order.
    const unitOptions = useMemo<UnitOption[]>(() => {
        if (!decodedBuildingName) return [];
        const names = new Map<string, string>();
        getPaymentsByBuilding(decodedBuildingName).forEach(p => names.set(cleanFlatNo(p.tenantFlatNo), ''));
        getTenantsByBuilding(decodedBuildingName).forEach(tnt => {
            const unit = cleanFlatNo(tnt.flatNo);
            const isPrevious = tnt.flatNo !== unit; // "-old-": a tenant who moved out
            if (!isPrevious) names.set(unit, tnt.name);
            else if (!names.has(unit)) names.set(unit, '');
        });
        return [...names]
            .filter(([unit]) => unit && canAccessUnit(decodedBuildingName, unit))
            .map(([unit, tenantName]) => ({ unit, tenantName }))
            .sort((a, b) => a.unit.localeCompare(b.unit, 'en', { numeric: true }));
    }, [decodedBuildingName, canAccessUnit]);
    const selectedUnitsText = unitOptions.filter(o => selectedUnits.includes(o.unit)).map(o => o.unit).join('، ');

    const [reportData, setReportData] = useState({
        totalDue: 0,
        totalPaid: 0,
        totalExpenses: 0,
        netIncome: 0,
        totalDeposits: 0,
        remaining: 0,
    });
    const [transactions, setTransactions] = useState<ReportTransaction[]>([]);
    const [dueRows, setDueRows] = useState<DueRow[]>([]);
    const [hasDateRange, setHasDateRange] = useState(false);
    const [selectedCard, setSelectedCard] = useState<CardKey | null>(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);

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
        if (!decodedBuildingName) return;

        const from = parseDate(fromDate);
        const to = parseDate(toDate);
        setHasDateRange(!!from && !!to);
        setSelectedCard(null);
        setIsDetailOpen(false);

        if (!from || !to) {
            setReportData({ totalDue: 0, totalPaid: 0, totalExpenses: 0, netIncome: 0, totalDeposits: 0, remaining: 0 });
            setTransactions([]);
            setDueRows([]);
            return;
        }

        const allPayments = getPaymentsByBuilding(decodedBuildingName)
            .filter(p => !byUnit || selectedUnits.includes(cleanFlatNo(p.tenantFlatNo)));
        // Expenses and deposits belong to the whole building, so a report on some units leaves them out.
        const allExpenses = byUnit ? [] : getExpenses(decodedBuildingName);
        const allDeposits = byUnit ? [] : getDeposits(decodedBuildingName);
        const allTenants = getTenantsByBuilding(decodedBuildingName);

        const inRange = (dateStr: string) => {
            const d = parseDate(dateStr);
            if (!d) return false;
            return d >= from && d <= to;
        };

        const getReceipts = (p: Payment): { amount: number; date: string }[] => {
            const history = (p.partialHistory || []).filter(h => h && h.amount > 0 && parseDate(h.date));
            if (history.length > 0) return history;
            const received = p.isPaid ? p.amount : (p.paidAmount || 0);
            if (received > 0) return [{ amount: received, date: p.dueDate }];
            return [];
        };

        const tenantLabel = (p: Payment) => {
            const tnt = findPaymentOwner(allTenants, p);
            return tnt?.name || `${t('paymentsPage.flat')} ${cleanFlatNo(p.tenantFlatNo)}`;
        };

        const due: DueRow[] = allPayments
            .filter(p => inRange(p.dueDate) && isPaymentActiveAndValid(p, undefined, allTenants))
            .map(p => ({
                id: p.id,
                date: p.dueDate,
                amount: p.amount,
                label: tenantLabel(p),
                detail: `${t('paymentsPage.flat')} ${cleanFlatNo(p.tenantFlatNo)} - ${t('paymentsPage.payment')} ${p.paymentNo}`,
                status: p.isPaid ? 'paid' : ((p.paidAmount || 0) > 0 ? 'partial' : 'unpaid') as DueRow['status'],
                paidAmount: p.isPaid ? p.amount : (p.paidAmount || 0),
            }))
            .sort((a, b) => (parseDate(a.date)?.getTime() || 0) - (parseDate(b.date)?.getTime() || 0));

        const rows: ReportTransaction[] = [];

        allPayments.forEach(p => {
            if (!isPaymentActiveAndValid(p, undefined, allTenants)) return;
            getReceipts(p).forEach((r, idx) => {
                if (!inRange(r.date)) return;
                rows.push({
                    id: `${p.id}-${idx}`,
                    date: r.date,
                    amount: r.amount,
                    kind: 'rent',
                    paymentAmount: p.amount,
                    partial: r.amount < p.amount - 0.001,
                    label: tenantLabel(p),
                    detail: `${t('paymentsPage.flat')} ${cleanFlatNo(p.tenantFlatNo)} - ${t('paymentsPage.payment')} ${p.paymentNo}`,
                });
            });
        });

        allExpenses.forEach(e => {
            if (!inRange(e.date)) return;
            rows.push({
                id: e.id,
                date: e.date,
                amount: e.amount,
                kind: 'expense',
                label: e.note || t('rentalsReportPage.typeExpense'),
                detail: '',
            });
        });

        // Deposits are money coming back in (e.g. change returned from a purchase): they add to the net.
        allDeposits.forEach(d => {
            if (!inRange(d.date)) return;
            rows.push({
                id: d.id,
                date: d.date,
                amount: d.amount,
                kind: 'deposit',
                label: d.note || t('rentalsReportPage.typeDeposit'),
                detail: '',
            });
        });

        rows.sort((a, b) => (parseDate(b.date)?.getTime() || 0) - (parseDate(a.date)?.getTime() || 0));

        const totalDue = due.reduce((sum, r) => sum + r.amount, 0);
        const totalExpenses = rows.filter(r => r.kind === 'expense').reduce((sum, r) => sum + r.amount, 0);
        const totalPaid = rows.filter(r => r.kind === 'rent').reduce((sum, r) => sum + r.amount, 0);

        const totalDeposits = rows.filter(r => r.kind === 'deposit').reduce((sum, r) => sum + r.amount, 0);

        const remaining = due.reduce((sum, r) => sum + Math.max(0, r.amount - r.paidAmount), 0);

        setReportData({ totalDue, totalPaid, totalExpenses, netIncome: totalPaid + totalDeposits - totalExpenses, totalDeposits, remaining });
        setTransactions(rows);
        setDueRows(due);
    }, [decodedBuildingName, fromDate, toDate, selectedUnits]);

    const kindLabel = (row: ReportTransaction) =>
        row.kind === 'rent' ? t('rentalsReportPage.typeRent') : row.kind === 'expense' ? t('rentalsReportPage.typeExpense') : t('rentalsReportPage.typeDeposit');
    const kindColor = (row: ReportTransaction) => row.kind === 'expense' ? '#dc2626' : row.kind === 'rent' ? '#16a34a' : '#0284c7';
    const rowTone = (row: ReportTransaction) => row.kind === 'expense' ? 'text-red-600 dark:text-red-400'
        : row.kind === 'deposit' ? 'text-sky-600 dark:text-sky-400'
        : 'text-green-600 dark:text-green-400';

    const emptyState = (
        <div className="text-center text-slate-500 dark:text-slate-400 text-sm py-6">
            {t('rentalsReportPage.noTransactions')}
        </div>
    );

    const renderPrintTransactions = () => {
        if (transactions.length === 0) {
            return <div style={{ textAlign: 'center', color: '#64748b', padding: '1.5rem 0' }}>{t('rentalsReportPage.noTransactions')}</div>;
        }

        const cell: React.CSSProperties = { padding: '11px 10px', fontSize: '0.85rem', borderBottom: '1px solid #eef2f6', verticalAlign: 'middle' };
        const head: React.CSSProperties = { padding: '11px 10px', fontSize: '0.78rem', fontWeight: 700, color: '#475569', textAlign: 'right', backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0' };
        const pill = (text: string, color: string, bg: string): React.ReactNode => (
            <span style={{ display: 'inline-block', padding: '0 10px 6px', lineHeight: '20px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, color, backgroundColor: bg, whiteSpace: 'nowrap' }}>{text}</span>
        );
        const statusPill = (row: ReportTransaction) => {
            if (row.kind === 'expense') return pill(t('rentalsReportPage.typeExpense'), '#b91c1c', '#fee2e2');
            if (row.kind === 'deposit') return pill(t('rentalsReportPage.typeDeposit'), '#0369a1', '#e0f2fe');
            return row.partial ? pill(tr('جزئية'), '#c2410c', '#ffedd5') : pill(tr('كاملة'), '#15803d', '#dcfce7');
        };
        const sign = (row: ReportTransaction) => row.kind === 'expense' ? '−' : '+';
        const rentCount = transactions.filter(r => r.kind === 'rent').length;
        const partialCount = transactions.filter(r => r.kind === 'rent' && r.partial).length;

        return (
            <div style={{ marginTop: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.75rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>{t('rentalsReportPage.transactionsTitle')}</h3>
                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        {tr('دفعات كاملة')}: <b style={{ fontFamily: 'Inter, sans-serif', color: '#15803d' }}>{rentCount - partialCount}</b>
                        {'   ·   '}
                        {tr('دفعات جزئية')}: <b style={{ fontFamily: 'Inter, sans-serif', color: '#c2410c' }}>{partialCount}</b>
                    </span>
                </div>
                <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
                    <thead>
                        <tr>
                            <th style={head}>{t('rentalsReportPage.colDate')}</th>
                            <th style={head}>{t('rentalsReportPage.colDescription')}</th>
                            <th style={head}>{tr('التفاصيل')}</th>
                            <th style={{ ...head, textAlign: 'center' }}>{tr('نوع الدفعة')}</th>
                            <th style={{ ...head, textAlign: 'left' }}>{t('rentalsReportPage.colAmount')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {transactions.map((row, idx) => (
                            <tr key={row.id} style={{ backgroundColor: idx % 2 ? '#fafbfc' : '#fff' }}>
                                <td style={{ ...cell, fontFamily: 'Inter, sans-serif', whiteSpace: 'nowrap', color: '#475569' }}>{formatDateForDisplayPadded(row.date, '', '/')}</td>
                                <td style={{ ...cell, fontWeight: 700, color: '#0f172a' }}>{row.label}</td>
                                <td style={{ ...cell, color: '#64748b', fontSize: '0.8rem' }}>
                                    {row.detail || '—'}
                                    {row.kind === 'rent' && row.partial && row.paymentAmount ? (
                                        <div style={{ color: '#c2410c', fontSize: '0.75rem' }}>
                                            <span style={{ fontFamily: 'Inter, sans-serif' }}>{row.amount.toFixed(2)}</span> {tr('من')} <span style={{ fontFamily: 'Inter, sans-serif' }}>{row.paymentAmount.toFixed(2)}</span>
                                        </div>
                                    ) : null}
                                </td>
                                <td style={{ ...cell, textAlign: 'center' }}>{statusPill(row)}</td>
                                <td style={{ ...cell, textAlign: 'left', fontWeight: 800, fontFamily: 'Inter, sans-serif', whiteSpace: 'nowrap', color: kindColor(row) }}>
                                    <span dir="ltr">{sign(row)}{row.amount.toFixed(2)}</span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    };

    const statusLabels: Record<DueRow['status'], { text: string; cls: string }> = {
        paid: { text: t('printableReport.statusPaid'), cls: 'text-green-600 dark:text-green-400' },
        partial: { text: t('paymentsPage.partiallyPaid'), cls: 'text-orange-500' },
        unpaid: { text: t('printableReport.statusUnpaid'), cls: 'text-red-600 dark:text-red-400' },
    };

    const cardViews: Record<CardKey, { title: string; rows: any[] }> = {
        due: {
            title: t('rentalsReportPage.totalDue'),
            rows: dueRows.map(r => ({
                key: r.id,
                date: r.date,
                title: r.label,
                subtitle: r.detail,
                amount: r.amount,
                tone: 'text-blue-600 dark:text-blue-400',
                badge: statusLabels[r.status],
            })),
        },
        paid: {
            title: t('rentalsReportPage.totalPaid'),
            rows: transactions.filter(r => r.kind === 'rent').map(r => ({
                key: r.id,
                date: r.date,
                title: r.label,
                subtitle: r.detail,
                amount: r.amount,
                tone: rowTone(r),
                sign: '+',
            })),
        },
        expenses: {
            title: t('rentalsReportPage.totalExpenses'),
            rows: transactions.filter(r => r.kind === 'expense').map(r => ({
                key: r.id,
                date: r.date,
                title: r.label,
                subtitle: t('rentalsReportPage.typeExpense'),
                amount: r.amount,
                tone: 'text-red-600 dark:text-red-400',
                sign: '-',
            })),
        },
    };

    const activeView = selectedCard ? cardViews[selectedCard] : null;

    const renderRows = (rows: any[]) => {
        if (rows.length === 0) return emptyState;

        return (
            <div className="overflow-auto max-h-[55vh] -mx-2 px-2">
                <table className="w-full text-right text-sm">
                    <thead>
                        <tr className="text-[11px] uppercase tracking-wide text-slate-400 border-b border-slate-200 dark:border-slate-700">
                            <th className="py-2 px-2 font-bold whitespace-nowrap">{t('rentalsReportPage.colDate')}</th>
                            <th className="py-2 px-2 font-bold">{t('rentalsReportPage.colDescription')}</th>
                            <th className="py-2 px-2 font-bold whitespace-nowrap">{t('rentalsReportPage.colAmount')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row: any) => (
                            <tr key={row.key} className="border-b border-slate-100 dark:border-slate-700/60 last:border-0">
                                <td className="py-2.5 px-2 text-xs text-slate-500 dark:text-slate-400 font-inter whitespace-nowrap align-top">
                                    {formatDateForDisplayPadded(row.date, '', '-')}
                                </td>
                                <td className="py-2.5 px-2">
                                    <p className="font-bold text-slate-800 dark:text-slate-100 truncate">{row.title}</p>
                                    <p className={`text-[11px] font-medium ${row.badge ? row.badge.cls : row.tone}`}>
                                        {row.badge ? row.badge.text : row.subtitle}
                                    </p>
                                </td>
                                <td dir="ltr" className={`py-2.5 px-2 font-bold font-inter whitespace-nowrap align-top ${row.tone}`}>
                                    {row.sign || ''}{row.amount.toFixed(2)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    };

    const handleCardClick = (key: CardKey) => {
        if (!hasDateRange) return;
        if (selectedCard === key) {
            setIsDetailOpen(true);
        } else {
            setSelectedCard(key);
        }
    };

    const combinedRows = transactions.map(r => ({
        key: r.id,
        date: r.date,
        title: r.label,
        subtitle: `${kindLabel(r)}${r.detail ? ` · ${r.detail}` : ''}`,
        amount: r.amount,
        tone: rowTone(r),
        sign: r.kind === 'expense' ? '-' : '+',
    }));

    const handleShareReport = async () => {
        if (!fromDate || !toDate) {
            notify(t('rentalsReportPage.datesRequired'));
            return;
        }

        setIsSharing(true);


        const container = document.createElement('div');
        container.style.position = 'absolute';
        container.style.top = '-9999px';
        container.style.left = '-9999px';
        container.style.width = '800px';
        document.body.appendChild(container);

        const root = createRoot(container);

        root.render(
            <SettingsProvider>
                <PrintableReport
                    buildingName={decodedBuildingName}
                    reportTitle={t('printableReport.rentalsReportTitle')}
                    subtitle={`${t('rentalsReportPage.from')} ${formatDateForUi(fromDate, '', '-')} ${t('rentalsReportPage.to')} ${formatDateForUi(toDate, '', '-')}${byUnit ? ` · ${tr('الوحدات')}: ${selectedUnitsText}` : ''}`}
                >
                    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${byUnit ? 3 : 4}, 1fr)`, gap: '0.75rem' }}>
                        {[
                            { label: t('rentalsReportPage.totalDue'), value: reportData.totalDue, color: '#0284c7' },
                            { label: t('rentalsReportPage.totalPaid'), value: reportData.totalPaid, color: '#16a34a' },
                            ...(byUnit ? [
                                { label: tr('المتبقي'), value: reportData.remaining, color: '#c2410c' },
                            ] : [
                                { label: t('rentalsReportPage.totalExpenses'), value: reportData.totalExpenses, color: '#dc2626' },
                                { label: t('rentalsReportPage.netIncome'), value: reportData.netIncome, color: '#0f172a' },
                            ]),
                        ].map(k => (
                            <div key={k.label} style={{ border: '1px solid #e2e8f0', borderTop: `4px solid ${k.color}`, borderRadius: '12px', padding: '0.9rem 0.9rem 0.8rem', backgroundColor: '#fff' }}>
                                <p style={{ margin: 0, fontSize: '0.78rem', fontWeight: 700, color: '#64748b' }}>{k.label}</p>
                                <p style={{ margin: '0.35rem 0 0', fontSize: '1.35rem', fontWeight: 800, color: k.color, fontFamily: 'Inter, sans-serif' }}>{k.value.toFixed(2)}</p>
                            </div>
                        ))}
                    </div>
                    <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'space-between', gap: '1rem', padding: '0.7rem 1rem', borderRadius: '12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '0.82rem', color: '#475569' }}>
                        {!byUnit && <span>{t('rentalsReportPage.totalDeposits')}: <b style={{ fontFamily: 'Inter, sans-serif', color: '#0284c7' }}>+{reportData.totalDeposits.toFixed(2)}</b></span>}
                        <span>{byUnit ? tr('بدون المصاريف والإيداعات لأنها مسجلة على العمارة كلها') : t('rentalsReportPage.netIncomeHint')}</span>
                        <span>{tr('نسبة التحصيل')}: <b dir="ltr" style={{ fontFamily: 'Inter, sans-serif', color: '#0f172a', unicodeBidi: 'isolate' }}>{reportData.totalDue > 0 ? Math.round((reportData.totalPaid / reportData.totalDue) * 100) : 0}%</b></span>
                    </div>
                    {renderPrintTransactions()}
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
            const fileName = `${t('rentalsReportPage.shareReportTitle')} - ${decodedBuildingName}${byUnit ? ` - ${tr('وحدة')} ${selectedUnitsText}` : ''}.pdf`;

            if (Capacitor.isNativePlatform()) {
                try {
                    await shareFile(pdfBlob, fileName, t('rentalsReportPage.shareReportTitle'));
                    return;
                } catch (error) {
                    console.error('Native share failed:', error);
                    // Fallback to default behavior if native share fails
                }
            }

            const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

            if (navigator.share && !Capacitor.isNativePlatform()) {
                try {
                    await navigator.share({
                        files: [pdfFile],
                        title: t('rentalsReportPage.shareReportTitle'),
                    });
                    return;
                } catch (error: any) {
                    if (error.name === 'AbortError') {
                        return; // User cancelled share
                    }
                    console.error('Sharing failed, falling back:', error);
                }
            }

            // Fallback for browsers that don't support sharing or if sharing fails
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


    if (!canViewReports || !canAccessBuilding(decodedBuildingName)) {
        return (
            <Layout>
                <Header title={`${t('rentalsReportPage.title')} - ${decodedBuildingName}`} showBackButton backTo={`/${buildingName}`} />
                <AccessDenied backTo={`/${buildingName}`} />
            </Layout>
        );
    }

    const kpiCards: { key: CardKey; label: string; value: number; accent: string; icon: AppIcon }[] = [
        {
            key: 'due',
            label: t('rentalsReportPage.totalDue'),
            value: reportData.totalDue,
            accent: 'tile-sky',
            icon: ClipboardList,
        },
        {
            key: 'paid',
            label: t('rentalsReportPage.totalPaid'),
            value: reportData.totalPaid,
            accent: 'tile-mint',
            icon: CircleCheck,
        },
        {
            key: 'expenses',
            label: t('rentalsReportPage.totalExpenses'),
            value: reportData.totalExpenses,
            accent: 'tile-peach',
            icon: Banknote,
        },
    ];


    const renderCard = (card: (typeof kpiCards)[number], extra?: React.ReactNode, wide = false) => {
        const isSelected = selectedCard === card.key;
        return (
            <button
                key={card.key}
                type="button"
                onClick={() => handleCardClick(card.key)}
                disabled={!hasDateRange}
                className={`relative text-right ${card.accent} rounded-[1.75rem] p-4 transition-all duration-200 border-2 ${wide ? 'col-span-2' : ''} ${
                    isSelected
                        ? 'border-slate-950 dark:border-white shadow-lift'
                        : 'border-transparent'
                } ${hasDateRange ? 'active:scale-[0.97] cursor-pointer' : 'opacity-55 cursor-not-allowed'}`}
            >
                <div className="flex items-center gap-2 mb-2">
                    <span className="w-8 h-8 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center shrink-0">
                        <card.icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <h3 className="text-[11px] leading-tight font-bold opacity-75">{card.label}</h3>
                </div>
                <p className="font-display text-2xl font-bold font-inter">
                    {card.value.toFixed(2)}
                </p>
                {extra}
                <p className="mt-1 text-[10px] font-bold opacity-60">
                    {isSelected ? t('rentalsReportPage.tapAgainForTable') : t('rentalsReportPage.tapForTable')}
                </p>
            </button>
        );
    };

    return (
        <Layout>
            <Header title={`${t('rentalsReportPage.title')} - ${decodedBuildingName}`} showBackButton backTo={`/${buildingName}`} />

            <div className="bg-white dark:bg-slate-900/80 rounded-3xl shadow-soft border border-slate-200/70 dark:border-slate-700/60 overflow-hidden mb-4">
                <div className="flex items-center gap-2 px-4 pt-4 pb-1">
                    <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-300 flex items-center justify-center">
                        <CalendarDays className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">{t('rentalsReportPage.periodSectionTitle')}</h2>
                </div>
                <div className="px-4 pb-4">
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
                    {unitOptions.length > 0 && (
                        <div className="mt-3">
                            <UnitFilter units={unitOptions} selected={selectedUnits} onChange={setSelectedUnits} />
                        </div>
                    )}
                    <button onClick={handleShareReport} disabled={isSharing} className={`mt-3 w-full flex items-center justify-center gap-2 bg-slate-950 dark:bg-white dark:text-slate-950 text-white px-4 py-2.5 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 text-sm font-bold shadow-soft active:scale-[0.98] ${isSharing ? 'opacity-70 cursor-not-allowed' : ''}`}>
                            {isSharing ? (
                                <>
                                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    {t('share.processing')}
                                </>
                            ) : (
                                <>
                                    <Share2 className="w-5 h-5" aria-hidden="true" />
                                    {t('rentalsReportPage.shareReport')}
                                </>
                            )}
                        </button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                {kpiCards.filter(card => !byUnit || card.key !== 'expenses').map(card => renderCard(card))}

                {byUnit ? (
                <div className="brand-hero col-span-2 rounded-[1.75rem] p-4 text-white">
                    <h3 className="text-xs font-bold text-white/75">{tr('المتبقي')}</h3>
                    <p className={`mt-1 text-2xl font-black font-inter ${reportData.remaining > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                        {reportData.remaining.toFixed(2)}
                    </p>
                    <p className="mt-1 text-[11px] font-bold text-white/60">{tr('بدون المصاريف والإيداعات لأنها مسجلة على العمارة كلها')}</p>
                </div>
                ) : (
                <div className="brand-hero rounded-[1.75rem] p-4 text-white">
                    <div className="flex items-center gap-2 mb-2">
                        <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                            <ArrowDownUp className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <h3 className="text-[11px] leading-tight font-bold text-white/75">{t('rentalsReportPage.netIncome')}</h3>
                    </div>
                    <p className={`text-xl font-black font-inter ${reportData.netIncome < 0 ? 'text-red-300' : 'text-emerald-300'}`}>
                        {reportData.netIncome.toFixed(2)}
                    </p>
                    <p className="mt-1 text-[10px] font-bold text-white/50">{t('rentalsReportPage.netIncomeHint')}</p>
                    {hasDateRange && reportData.totalDeposits > 0 && (
                        <div className="mt-2 pt-2 border-t border-white/15 space-y-0.5 text-[11px] font-bold">
                            <p className="flex justify-between gap-2 text-white/70">
                                <span>{t('rentalsReportPage.totalDeposits')}</span>
                                <span dir="ltr" className="font-inter text-sky-300">+{reportData.totalDeposits.toFixed(2)}</span>
                            </p>
                        </div>
                    )}
                </div>
                )}
            </div>

            <div className="mt-4 bg-white dark:bg-slate-900/80 rounded-3xl shadow-soft border border-slate-200/70 dark:border-slate-700/60 p-4">
                <div className="flex items-center justify-between mb-1">
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">{t('rentalsReportPage.transactionsTitle')}</h3>
                    <span className="text-[11px] font-black text-slate-500 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full font-inter">{transactions.length}</span>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mb-3 font-inter">
                    {hasDateRange
                        ? `${formatDateForDisplayPadded(fromDate, '', '-')} — ${formatDateForDisplayPadded(toDate, '', '-')}`
                        : t('rentalsReportPage.datesRequired')}
                    {hasDateRange && byUnit && ` · ${tr('الوحدات')}: ${selectedUnitsText}`}
                </p>
                {hasDateRange ? renderRows(combinedRows) : (
                    <div className="text-center text-slate-500 dark:text-slate-400 text-sm py-6">
                        {t('rentalsReportPage.selectRangeFirst')}
                    </div>
                )}
            </div>

            <Modal
                isOpen={isDetailOpen && !!activeView}
                onClose={() => setIsDetailOpen(false)}
                title={activeView?.title || ''}
            >
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mb-3 font-inter">
                    {`${t('rentalsReportPage.from')} ${formatDateForDisplayPadded(fromDate, '', '-')} ${t('rentalsReportPage.to')} ${formatDateForDisplayPadded(toDate, '', '-')}`}
                </p>
                {activeView && renderRows(activeView.rows)}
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
        </Layout>
    );
};

export default RentalsReportPage;