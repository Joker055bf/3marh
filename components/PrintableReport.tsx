import React from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { getLandlordName } from '../services/dbService';
import { formatDateForUi } from '../utils/dateUtils';

interface PrintableReportProps {
    buildingName: string;
    reportTitle: string;
    subtitle?: string;
    children: React.ReactNode;
}

// Page frame for exported PDF reports (rendered off-screen, then captured with html2canvas).
// Keep inline styles and no letter-spacing: html2canvas breaks joined Arabic letters otherwise.
const PrintableReport: React.FC<PrintableReportProps> = ({ buildingName, reportTitle, subtitle, children }) => {
    const { t, language } = useTranslation();
    const landlordName = getLandlordName();
    const isRTL = language === 'ar';
    const ink = '#0f172a';
    const muted = '#64748b';

    return (
        <div
            style={{
                direction: isRTL ? 'rtl' : 'ltr',
                fontFamily: isRTL ? 'Cairo, sans-serif' : 'Inter, sans-serif',
                backgroundColor: '#fff',
                color: ink,
                width: '800px',
                minHeight: '1120px',
                display: 'flex',
                flexDirection: 'column',
                boxSizing: 'border-box',
            }}
        >
            {/* Header band */}
            <header style={{ backgroundColor: ink, color: '#fff', padding: '2rem 2.5rem 1.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1.5rem' }}>
                    <div>
                        <h1 style={{ margin: 0, fontSize: '1.9rem', fontWeight: 800, lineHeight: 1.3 }}>{reportTitle}</h1>
                        <p style={{ margin: '0.35rem 0 0', fontSize: '1.05rem', fontWeight: 600, color: '#e2e8f0' }}>{t('printableReport.building')}: {buildingName}</p>
                    </div>
                    <div style={{ textAlign: isRTL ? 'left' : 'right', fontSize: '0.85rem', color: '#cbd5e1', lineHeight: 1.9, whiteSpace: 'nowrap' }}>
                        <div>{t('printableReport.reportDate')}: <span style={{ fontFamily: 'Inter, sans-serif', color: '#fff', fontWeight: 600 }}>{formatDateForUi(new Date(), '', '-')}</span></div>
                        {landlordName && <div>{t('printableReport.landlord')}: <span style={{ color: '#fff', fontWeight: 600 }}>{landlordName}</span></div>}
                    </div>
                </div>
                {subtitle && (
                    <div style={{ marginTop: '1.1rem', display: 'inline-block', padding: '0.35rem 0.9rem', borderRadius: '999px', backgroundColor: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.18)', fontSize: '0.9rem', color: '#f1f5f9' }}>
                        {subtitle}
                    </div>
                )}
            </header>
            <div style={{ height: '4px', background: 'linear-gradient(90deg, #10b981, #0ea5e9, #6366f1)' }} />

            <main style={{ flexGrow: 1, padding: '2rem 2.5rem 0' }}>
                {children}
            </main>

            <footer style={{ margin: '2.5rem 2.5rem 0', padding: '1rem 0 1.75rem', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: muted }}>
                <span>{buildingName}</span>
                <span>{reportTitle}</span>
            </footer>
        </div>
    );
};

export default PrintableReport;
