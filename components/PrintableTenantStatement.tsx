import React from 'react';
import { Tenant, Payment } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { cleanFlatNo } from '../services/dbService';
import { formatDateForDisplayPadded, parseDate } from '../utils/dateUtils';
import { tr } from '../utils/tr';
import PrintableReport from './PrintableReport';

interface PrintableTenantStatementProps {
    tenant: Tenant;
    payments: Payment[];
}

// Account statement for one tenant: every payment with what was received, when, and whether it is full or partial.
const PrintableTenantStatement: React.FC<PrintableTenantStatementProps> = ({ tenant, payments }) => {
    const { t } = useTranslation();
    const num: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

    const paidOf = (p: Payment) => p.isPaid ? p.amount : (p.paidAmount || 0);
    const totalDue = payments.reduce((sum, p) => sum + p.amount, 0);
    const totalPaid = payments.reduce((sum, p) => sum + paidOf(p), 0);
    const totalUnpaid = Math.max(0, totalDue - totalPaid);
    const fullCount = payments.filter(p => p.isPaid).length;
    const partialCount = payments.filter(p => !p.isPaid && (p.paidAmount || 0) > 0).length;

    const head: React.CSSProperties = { padding: '11px 10px', fontSize: '0.78rem', fontWeight: 700, color: '#475569', textAlign: 'right', backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0' };
    const cell: React.CSSProperties = { padding: '11px 10px', fontSize: '0.85rem', borderBottom: '1px solid #eef2f6', verticalAlign: 'middle', color: '#0f172a' };
    const pill = (text: string, color: string, bg: string) => (
        <span style={{ display: 'inline-block', padding: '0 10px 6px', lineHeight: '20px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, color, backgroundColor: bg, whiteSpace: 'nowrap' }}>{text}</span>
    );
    const lastDate = (p: Payment) => {
        const parts = (p.partialHistory || []).filter(h => h && h.amount > 0 && parseDate(h.date));
        return parts.length ? parts[parts.length - 1].date : '';
    };

    const kpis = [
        { label: tr('إجمالي العقد'), value: totalDue, color: '#0284c7' },
        { label: t('printableReport.totalPaid'), value: totalPaid, color: '#16a34a' },
        { label: t('printableReport.totalUnpaid'), value: totalUnpaid, color: '#dc2626' },
    ];

    return (
        <PrintableReport
            buildingName={tenant.building}
            reportTitle={t('printableReport.tenantStatementTitle')}
            subtitle={`${tenant.name} · ${t('tenantsPage.flatNo')} ${cleanFlatNo(tenant.flatNo)}`}
        >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                {kpis.map(k => (
                    <div key={k.label} style={{ border: '1px solid #e2e8f0', borderTop: `4px solid ${k.color}`, borderRadius: '12px', padding: '0.9rem 1rem' }}>
                        <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 700, color: '#64748b' }}>{k.label}</p>
                        <p style={{ margin: '0.35rem 0 0', fontSize: '1.45rem', fontWeight: 800, color: k.color, ...num }}>{k.value.toFixed(2)}</p>
                    </div>
                ))}
            </div>
            <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'space-between', padding: '0.7rem 1rem', borderRadius: '12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '0.82rem', color: '#475569' }}>
                <span>{tr('دفعات كاملة')}: <b style={{ ...num, color: '#15803d' }}>{fullCount}</b></span>
                <span>{tr('دفعات جزئية')}: <b style={{ ...num, color: '#c2410c' }}>{partialCount}</b></span>
                <span>{tr('غير مدفوعة')}: <b style={{ ...num, color: '#b91c1c' }}>{payments.length - fullCount - partialCount}</b></span>
            </div>

            {payments.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>{t('printableReport.noUnpaidPayments')}</div>
            ) : (
                <table style={{ width: '100%', marginTop: '1.5rem', borderCollapse: 'separate', borderSpacing: 0, border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
                    <thead>
                        <tr>
                            <th style={{ ...head, textAlign: 'center', width: '48px' }}>#</th>
                            <th style={head}>{t('printableReport.dueDate')}</th>
                            <th style={head}>{t('printableReport.amount')}</th>
                            <th style={head}>{tr('المدفوع')}</th>
                            <th style={head}>{tr('تاريخ السداد')}</th>
                            <th style={{ ...head, textAlign: 'center' }}>{t('printableReport.status')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {payments.map((p, idx) => {
                            const paid = paidOf(p);
                            const partial = !p.isPaid && paid > 0;
                            const status = p.isPaid ? pill(tr('كاملة'), '#15803d', '#dcfce7')
                                : partial ? pill(tr('جزئية'), '#c2410c', '#ffedd5')
                                : pill(tr('غير مدفوعة'), '#b91c1c', '#fee2e2');
                            const date = lastDate(p);
                            return (
                                <tr key={p.id} style={{ backgroundColor: idx % 2 ? '#fafbfc' : '#fff' }}>
                                    <td style={{ ...cell, ...num, textAlign: 'center', color: '#94a3b8' }}>{p.paymentNo}</td>
                                    <td style={{ ...cell, ...num, color: '#475569' }}>{formatDateForDisplayPadded(p.dueDate, '', '/')}</td>
                                    <td style={{ ...cell, ...num, fontWeight: 700 }}>{p.amount.toFixed(2)}</td>
                                    <td style={{ ...cell, ...num, fontWeight: 800, color: p.isPaid ? '#16a34a' : partial ? '#c2410c' : '#94a3b8' }}>
                                        {paid > 0 ? paid.toFixed(2) : '—'}
                                        {partial && <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#c2410c' }}>{t('paymentsPage.remainingNow')}: {(p.amount - paid).toFixed(2)}</div>}
                                    </td>
                                    <td style={{ ...cell, ...num, color: '#475569' }}>{date ? formatDateForDisplayPadded(date, '', '/') : '—'}</td>
                                    <td style={{ ...cell, textAlign: 'center' }}>{status}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            )}
        </PrintableReport>
    );
};

export default PrintableTenantStatement;
