import React from 'react';
import { Tenant } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { getDisplayFlatNo } from '../services/dbService';
import { calculateEndDate, formatDateForDisplayPadded } from '../utils/dateUtils';
import { tr } from '../utils/tr';
import PrintableReport from './PrintableReport';

const num: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };
const endDateOf = (tenant: Tenant) => tenant.terminationDate || calculateEndDate(tenant.startDate, Number(tenant.duration), tenant.durationUnit);

/** One tenant's details (the "inquiry" PDF). */
export const TenantInfoSheet: React.FC<{ tenant: Tenant; paymentsLabel: string }> = ({ tenant, paymentsLabel }) => {
    const { t } = useTranslation();
    const count = Number(tenant.paymentsCount) || 1;

    const row = (label: React.ReactNode, value: React.ReactNode, numeric = false) => (
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', padding: '10px 0', borderBottom: '1px solid #eef2f6', fontSize: '0.95rem' }}>
            <span style={{ color: '#64748b' }}>{label}</span>
            <strong style={{ color: '#0f172a', ...(numeric ? num : {}) }}>{value || '—'}</strong>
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
            buildingName={tenant.building}
            reportTitle={t('tenantsPage.inquiryTitle')}
            subtitle={`${tenant.name} · ${t('tenantsPage.flatNo')} ${getDisplayFlatNo(tenant)}`}
        >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1.25rem' }}>
                {[
                    { label: t('tenantsPage.amount'), value: tenant.amount.toFixed(2), color: '#16a34a' },
                    { label: tr('قيمة الدفعة الواحدة'), value: (tenant.amount / count).toFixed(2), color: '#0284c7' },
                    { label: t('tenantsPage.endDate'), value: formatDateForDisplayPadded(endDateOf(tenant), '', '/'), color: '#0f172a' },
                ].map(k => (
                    <div key={k.label} style={{ border: '1px solid #e2e8f0', borderTop: `4px solid ${k.color}`, borderRadius: '12px', padding: '0.9rem 1rem' }}>
                        <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 700, color: '#64748b' }}>{k.label}</p>
                        <p style={{ margin: '0.35rem 0 0', fontSize: '1.4rem', fontWeight: 800, color: k.color, ...num }}>{k.value}</p>
                    </div>
                ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                {card(t('tenantsPage.tenantInfo'), <>
                    {row(t('tenantsPage.name'), tenant.name)}
                    {row(t('tenantsPage.idNumber'), tenant.idNumber, true)}
                    {row(t('tenantsPage.nationality'), tenant.nationality)}
                    {row(t('tenantsPage.phone'), <span dir="ltr">{tenant.phone}</span>, true)}
                </>)}
                {card(t('tenantsPage.contractDetails'), <>
                    {row(t('tenantsPage.flatNo'), getDisplayFlatNo(tenant), true)}
                    {row(t('tenantsPage.contractNo'), tenant.contractNo, true)}
                    {row(tr('عدد الدفعات'), paymentsLabel)}
                    {row(t('tenantsPage.startDate'), formatDateForDisplayPadded(tenant.startDate, '', '/'), true)}
                    {row(t('tenantsPage.endDate'), formatDateForDisplayPadded(endDateOf(tenant), '', '/'), true)}
                    {tenant.electricityMeterNumber && row(t('tenantForm.electricityMeterNumber'), tenant.electricityMeterNumber, true)}
                    {tenant.city && row(t('tenantForm.city'), tenant.city)}
                    {tenant.district && row(t('tenantForm.district'), tenant.district)}
                </>)}
            </div>
            <p style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.8rem', color: '#94a3b8' }}>{t('printableReceipt.footer')}</p>
        </PrintableReport>
    );
};

/** Table of current or previous tenants (the "share all" PDF). */
export const TenantsListSheet: React.FC<{ buildingName: string; title: string; tenants: Tenant[]; paymentsLabel: (t: Tenant) => string }> = ({ buildingName, title, tenants, paymentsLabel }) => {
    const { t } = useTranslation();
    const head: React.CSSProperties = { padding: '11px 8px', fontSize: '0.75rem', fontWeight: 700, color: '#475569', textAlign: 'right', backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0' };
    const cell: React.CSSProperties = { padding: '11px 8px', fontSize: '0.82rem', borderBottom: '1px solid #eef2f6', verticalAlign: 'middle', color: '#0f172a' };
    const totalRent = tenants.reduce((s, x) => s + x.amount, 0);

    return (
        <PrintableReport buildingName={buildingName} reportTitle={title} subtitle={`${tr('عدد المستأجرين')}: ${tenants.length}`}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <div style={{ border: '1px solid #e2e8f0', borderTop: '4px solid #0f172a', borderRadius: '12px', padding: '0.9rem 1rem' }}>
                    <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 700, color: '#64748b' }}>{tr('عدد المستأجرين')}</p>
                    <p style={{ margin: '0.35rem 0 0', fontSize: '1.5rem', fontWeight: 800, ...num }}>{tenants.length}</p>
                </div>
                <div style={{ border: '1px solid #e2e8f0', borderTop: '4px solid #16a34a', borderRadius: '12px', padding: '0.9rem 1rem' }}>
                    <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 700, color: '#64748b' }}>{tr('إجمالي الإيجارات')}</p>
                    <p style={{ margin: '0.35rem 0 0', fontSize: '1.5rem', fontWeight: 800, color: '#16a34a', ...num }}>{totalRent.toFixed(2)}</p>
                </div>
            </div>
            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
                <thead>
                    <tr>
                        <th style={{ ...head, textAlign: 'center' }}>{t('tenantsPage.flatNo')}</th>
                        <th style={head}>{t('tenantsPage.name')}</th>
                        <th style={head}>{t('tenantsPage.endDate')}</th>
                        <th style={head}>{t('tenantsPage.amount')}</th>
                        <th style={head}>{tr('عدد الدفعات')}</th>
                        <th style={head}>{tr('قيمة الدفعة الواحدة')}</th>
                        <th style={head}>{t('tenantsPage.phone')}</th>
                    </tr>
                </thead>
                <tbody>
                    {tenants.map((tenant, idx) => {
                        const count = Number(tenant.paymentsCount) || 1;
                        return (
                            <tr key={tenant.flatNo} style={{ backgroundColor: idx % 2 ? '#fafbfc' : '#fff' }}>
                                <td style={{ ...cell, ...num, textAlign: 'center', fontWeight: 700 }}>{getDisplayFlatNo(tenant)}</td>
                                <td style={{ ...cell, fontWeight: 700 }}>{tenant.name}</td>
                                <td style={{ ...cell, ...num, color: '#475569' }}>{formatDateForDisplayPadded(endDateOf(tenant), '', '/')}</td>
                                <td style={{ ...cell, ...num, fontWeight: 800, color: '#16a34a' }}>{tenant.amount.toFixed(2)}</td>
                                <td style={cell}>{paymentsLabel(tenant)}</td>
                                <td style={{ ...cell, ...num, fontWeight: 700 }}>{(tenant.amount / count).toFixed(2)}</td>
                                <td style={{ ...cell, ...num, color: '#475569' }}><span dir="ltr">{tenant.phone || '—'}</span></td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </PrintableReport>
    );
};
