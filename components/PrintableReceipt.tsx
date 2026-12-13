import React from 'react';
import { Tenant, Payment } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { getLandlordName, cleanFlatNo } from '../services/dbService';
import { formatDateForDisplayPadded, parseDate } from '../utils/dateUtils';
import { tr } from '../utils/tr';
import PrintableReport from './PrintableReport';

interface PrintableReceiptProps {
    tenant?: Tenant;
    payment: Payment;
}

// Receipt for one payment: what was received, when, and whether the payment is now settled.
const PrintableReceipt: React.FC<PrintableReceiptProps> = ({ tenant, payment }) => {
    const { t } = useTranslation();
    const landlordName = getLandlordName();
    const num: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

    const parts = (payment.partialHistory || []).filter(h => h && h.amount > 0 && parseDate(h.date));
    const paid = payment.isPaid ? payment.amount : (payment.paidAmount || parts.reduce((s, h) => s + h.amount, 0));
    const remaining = Math.max(0, Math.round((payment.amount - paid) * 100) / 100);
    const isPartial = remaining > 0.001;
    // Date the money came in: the latest recorded part, or today when none was recorded.
    const lastDate = parts.length ? parts[parts.length - 1].date : new Date();
    const accent = isPartial ? '#c2410c' : '#15803d';

    const row = (label: React.ReactNode, value: React.ReactNode, numeric = false) => (
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', padding: '10px 0', borderBottom: '1px solid #eef2f6', fontSize: '0.95rem' }}>
            <span style={{ color: '#64748b' }}>{label}</span>
            <strong style={{ color: '#0f172a', ...(numeric ? num : {}) }}>{value}</strong>
        </div>
    );
    const card = (title: string, children: React.ReactNode) => (
        <section style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.25rem 0.5rem' }}>
            <h2 style={{ margin: '0 0 0.25rem', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{title}</h2>
            {children}
        </section>
    );

    return (
        <PrintableReport
            buildingName={tenant?.building || payment.building}
            reportTitle={t('printableReceipt.title')}
            subtitle={`${t('printableReceipt.paymentNo')} ${payment.paymentNo} · ${tenant?.name || ''}`}
        >
            {/* Amount received */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', padding: '1.25rem 1.5rem', borderRadius: '16px', border: `1px solid ${accent}33`, backgroundColor: isPartial ? '#fff7ed' : '#f0fdf4', marginBottom: '1.5rem' }}>
                <div>
                    <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700, color: '#64748b' }}>{t('printableReceipt.paidAmount')}</p>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '2.2rem', fontWeight: 800, color: accent, ...num }}>
                        {paid.toFixed(2)} <span style={{ fontSize: '1rem', fontFamily: 'Cairo, sans-serif' }}>{t('paymentsPage.currency')}</span>
                    </p>
                </div>
                <div style={{ textAlign: 'left' }}>
                    <span style={{ display: 'inline-block', padding: '0 14px 6px', lineHeight: '26px', borderRadius: '999px', fontSize: '0.9rem', fontWeight: 800, color: accent, backgroundColor: isPartial ? '#ffedd5' : '#dcfce7' }}>
                        {isPartial ? tr('دفعة جزئية') : tr('دفعة كاملة')}
                    </span>
                    {isPartial && (
                        <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', color: '#c2410c' }}>
                            {t('paymentsPage.remainingNow')}: <b style={num}>{remaining.toFixed(2)}</b>
                        </p>
                    )}
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                {card(t('printableReceipt.tenantInfo'), <>
                    {row(t('printableReceipt.tenantName'), tenant?.name)}
                    {row(t('printableReceipt.contractNo'), tenant?.contractNo, true)}
                    {row(t('printableReceipt.flatNo'), cleanFlatNo(tenant?.flatNo), true)}
                    {tenant?.city && row(t('tenantForm.city'), tenant.city)}
                    {tenant?.district && row(t('tenantForm.district'), tenant.district)}
                </>)}
                {card(t('printableReceipt.paymentDetails'), <>
                    {row(t('printableReceipt.paymentNo'), payment.paymentNo, true)}
                    {row(t('printableReceipt.dueDate'), formatDateForDisplayPadded(payment.dueDate, '', '/'), true)}
                    {row(t('printableReceipt.paymentDate'), formatDateForDisplayPadded(lastDate, '', '/'), true)}
                    {row(tr('قيمة الدفعة'), payment.amount.toFixed(2), true)}
                </>)}
            </div>

            {parts.length > 1 && (
                <section style={{ marginTop: '1rem', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1rem 1.25rem' }}>
                    <h2 style={{ margin: '0 0 0.5rem', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{t('paymentsPage.paymentParts')}</h2>
                    {parts.map((h, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: i < parts.length - 1 ? '1px solid #eef2f6' : 'none', fontSize: '0.9rem' }}>
                            <span style={{ ...num, color: '#475569' }}>{formatDateForDisplayPadded(h.date, '', '/')}</span>
                            <b style={{ ...num, color: '#c2410c' }}>+{h.amount.toFixed(2)}</b>
                        </div>
                    ))}
                </section>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '3rem', fontSize: '0.95rem' }}>
                <div>
                    <p style={{ margin: 0, color: '#64748b' }}>{t('printableReceipt.landlordName')}</p>
                    <p style={{ margin: '0.25rem 0 0', fontWeight: 800, color: '#0f172a' }}>{landlordName || '—'}</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ borderBottom: '1px dashed #94a3b8', width: '220px', height: '48px' }} />
                    <p style={{ margin: '0.4rem 0 0', color: '#64748b' }}>{t('printableReceipt.signature')}</p>
                </div>
            </div>
            <p style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.8rem', color: '#94a3b8' }}>{t('printableReceipt.footer')}</p>
        </PrintableReport>
    );
};

export default PrintableReceipt;
