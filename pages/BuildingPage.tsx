import React, { useState, useEffect, useMemo, useRef } from 'react';
import { notify } from '../components/Toaster';
import { cleanNumberInput } from '../utils/digits';
import { Bell, CalendarDays, ChartNoAxesCombined, ChevronLeft, ClipboardList, LayoutGrid, Plus, Search, Share2 } from '../components/icons';
import { tr, isEnglish } from '../utils/tr';
import { Icon, EmptyState } from '../components/ui';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal';
import ContractPayments from '../components/ContractPayments';
import { TenantInfoSheet, TenantsListSheet } from '../components/PrintableTenantSheets';
import DatePickerModal from '../components/DatePickerModal';
import { 
  getUpcomingOrOverduePayments, 
  getExpiringContracts, 
  getTenantsByBuilding, 
  getBuildingStats, 
  updateBuildingUnits, 
  verifyPassword, 
  getIncompletePayments,
  terminateContract,
  deleteTenant,
  cleanFlatNo,
  getDisplayFlatNo,
  findTenantForPayment,
  getPaymentsForTenant
} from '../services/dbService';
import { Payment, Tenant } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { parseDate, calculateEndDate, formatDateForDisplay, formatDateForUi, formatDateForInput, formatDateForDisplayPadded, getTodayUtc, isInRenewedContract } from '../utils/dateUtils';
import { useAuth } from '../contexts/AuthContext';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { useSettings } from '../contexts/SettingsContext';

// Colour key for the unit grids.
const UnitLegend: React.FC = () => (
  <div className="flex items-center gap-3 text-[11px] font-bold text-slate-500 dark:text-slate-400">
    <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded tile-lemon ring-1 ring-amber-300/60" />{tr('مشغولة')}</span>
    <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded tile-mint ring-1 ring-emerald-300/60" />{tr('متاحة')}</span>
  </div>
);

// One label/value pair inside a tenant card.
const InfoCell: React.FC<{ label: string; value: React.ReactNode; wide?: boolean }> = ({ label, value, wide }) => (
  <div className={`rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2 ${wide ? 'col-span-2' : ''}`}>
    <dt className="text-[11px] font-bold text-slate-400">{label}</dt>
    <dd className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{value}</dd>
  </div>
);

const BuildingPage: React.FC = () => {
  const { buildingName } = useParams<{ buildingName: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const decodedBuildingName = buildingName ? decodeURIComponent(buildingName) : tr('مبنى غير معروف');
  const { t } = useTranslation();
  const { user } = useAuth();
  const isNative = Capacitor.isNativePlatform();
  const { showDeleteTerminatedTenant } = useSettings();

  const isOwner = user?.role === 'owner';
  const canAddTenants = isOwner || user?.permissions?.canAddTenants;
  const canEditTenants = isOwner || user?.permissions?.canEditTenants;
  const canRenewContracts = isOwner || user?.permissions?.canRenewContracts;
  const canViewPayments = isOwner || user?.permissions?.canViewPayments;
  const canViewHistory = isOwner || user?.permissions?.canViewHistory;
  const canViewAlerts = isOwner || user?.permissions?.canViewAlerts;
  const canViewReports = isOwner || user?.permissions?.canViewReports;
  const canViewExpenses = isOwner || user?.permissions?.canViewExpenses;
  const canViewNotes = isOwner || user?.permissions?.canViewNotes;
  const canViewInquiry = isOwner || user?.permissions?.canViewInquiry;
  const canViewEvents = isOwner || user?.permissions?.canViewEvents;
  const canViewUnits = isOwner || (user?.role === 'worker' ? (user?.permissions?.canViewUnits ?? true) : false);

  // ----- STATS & BUILDING STATE -----
  const [alerts, setAlerts] = useState<Payment[]>([]);
  const [isAlertsModalOpen, setIsAlertsModalOpen] = useState(false);
  const [expiringContracts, setExpiringContracts] = useState<Tenant[]>([]);
  const [isExpiringModalOpen, setIsExpiringModalOpen] = useState(false);
  const [incompletePayments, setIncompletePayments] = useState<Payment[]>([]);
  const [isIncompleteModalOpen, setIsIncompleteModalOpen] = useState(false);
  const [stats, setStats] = useState({ totalUnits: 0, rentedUnits: 0, availableUnits: 0 });
  const [isEditUnitsModalOpen, setIsEditUnitsModalOpen] = useState(false);
  const [isViewUnitsModalOpen, setIsViewUnitsModalOpen] = useState(false);
  const [isPasswordConfirmOpen, setIsPasswordConfirmOpen] = useState(false);
  const [editTotalUnits, setEditTotalUnits] = useState(0);
  const [updatePassword, setUpdatePassword] = useState('');
  const [isFinanceMenuOpen, setIsFinanceMenuOpen] = useState(false);

  // ----- TENANTS STATE -----
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [forceUpdate, setForceUpdate] = useState(0);
  const [filter, setFilter] = useState<'active' | 'inactive' | 'expired' | 'terminated'>('active');
  const [inquiryFilter, setInquiryFilter] = useState<'current' | 'previous'>('current');
  const [isTerminateModalOpen, setIsTerminateModalOpen] = useState(false);
  const [tenantToTerminate, setTenantToTerminate] = useState<Tenant | null>(null);
  const [terminationDate, setTerminationDate] = useState(formatDateForInput(new Date()));

  // ----- OVERDUE WARNING STATE -----
  const [isOverdueWarningOpen, setIsOverdueWarningOpen] = useState(false);
  const [tenantWithOverdue, setTenantWithOverdue] = useState<Tenant | null>(null);
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [expandedTenants, setExpandedTenants] = useState<Set<string>>(new Set());
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyTenant, setHistoryTenant] = useState<Tenant | null>(null);
  const [isSharingAll, setIsSharingAll] = useState(false);

  // ----- CUSTOM DELETE TENANT STATE -----
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [tenantToDelete, setTenantToDelete] = useState<Tenant | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [sharingFlatNo, setSharingFlatNo] = useState<string | null>(null);
  const [isInquiryShareFallbackOpen, setIsInquiryShareFallbackOpen] = useState(false);
  const [inquiryShareableFile, setInquiryShareableFile] = useState<{ blob: Blob; name: string } | null>(null);
  const [inquiryDownloadUrl, setInquiryDownloadUrl] = useState<string | null>(null);

  // Refs for printing
  const printRef = useRef<HTMLDivElement>(null);
  const printListRef = useRef<HTMLDivElement>(null);
  const [tenantToPrint, setTenantToPrint] = useState<Tenant | null>(null);

  useEffect(() => {
    if (isInquiryShareFallbackOpen && inquiryShareableFile) {
      const url = URL.createObjectURL(inquiryShareableFile.blob);
      setInquiryDownloadUrl(url);
      return () => { URL.revokeObjectURL(url); setInquiryDownloadUrl(null); };
    }
  }, [isInquiryShareFallbackOpen, inquiryShareableFile]);

  useEffect(() => {
    if (decodedBuildingName) {
      // Permission check for workers
      if (user && user.role === 'worker' && Array.isArray(user.permissions?.allowedBuildings) && user.permissions.allowedBuildings.length > 0) {
        if (!user.permissions.allowedBuildings.includes(decodedBuildingName)) {
          navigate('/');
          return;
        }
      }
      let buildingTenants = getTenantsByBuilding(decodedBuildingName);
      
      // Filter units based on worker permissions
      // Same rule as usePermissions: an empty list means no restriction; compare unit numbers without the -old- suffix.
      const allowed = user && user.role === 'worker' ? user.permissions?.allowedUnits?.[decodedBuildingName] : undefined;
      if (Array.isArray(allowed) && allowed.length > 0) {
        buildingTenants = buildingTenants.filter(t => allowed.some(u => cleanFlatNo(u) === cleanFlatNo(t.flatNo)));
      }

      setAlerts(getUpcomingOrOverduePayments(decodedBuildingName));
      setExpiringContracts(getExpiringContracts(decodedBuildingName));
      setIncompletePayments(getIncompletePayments(decodedBuildingName));
      setTenants(buildingTenants);
      setStats(getBuildingStats(decodedBuildingName));
    }
  }, [decodedBuildingName, forceUpdate, user, navigate]);

  useEffect(() => {
    if (searchParams.get('inquiry') === 'true') {
      setIsInquiryModalOpen(true);
    }
    const modalType = searchParams.get('modal');
    if (modalType === 'alerts' || modalType === 'expiring') {
      setIsAlertsModalOpen(true);
    }
  }, [searchParams]);

  const handleEditStats = () => {
    setEditTotalUnits(stats.totalUnits);
    setIsEditUnitsModalOpen(true);
  };

  const handleRequestSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editTotalUnits !== stats.totalUnits) {
      setUpdatePassword('');
      setIsPasswordConfirmOpen(true);
    } else {
      setIsEditUnitsModalOpen(false);
    }
  };

  const handleConfirmSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await verifyPassword(updatePassword)) {
      if (decodedBuildingName) {
        updateBuildingUnits(decodedBuildingName, editTotalUnits);
        setStats(getBuildingStats(decodedBuildingName));
        setIsPasswordConfirmOpen(false);
        setIsEditUnitsModalOpen(false);
      }
    } else {
      notify(t('deleteBuildingModal.incorrectPasswordError'));
    }
  };

  const getPaymentStatus = (dueDate: string) => {
    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const due = parseDate(dueDate);
    if (!due) return 'upcoming';

    if (due.getTime() < todayUtc.getTime()) return 'overdue';
    if (due.getTime() === todayUtc.getTime()) return 'dueToday';
    // Due within the next 10 days: shown in amber so it stands out from later payments.
    if (due.getTime() - todayUtc.getTime() <= 10 * 24 * 60 * 60 * 1000) return 'soon';
    return 'upcoming';
  }

  // --- Tenants Logic ---
  const toggleTenantExpansion = (flatNo: string) => {
    setExpandedTenants(prev => {
      const newSet = new Set(prev);
      if (newSet.has(flatNo)) {
        newSet.delete(flatNo);
      } else {
        newSet.add(flatNo);
      }
      return newSet;
    });
  };

  const promptTerminateContract = (tenant: Tenant) => {
    // Check if the tenant has any overdue/unpaid payments
    if (decodedBuildingName) {
      const tenantPayments = getPaymentsForTenant(decodedBuildingName, tenant.flatNo);
      const today = getTodayUtc();
      const hasOverdue = tenantPayments.some(p => !p.isPaid && parseDate(p.dueDate) && parseDate(p.dueDate)!.getTime() <= today.getTime());

      if (hasOverdue) {
        setTenantWithOverdue(tenant);
        setIsOverdueWarningOpen(true);
        return;
      }
    }

    setTenantToTerminate(tenant);
    setTerminationDate(formatDateForInput(new Date()));
    setIsTerminateModalOpen(true);
  };

  const handleContinueTermination = () => {
    if (tenantWithOverdue) {
      setTenantToTerminate(tenantWithOverdue);
      setTerminationDate(formatDateForInput(new Date()));
      setIsOverdueWarningOpen(false);
      setIsTerminateModalOpen(true);
      setTenantWithOverdue(null);
    }
  };

  const handleGoToPayments = () => {
    if (tenantWithOverdue) {
      setIsOverdueWarningOpen(false);
      navigate(`/${buildingName}/tenants/${tenantWithOverdue.flatNo}/payments`);
      setTenantWithOverdue(null);
    }
  };

  const handleCloseWarning = () => {
    setIsOverdueWarningOpen(false);
    setTenantWithOverdue(null);
  };

  const handleConfirmTermination = () => {
    if (tenantToTerminate && terminationDate) {
      const startDate = parseDate(tenantToTerminate.startDate);
      const termDate = parseDate(terminationDate);
      if (startDate && termDate && termDate < startDate) {
        notify(t('tenantsPage.terminationDateError'));
        return;
      }
      terminateContract(decodedBuildingName, tenantToTerminate.flatNo, terminationDate);
      setForceUpdate(f => f + 1);
      setIsTerminateModalOpen(false);
      setTenantToTerminate(null);
    }
  };

  const handleRenew = (tenant: Tenant) => {
    navigate(`/${buildingName}/tenants/renew/${tenant.flatNo}`);
  };

  const handleDeleteTenant = (tenant: Tenant) => {
    setTenantToDelete(tenant);
    setDeletePassword('');
    setDeleteError('');
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteTenant = async () => {
    if (!tenantToDelete) return;
    if (await verifyPassword(deletePassword)) {
      deleteTenant(tenantToDelete.building, tenantToDelete.flatNo);
      setTenants(getTenantsByBuilding(decodedBuildingName));
      setIsDeleteModalOpen(false);
      setTenantToDelete(null);
    } else {
      setDeleteError(tr('الرقم السري غير صحيح! يرجى المحاولة مرة أخرى.'));
    }
  };

  const generateAndSharePdf = async (element: HTMLElement, fileName: string) => {
    try {
      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      // Split tall content across as many A4 pages as needed instead of cutting it off.
      const pageHeight = pdf.internal.pageSize.getHeight();
      let heightLeft = pdfHeight;
      let position = 0;
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;
      while (heightLeft > 1) {
        position -= pageHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;
      }

      const pdfBlob = pdf.output('blob');

      // Native platform (Android/iOS)
      if (isNative) {
        try {
          const pdfBase64 = pdf.output('datauristring');
          const savedFile = await Filesystem.writeFile({
            path: fileName,
            data: pdfBase64.split(',')[1],
            directory: Directory.Cache,
          });
          await Share.share({
            title: t('tenantsPage.inquiryTitle'),
            url: savedFile.uri,
            dialogTitle: t('tenantsPage.shareDialogTitle'),
          });
          return;
        } catch (err) {
          console.error('Native share failed:', err);
        }
      }

      // Web: try navigator.share with file
      const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });
      if (navigator.share) {
        try {
          await navigator.share({ files: [pdfFile], title: t('tenantsPage.inquiryTitle') });
          return;
        } catch (err: any) {
          if (err.name === 'AbortError') return;
          console.error('Web share failed, using download fallback:', err);
        }
      }

      // Fallback: show download modal
      setInquiryShareableFile({ blob: pdfBlob, name: fileName });
      setIsInquiryShareFallbackOpen(true);
    } catch (error) {
      console.error('Error generating PDF:', error);
    }
  };

  const handleShare = async (tenant: Tenant) => {
    setSharingFlatNo(tenant.flatNo.toString());
    setTenantToPrint(tenant);
    setTimeout(async () => {
      if (printRef.current) {
        await generateAndSharePdf(printRef.current, `tenant_${tenant.flatNo}.pdf`);
        setTenantToPrint(null);
      }
      setSharingFlatNo(null);
    }, 10);
  };

  const formatPaymentsDisplay = (t: Tenant): string => {
    const count = Number(t.paymentsCount) || 1;
    if (count === 12) return tr('شهري');
    if (t.paymentFrequency === 'monthly') return `${tr('شهري')} (${count})`;
    if (t.paymentFrequency === 'quarterly') return `${tr('ربع سنوي')} (${count})`;
    if (t.paymentFrequency === 'semi-annual') return `${tr('نصف سنوي')} (${count})`;
    if (t.paymentFrequency === 'annual') return `${tr('سنوي')} (${count})`;
    if (count === 1) return tr('دفعة واحدة');
    if (count === 2) return tr('دفعتان');
    if (count <= 10) return `${count} ${tr('دفعات')}`;
    return `${count} ${tr('دفعة')}`;
  };

  const currentTenantsList = useMemo(() => {
    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    return tenants.filter(t => {
      if (t.terminationDate) return false;
      const effectiveEndDate = parseDate(calculateEndDate(t.startDate, Number(t.duration), t.durationUnit));
      return effectiveEndDate ? effectiveEndDate.getTime() >= todayUtc.getTime() : true;
    });
  }, [tenants]);

  const previousTenantsList = useMemo(() => {
    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    return tenants.filter(t => {
      if (t.terminationDate) return true;
      const effectiveEndDate = parseDate(calculateEndDate(t.startDate, Number(t.duration), t.durationUnit));
      return effectiveEndDate ? effectiveEndDate.getTime() < todayUtc.getTime() : false;
    });
  }, [tenants]);

  const inquiryTenants = inquiryFilter === 'current' ? currentTenantsList : previousTenantsList;

  const handleShareAll = async () => {
    setIsSharingAll(true);
    if (printListRef.current) {
      const fileName = inquiryFilter === 'current'
        ? `current_tenants_${decodedBuildingName}.pdf`
        : `previous_tenants_${decodedBuildingName}.pdf`;
      await generateAndSharePdf(printListRef.current, fileName);
    }
    setIsSharingAll(false);
  };

  // For a tenant renewed early: when the current (old) contract ends and when the renewed one starts.
  const getEarlyRenewal = (tenant: Tenant): { oldEnd: string; newStart: string } | null => {
    const today = getTodayUtc();
    const start = parseDate(tenant.startDate);
    if (!start || start.getTime() <= today.getTime() || tenant.terminationDate) return null;
    if (!isInRenewedContract(tenant, today)) return null;
    const previous = tenant.history![tenant.history!.length - 1];
    const oldEnd = previous.terminationDate || calculateEndDate(previous.startDate, Number(previous.duration), previous.durationUnit);
    return { oldEnd, newStart: tenant.startDate };
  };

  const filteredTenants = useMemo(() => {
    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

    return tenants.filter(tenant => {
      const effectiveEndDateString = tenant.terminationDate || calculateEndDate(tenant.startDate, Number(tenant.duration), tenant.durationUnit);
      const effectiveEndDate = parseDate(effectiveEndDateString);
      const startDate = parseDate(tenant.startDate);

      if (!effectiveEndDate || !startDate) return false;

      const hasBeenTerminated = !!tenant.terminationDate;

      let isActive;
      if (hasBeenTerminated) {
        isActive = effectiveEndDate.getTime() > todayUtc.getTime();
      } else {
        isActive = effectiveEndDate.getTime() >= todayUtc.getTime();
      }

      // A contract renewed before the old one ended starts later but the tenant is still current:
      // list them under both active and inactive (the card says why).
      const startsLater = startDate.getTime() > todayUtc.getTime();
      const isFuture = startsLater && !isInRenewedContract(tenant, todayUtc);
      const isPast = !isActive && !isFuture;

      if (filter === 'active') return isActive && !isFuture && !hasBeenTerminated;
      if (filter === 'inactive') return startsLater && !hasBeenTerminated;
      if (filter === 'expired') return isPast && !hasBeenTerminated;
      if (filter === 'terminated') return hasBeenTerminated;
      return false;
    });
  }, [tenants, filter]);

  const getNoTenantsMessage = () => {
    switch (filter) {
      case 'active': return t('tenantsPage.noActiveTenants');
      case 'inactive': return t('tenantsPage.noInactiveTenants');
      case 'expired': return t('tenantsPage.noExpiredTenants');
      case 'terminated': return t('tenantsPage.noTerminatedTenants');
    }
  };

  const totalAlertsCount = 
    (canViewAlerts ? alerts.length : 0) + 
    (canViewAlerts ? expiringContracts.length : 0) + 
    (canViewAlerts ? incompletePayments.length : 0);

  return (
    <div className="min-h-screen bg-transparent pb-28 font-sans text-slate-800 dark:text-slate-200">
      
      {/* Custom Top Header with Filters */}
      <header className="topbar mb-5 animate-fade-in">
        <div className="flex items-center justify-between px-4 py-3">
          {/* Right side: Name and Back */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/')}
              className="icon-btn bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800"
              title={tr('رجوع')}
            >
              <ChevronLeft className="w-5 h-5 rtl:rotate-180 transform" aria-hidden="true" />
            </button>
            <h1 className="font-display text-xl md:text-2xl font-bold text-slate-950 dark:text-white truncate max-w-[150px] md:max-w-[300px]">
              {decodedBuildingName}
            </h1>
          </div>

          {/* Left side: Add Tenant and Alerts */}
          <div className="flex items-center gap-2">
            {canViewAlerts && (
              <button
                onClick={() => setIsAlertsModalOpen(true)}
                aria-label={tr('التنبيهات')}
                className="icon-btn relative bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800"
              >
                <Bell className="w-5 h-5" aria-hidden="true" />
                {totalAlertsCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center border-2 border-white dark:border-slate-800 shadow-sm animate-pulse">
                    {totalAlertsCount}
                  </span>
                )}
              </button>
            )}

            {canAddTenants && (
              <button
                onClick={() => navigate(`/${buildingName}/tenants/add`)}
                className="btn-primary h-10 px-4 py-0 rounded-full gap-1.5"
                title={tr('إضافة مستأجر')}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span className="text-sm font-bold">{tr('إضافة')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Filters (Directly under Building Name) */}
        <div className="px-4 pb-3">
          <div className="segmented w-full grid grid-cols-4">
            {(['active', 'inactive', 'expired', 'terminated'] as const).map((filterType) => (
              <button
                key={filterType}
                onClick={() => setFilter(filterType)}
                aria-pressed={filter === filterType}
                className="transition-all duration-300 !whitespace-normal leading-tight !px-1.5 text-center"
              >
                {t(`tenantsPage.filter${filterType.charAt(0).toUpperCase() + filterType.slice(1)}`)}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Content Area (Tenants List) */}
      <div className="px-4 max-w-7xl mx-auto">

        {/* Building at a glance */}
        {(canViewUnits || canViewAlerts) && (
          <section aria-label={tr('ملخص المبنى')} className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 stagger">
            {canViewUnits && (
              <div className="brand-hero col-span-2 rounded-[1.75rem] p-4 text-white flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-white/70">{tr('الوحدات المؤجرة')}</p>
                  <p className="font-display text-4xl font-bold mt-1">{stats.rentedUnits}<span className="text-lg text-white/50"> / {stats.totalUnits}</span></p>
                </div>
                <div className="flex-1 max-w-[9rem]">
                  <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                    <div className="h-full rounded-full bg-white transition-all duration-700 ease-out-expo" style={{ width: `${stats.totalUnits > 0 ? Math.min(100, Math.round((stats.rentedUnits / stats.totalUnits) * 100)) : 0}%` }} />
                  </div>
                  <p className="text-[11px] font-bold text-white/70 mt-1.5 text-left">{stats.totalUnits > 0 ? Math.min(100, Math.round((stats.rentedUnits / stats.totalUnits) * 100)) : 0}%</p>
                </div>
              </div>
            )}
            {canViewUnits && (
              <div className="tile-mint rounded-[1.75rem] p-4">
                <p className="text-xs font-bold opacity-75">{tr('شاغرة')}</p>
                <p className="font-display text-3xl font-bold mt-1">{stats.availableUnits}</p>
              </div>
            )}
            {canViewAlerts && (
              <button onClick={() => setIsAlertsModalOpen(true)} className="tile-peach rounded-[1.75rem] p-4 text-start card-hover">
                <p className="text-xs font-bold opacity-75">{tr('تنبيهات')}</p>
                <p className="font-display text-3xl font-bold mt-1">{totalAlertsCount}</p>
              </button>
            )}
          </section>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
          {filteredTenants.length > 0 ? filteredTenants.map(tenant => {
            const isContractActive = tenant.startDate && tenant.duration > 0 && !tenant.terminationDate;
            const effectiveEndDate = tenant.terminationDate || calculateEndDate(tenant.startDate, Number(tenant.duration), tenant.durationUnit);
            const isExpanded = expandedTenants.has(tenant.flatNo);

            return (
              <div
                key={tenant.flatNo}
                className={`relative overflow-hidden bg-white dark:bg-slate-900 p-4 rounded-[1.75rem] border flex flex-col transition-all duration-300 ease-out-expo cursor-pointer select-none hover:shadow-lift hover:-translate-y-0.5 ${isExpanded ? 'border-slate-950 dark:border-white shadow-lift' : 'border-slate-200/80 dark:border-slate-800'}`}
                onDoubleClick={() => toggleTenantExpansion(tenant.flatNo)}
              >
                <div className="flex-grow">
                  <div className="flex justify-between items-start gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`flex-none h-12 w-12 rounded-2xl flex items-center justify-center font-display text-lg font-bold ${['tile-lilac', 'tile-mint', 'tile-peach', 'tile-sky', 'tile-lemon'][(tenant.name || '').length % 5]}`}>
                        {(tenant.name || '?').trim().charAt(0)}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-slate-950 dark:text-white truncate">{tenant.name}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-bold mt-0.5">{t('tenantsPage.flatNo')}: {getDisplayFlatNo(tenant)}</p>
                        {(() => {
                          const renewal = getEarlyRenewal(tenant);
                          if (!renewal) return null;
                          return filter === 'inactive' ? (
                            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full tile-mint px-2.5 py-1 text-[11px] font-bold">
                              <Icon name="checkCircle" className="w-3.5 h-3.5" />
                              {tr('عنده عقد نشط حالياً حتى')} <span className="font-inter">{formatDateForUi(renewal.oldEnd, '', '-')}</span>
                            </p>
                          ) : (
                            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full tile-lilac px-2.5 py-1 text-[11px] font-bold">
                              <Icon name="calendar" className="w-3.5 h-3.5" />
                              {tr('عقد مجدد يبدأ')} <span className="font-inter">{formatDateForUi(renewal.newStart, '', '-')}</span>
                            </p>
                          );
                        })()}
                        {!isExpanded && <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">{t('tenantsPage.doubleTapHint')}</p>}
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="flex-none text-xs text-slate-500 text-left bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full font-bold">
                        {tenant.contractNo && <p>{t('tenantsPage.contractNo')}: {tenant.contractNo}</p>}
                      </div>
                    )}
                  </div>

                  {isExpanded && (
                    <>
                      <div className="border-t border-slate-100 dark:border-slate-700 my-3"></div>
                      <div className="space-y-1.5 text-sm">
                        <p><span className="text-slate-500 dark:text-slate-400">{t('tenantsPage.phone')}:</span> <span className="font-semibold">{tenant.phone}</span></p>
                        {tenant.city && <p><span className="text-slate-500 dark:text-slate-400">{t('tenantForm.city')}:</span> <span className="font-semibold">{tenant.city}</span></p>}
                        {tenant.district && <p><span className="text-slate-500 dark:text-slate-400">{t('tenantForm.district')}:</span> <span className="font-semibold">{tenant.district}</span></p>}
                        <p><span className="text-slate-500 dark:text-slate-400">{t('tenantsPage.nationality')}:</span> <span className="font-semibold">{tenant.nationality}</span></p>
                        {tenant.startDate ? (
                          <>
                            <p><span className="text-slate-500 dark:text-slate-400">{t('tenantsPage.amount')}:</span> <span className="font-bold text-green-600 dark:text-green-400">{tenant.amount.toFixed(2)}</span></p>
                            {tenant.electricityMeterNumber && (
                              <p><span className="text-slate-500 dark:text-slate-400">{t('tenantForm.electricityMeterNumber')}:</span> <span className="font-semibold">{tenant.electricityMeterNumber}</span></p>
                            )}
                            <p><span className="text-slate-500 dark:text-slate-400">{t('tenantsPage.startDate')}:</span> <span className="font-semibold">{formatDateForUi(tenant.startDate, 'N/A', '-')}</span></p>
                            {tenant.terminationDate && (
                              <p><span className="text-red-500 dark:text-red-400">{t('tenantsPage.terminationDateLabelCard')}:</span> <span className="font-bold text-red-600 dark:text-red-400">{formatDateForUi(tenant.terminationDate, 'N/A', '-')}</span></p>
                            )}
                            <p><span className="text-slate-500 dark:text-slate-400">{t('tenantsPage.endDate')}:</span> <span className="font-semibold">{formatDateForUi(effectiveEndDate, 'N/A', '-')}</span></p>
                          </>
                        ) : (
                          <p className="font-semibold text-amber-600 dark:text-amber-400">{t('tenantsPage.noActiveContract')}</p>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {isExpanded && (
                  <>
                    <div className="border-t border-slate-100 dark:border-slate-700 my-3"></div>
                    <div className="flex justify-end gap-2 flex-wrap">
                      {canViewPayments && (
                        <button onClick={(e) => { e.stopPropagation(); navigate(`/${buildingName}/tenants/${tenant.flatNo}/payments`); }} className="bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-300 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/50">
                          {t('tenantsPage.payments')}
                        </button>
                      )}
                      {!tenant.terminationDate && (
                        <button onClick={(e) => { e.stopPropagation(); handleRenew(tenant); }} className="bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:border-blue-800 dark:text-blue-300 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50">
                          {t('tenantsPage.renew')}
                        </button>
                      )}
                      {
                        (filter === 'active' || filter === 'inactive') && canEditTenants && (
                          <button onClick={(e) => { e.stopPropagation(); navigate(`/${buildingName}/tenants/edit/${tenant.flatNo}`); }} className="bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/30 dark:border-amber-800 dark:text-amber-300 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-amber-100 dark:hover:bg-amber-900/50">
                            {t('tenantsPage.edit')}
                          </button>
                        )
                      }
                      {
                        isContractActive && isOwner && (
                          <button onClick={(e) => { e.stopPropagation(); promptTerminateContract(tenant); }} className="bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-100 dark:hover:bg-red-900/50">
                            {t('tenantsPage.terminateContract')}
                          </button>
                        )
                      }
                      {
                        tenant.terminationDate && isOwner && showDeleteTerminatedTenant && (
                          <button onClick={(e) => { e.stopPropagation(); handleDeleteTenant(tenant); }} className="bg-red-600 text-white border border-red-700 dark:bg-red-700 dark:border-red-800 dark:text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-700 dark:hover:bg-red-600 shadow-sm shadow-red-500/20">
                            {tr('حذف نهائي')}
                          </button>
                        )
                      }
                      <button onClick={(e) => { e.stopPropagation(); setHistoryTenant(tenant); setIsHistoryModalOpen(true); }} className="bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-900/30 dark:border-purple-800 dark:text-purple-300 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-purple-100 dark:hover:bg-purple-900/50">
                        {t('tenantsPage.previousContracts')}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )
          }) : (
            <div className="col-span-1 md:col-span-2 lg:col-span-3 text-center p-10 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/40">
              <p className="text-slate-500 dark:text-slate-400 font-medium">{getNoTenantsMessage()}</p>
            </div>
          )}
        </div>
      </div>

      {/* --- Fixed Bottom Navigation Bar --- */}
      <div className="fixed bottom-3 inset-x-3 sm:inset-x-0 sm:mx-auto sm:max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 pb-safe shadow-lift z-50 rounded-full animate-slide-up">
        <div className="flex justify-between items-center h-16 max-w-md mx-auto px-2 relative">
          
          {(canViewReports || canViewExpenses) && (
            <button onClick={() => setIsFinanceMenuOpen(true)} className="flex-1 flex flex-col items-center justify-center h-full text-slate-500 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white transition-colors group relative">
              <ChartNoAxesCombined className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" aria-hidden="true" />
              <span className="text-[10px] font-bold">{tr('المالية')}</span>
            </button>
          )}

          {canViewInquiry && (
            <button onClick={() => setIsInquiryModalOpen(true)} className="flex-1 flex flex-col items-center justify-center h-full text-slate-500 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white transition-colors group relative">
              <Search className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" aria-hidden="true" />
              <span className="text-[10px] font-bold">{tr('الاستعلام')}</span>
            </button>
          )}

          {canViewEvents && (
            <button onClick={() => navigate(`/${buildingName}/events`)} className="flex-1 flex flex-col items-center justify-center h-full text-slate-500 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white transition-colors group relative">
              <ClipboardList className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" aria-hidden="true" />
              <span className="text-[10px] font-bold">{tr('الأحداث')}</span>
            </button>
          )}



          {canViewUnits && (
            <button
              onClick={isOwner ? handleEditStats : () => setIsViewUnitsModalOpen(true)}
              className={`flex-1 flex flex-col items-center justify-center h-full text-slate-500 transition-colors group relative hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer`}
            >
              <LayoutGrid className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" aria-hidden="true" />
              <span className="text-[10px] font-bold">{tr('الوحدات')}</span>
              <span className="absolute top-1 ml-6 bg-slate-950 dark:bg-white dark:text-slate-950 text-white text-[9px] font-extrabold px-1.5 rounded-full shadow-sm">{stats.totalUnits}</span>
            </button>
          )}

        </div>
      </div>

      {/* --- Modals --- */}
      
      {/* Finance Menu Modal */}
      <Modal
        isOpen={isFinanceMenuOpen}
        onClose={() => setIsFinanceMenuOpen(false)}
        title={tr('المالية والمزيد')}
      >
        <div className="space-y-3 pb-2">
          {canViewReports && (
            <Link to={`/${buildingName}/rentals`} className="card-hover flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl hover:bg-white dark:hover:bg-slate-700/70 border border-slate-200/70 dark:border-slate-700">
              <div className="flex-none p-3 rounded-2xl bg-sand-100 dark:bg-sand-900/40 text-sand-700 dark:text-sand-300">
                <Icon name="chart" className="w-6 h-6" />
              </div>
              <span className="flex-1 font-bold text-slate-800 dark:text-slate-100 text-base">{tr('تقارير الإيجارات')}</span>
            </Link>
          )}
          {canViewExpenses && (
            <Link to={`/${buildingName}/expenses`} className="card-hover flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl hover:bg-white dark:hover:bg-slate-700/70 border border-slate-200/70 dark:border-slate-700">
              <div className="flex-none p-3 rounded-2xl bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-300">
                <Icon name="receipt" className="w-6 h-6" />
              </div>
              <span className="flex-1 font-bold text-slate-800 dark:text-slate-100 text-base">{tr('المصروفات')}</span>
            </Link>
          )}
          {canViewExpenses && (
            <Link to={`/${buildingName}/deposits`} className="card-hover flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl hover:bg-white dark:hover:bg-slate-700/70 border border-slate-200/70 dark:border-slate-700">
              <div className="flex-none p-3 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                <Icon name="cash" className="w-6 h-6" />
              </div>
              <span className="flex-1 font-bold text-slate-800 dark:text-slate-100 text-base">{tr('الإيداعات')}</span>
            </Link>
          )}
          <Link to={`/${buildingName}/notes`} className="card-hover flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl hover:bg-white dark:hover:bg-slate-700/70 border border-slate-200/70 dark:border-slate-700">
            <div className="flex-none p-3 rounded-2xl bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
              <Icon name="note" className="w-6 h-6" />
            </div>
            <span className="flex-1 font-bold text-slate-800 dark:text-slate-100 text-base">{tr('الملاحظات')}</span>
          </Link>
        </div>
      </Modal>

      {/* Combined Alerts Modal */}
      <Modal
        isOpen={isAlertsModalOpen}
        onClose={() => setIsAlertsModalOpen(false)}
        title={t('buildingPage.alertsModalTitle')}
      >
        <div className="max-h-[60vh] overflow-y-auto pr-1">
          {totalAlertsCount === 0 ? (
            <EmptyState icon="bell" text={t('buildingPage.noAlerts')} />
          ) : (
            <div className="space-y-6">
              
              {canViewAlerts && alerts.length > 0 && (
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-500 dark:text-slate-400 mb-2.5 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                    {tr('الدفعات المستحقة والمستقبلية')}
                  </h3>
                  <ul className="space-y-3 stagger">
                    {alerts.map(p => {
                      const status = getPaymentStatus(p.dueDate);
                      const tenant = findTenantForPayment(tenants, p.tenantFlatNo);
                      const tenantName = tenant ? tenant.name : t('buildingPage.unknownTenant');
                      const displayFlat = tenant ? getDisplayFlatNo(tenant) : cleanFlatNo(p.tenantFlatNo);

                      let statusColor = 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200';
                      let itemBg = 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800';

                      if (status === 'overdue') {
                        statusColor = 'bg-red-600 text-white';
                        itemBg = 'bg-red-50/70 dark:bg-red-950/30 border border-red-200/70 dark:border-red-900/40';
                      } else if (status === 'dueToday') {
                        statusColor = 'bg-orange-500 text-white';
                        itemBg = 'tile-peach border border-transparent';
                      } else if (status === 'soon') {
                        statusColor = 'bg-amber-400 text-amber-950';
                        itemBg = 'bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/40';
                      }

                      return (
                        <li
                          key={p.id}
                          className={`p-4 rounded-[1.4rem] cursor-pointer card-hover ${itemBg}`}
                          onClick={() => {
                            navigate(`/${buildingName}/tenants/${p.tenantFlatNo}/payments?from=alerts`);
                            setIsAlertsModalOpen(false);
                          }}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-bold text-slate-800 dark:text-slate-100 block">{tenantName}</span>
                              <span className="text-xs text-slate-500 font-medium">{t('buildingPage.flat')} {displayFlat}</span>
                            </div>
                            <span className={`flex-none text-xs font-bold px-2.5 py-1 rounded-full ${statusColor}`}>
                              {p.paidAmount && p.paidAmount > 0 
                                ? (status === 'overdue' ? t('buildingPage.partialOverdue') : status === 'dueToday' ? t('buildingPage.partialDueToday') : t('buildingPage.partialUpcoming'))
                                : (status === 'overdue' ? t('buildingPage.overdue') : status === 'dueToday' ? t('buildingPage.dueToday') : t('buildingPage.upcoming'))}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-2.5 flex items-center gap-1.5">
                            <CalendarDays className="w-4 h-4" aria-hidden="true" />
                            {t('buildingPage.paymentDueOn')} <span dir="ltr" className="font-inter">{formatDateForDisplayPadded(p.dueDate, '', '/')}</span>
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {canViewAlerts && expiringContracts.length > 0 && (
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-500 dark:text-slate-400 mb-2.5 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    {tr('عقود منتهية وقاربت على الانتهاء')}
                  </h3>
                  <ul className="space-y-3 stagger">
                    {expiringContracts.map(tenant => {
                      const endDate = parseDate(calculateEndDate(tenant.startDate, Number(tenant.duration), tenant.durationUnit));
                      const today = getTodayUtc();
                      const diffTime = endDate ? endDate.getTime() - today.getTime() : 0;
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                      return (
                        <li
                          key={tenant.flatNo}
                          className="p-4 rounded-[1.4rem] tile-lilac flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                        >
                          <div>
                            <span className="font-bold text-slate-800 dark:text-slate-100 block">{tenant.name}</span>
                            <span className="text-xs text-slate-500 font-medium">{t('buildingPage.flat')} {getDisplayFlatNo(tenant)}</span>
                            <p className="text-sm font-bold mt-2">
                              {t('buildingPage.daysRemaining').replace('{days}', String(diffDays))}
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              navigate(`/${buildingName}/tenants/renew/${tenant.flatNo}?from=expiring`);
                              setIsAlertsModalOpen(false);
                            }}
                            className="btn-primary px-4 py-2 rounded-full text-sm w-full sm:w-auto"
                          >
                            {t('buildingPage.renewContractPrompt')}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {canViewAlerts && incompletePayments.length > 0 && (
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-500 dark:text-slate-400 mb-2.5 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-pink-500"></span>
                    {tr('دفعات ناقصة')}
                  </h3>
                  <ul className="space-y-3 stagger">
                    {incompletePayments.map(p => {
                      const tenant = findTenantForPayment(tenants, p.tenantFlatNo);
                      const tenantName = tenant ? tenant.name : t('buildingPage.unknownTenant');
                      const displayFlat = tenant ? getDisplayFlatNo(tenant) : cleanFlatNo(p.tenantFlatNo);
                      const remainingAmount = p.amount - (p.paidAmount || 0);

                      return (
                        <li
                          key={p.id}
                          className="p-4 rounded-[1.4rem] cursor-pointer card-hover bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
                          onClick={() => {
                            navigate(`/${buildingName}/tenants/${p.tenantFlatNo}/payments`);
                            setIsAlertsModalOpen(false);
                          }}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-bold text-slate-800 dark:text-slate-100 block">{tenantName}</span>
                              <span className="text-xs text-slate-500 font-medium">{t('buildingPage.flat')} {displayFlat}</span>
                            </div>
                            <span className="flex-none text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                              {tr('الإجمالي:')} {p.amount}
                            </span>
                          </div>
                          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                             <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                               <CalendarDays className="w-4 h-4" aria-hidden="true" />
                               <span dir="ltr" className="font-inter">{formatDateForDisplayPadded(p.dueDate, '', '/')}</span>
                             </p>
                             <div className="flex items-center gap-3 text-xs font-bold bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-full">
                               <span className="text-emerald-600 dark:text-emerald-400 text-[11px] md:text-xs">{tr('المدفوع:')} {p.paidAmount}</span>
                               <span className="w-px h-4 bg-slate-300 dark:bg-slate-500"></span>
                               <span className="text-pink-600 dark:text-pink-400 text-[11px] md:text-xs">{tr('المتبقي:')} {remainingAmount}</span>
                             </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

            </div>
          )}
        </div>
      </Modal>

      {/* Edit Units Modal */}
      <Modal
        isOpen={isEditUnitsModalOpen}
        onClose={() => setIsEditUnitsModalOpen(false)}
        title={t('buildingPage.updateUnitsModalTitle')}
      >
        <form onSubmit={handleRequestSave}>
          <div className="space-y-4">
            <div>
              <label htmlFor="totalUnits" className="field-label">{t('buildingPage.totalUnitsLabel')}</label>
              <input
                type="text" inputMode="numeric" dir="ltr"
                id="totalUnits"
                min="0"
                value={editTotalUnits}
                onChange={e => setEditTotalUnits(Number(cleanNumberInput(e.target.value)))}
                className="w-full text-center px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-slate-900 font-bold text-lg dark:focus:border-slate-300"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5"><label className="field-label mb-0">{t('buildingPage.availableUnitsNumbers')}</label><UnitLegend /></div>
              <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-2xl max-h-[34vh] overflow-y-auto border border-slate-200 dark:border-slate-800">
                {stats.availableUnits > 0 ? (
                  <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                    {(() => {
                      const occupiedUnits = new Set(tenants.map(t => {
                        const startDate = parseDate(t.startDate);
                        const endDate = t.terminationDate
                          ? parseDate(t.terminationDate)
                          : parseDate(calculateEndDate(t.startDate, Number(t.duration), t.durationUnit));
                        const today = getTodayUtc();
                        if (startDate && endDate && (t.terminationDate ? endDate.getTime() > today.getTime() : endDate.getTime() >= today.getTime())) {
                          return t.flatNo;
                        }
                        return null;
                      }).filter(Boolean));

                      const units = [];
                      for (let i = 1; i <= Math.max(stats.totalUnits, editTotalUnits); i++) {
                        units.push(i);
                      }

                      return units.map(unit => {
                        const isOccupied = occupiedUnits.has(String(unit));
                        return (
                          <span
                            key={unit}
                            className={`h-11 flex items-center justify-center rounded-xl text-sm font-bold ${isOccupied
                              ? 'tile-lemon ring-1 ring-amber-300/60 dark:ring-amber-500/30'
                              : 'tile-mint ring-1 ring-emerald-300/60 dark:ring-emerald-500/30'
                              }`}
                            title={isOccupied ? t('buildingPage.occupied') : t('buildingPage.available')}
                          >
                            {unit}
                          </span>
                        );
                      });
                    })()}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 text-center py-4">{t('buildingPage.noUnits')}</p>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button type="button" onClick={() => setIsEditUnitsModalOpen(false)} className="btn-soft px-5 py-2.5">{t('addBuildingModal.cancel')}</button>
              <button type="submit" className="btn-primary px-6 py-2.5">{t('buildingPage.saveUpdate')}</button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Worker Read-Only Units View Modal */}
      <Modal
        isOpen={isViewUnitsModalOpen}
        onClose={() => setIsViewUnitsModalOpen(false)}
        title={tr('الوحدات')}
      >
        <div className="space-y-4">
          {/* Stats Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="brand-hero rounded-2xl p-3 text-center text-white">
              <p className="font-display text-2xl font-bold">{stats.totalUnits}</p>
              <p className="text-[11px] font-bold text-white/70 mt-0.5">{tr('إجمالي')}</p>
            </div>
            <div className="tile-lemon rounded-2xl p-3 text-center">
              <p className="font-display text-2xl font-bold">{stats.rentedUnits}</p>
              <p className="text-[11px] font-bold opacity-75 mt-0.5">{tr('مشغولة')}</p>
            </div>
            <div className="tile-mint rounded-2xl p-3 text-center">
              <p className="font-display text-2xl font-bold">{stats.availableUnits}</p>
              <p className="text-[11px] font-bold opacity-75 mt-0.5">{tr('متاحة')}</p>
            </div>
          </div>

          {/* Units Grid */}
          {stats.totalUnits > 0 ? (
            <div>
              <div className="flex items-center justify-between mb-1.5"><p className="field-label mb-0">{tr('خريطة الوحدات')}</p><UnitLegend /></div>
              <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-2xl max-h-[35vh] overflow-y-auto border border-slate-200 dark:border-slate-800">
                <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                  {(() => {
                    const occupiedUnits = new Set(tenants.map(t => {
                      const startDate = parseDate(t.startDate);
                      const endDate = t.terminationDate
                        ? parseDate(t.terminationDate)
                        : parseDate(calculateEndDate(t.startDate, Number(t.duration), t.durationUnit));
                      const today = getTodayUtc();
                      if (startDate && endDate && (t.terminationDate ? endDate.getTime() > today.getTime() : endDate.getTime() >= today.getTime())) return t.flatNo;
                      return null;
                    }).filter(Boolean));

                    return Array.from({ length: stats.totalUnits }, (_, i) => i + 1).map(unit => {
                      const isOccupied = occupiedUnits.has(String(unit));
                      return (
                        <span
                          key={unit}
                          className={`h-11 flex items-center justify-center rounded-xl text-sm font-bold ${
                            isOccupied
                              ? 'tile-lemon ring-1 ring-amber-300/60 dark:ring-amber-500/30'
                              : 'tile-mint ring-1 ring-emerald-300/60 dark:ring-emerald-500/30'
                          }`}
                          title={isOccupied ? tr('مشغولة') : tr('متاحة')}
                        >
                          {unit}
                        </span>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 text-center py-4">{tr('لا توجد وحدات مسجلة')}</p>
          )}
        </div>
      </Modal>

      {/* Password Confirm Modal for Units */}
      <Modal
        isOpen={isPasswordConfirmOpen}
        onClose={() => setIsPasswordConfirmOpen(false)}
        title={t('buildingPage.updateUnitsModalTitle')}
      >
        <form onSubmit={handleConfirmSave}>
          <div className="space-y-4">
            <p className="text-slate-700 dark:text-slate-300 text-center mb-4 font-medium">
              {t('buildingPage.secretCode')}
            </p>
            <div>
              <input
                type="password"
                value={updatePassword}
                onChange={e => setUpdatePassword(e.target.value)}
                required
                placeholder={t('buildingPage.secretCode')}
                className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-red-500/15 focus:border-red-500"
              />
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <button type="button" onClick={() => setIsPasswordConfirmOpen(false)} className="btn-soft px-5 py-2.5">{t('addBuildingModal.cancel')}</button>
              <button type="submit" className="btn-primary px-6 py-2.5">{t('addBuildingModal.save')}</button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Inquiry Modal */}
      <Modal
        isOpen={isInquiryModalOpen}
        onClose={() => {
          setIsInquiryModalOpen(false);
          if (searchParams.get('inquiry') === 'true') {
             navigate(`/${buildingName}`);
          }
        }}
        title={t('tenantsPage.inquiryTitle')}
      >
        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          <div className="segmented w-full grid grid-cols-2 mb-1">
            <button
              onClick={() => setInquiryFilter('current')}
              aria-pressed={inquiryFilter === 'current'}
              className="text-center transition-all duration-200"
            >
              {tr('المستأجرون الحاليون')}
            </button>
            <button
              onClick={() => setInquiryFilter('previous')}
              aria-pressed={inquiryFilter === 'previous'}
              className="text-center transition-all duration-200"
            >
              {tr('المستأجرون السابقون')}
            </button>
          </div>

          {inquiryTenants.map(tenant => {
            const effectiveEndDate = tenant.terminationDate || calculateEndDate(tenant.startDate, Number(tenant.duration), tenant.durationUnit);
            const paymentCount = Number(tenant.paymentsCount) || 1;
            return (
              <div key={tenant.flatNo} className="rounded-[1.4rem] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <div className="flex justify-between items-center gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex-none h-11 min-w-11 px-2 rounded-2xl tile-lilac flex items-center justify-center font-display text-base font-bold">{getDisplayFlatNo(tenant)}</span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-slate-400">{tr('المستأجر')}</p>
                      <h4 className="font-display text-base font-bold text-slate-950 dark:text-white truncate">{tenant.name}</h4>
                    </div>
                  </div>
                  {isOwner && <button
                    onClick={() => handleShare(tenant)}
                    disabled={sharingFlatNo === tenant.flatNo}
                    className="flex-none icon-btn bg-slate-100 dark:bg-slate-800"
                    title={tr('مشاركة تفاصيل المستأجر')}
                  >
                    {sharingFlatNo === tenant.flatNo ? (
                      <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    ) : (
                      <Share2 className="w-5 h-5" aria-hidden="true" />
                    )}
                  </button>}
                </div>
                <dl className="grid grid-cols-2 gap-2">
                  <InfoCell label={t('tenantsPage.amount')} value={<span className="font-inter">{tenant.amount.toFixed(2)}</span>} />
                  <InfoCell label={tr('قيمة الدفعة الواحدة')} value={<span className="font-inter">{(tenant.amount / paymentCount).toFixed(2)}</span>} />
                  <InfoCell label={tr('عدد الدفعات')} value={formatPaymentsDisplay(tenant)} />
                  <InfoCell label={t('tenantsPage.endDate')} value={<span className="font-inter">{formatDateForUi(effectiveEndDate, 'N/A', '-')}</span>} />
                  <InfoCell label={t('tenantsPage.phone')} value={<span className="font-inter" style={{ direction: 'ltr' }}>{tenant.phone}</span>} wide />
                </dl>
              </div>
            );
          })}
          {inquiryTenants.length === 0 && (
            <p className="text-center text-slate-500 py-6">{t('tenantsPage.noTenantsFound')}</p>
          )}
          <div className="flex justify-center mt-6 pt-4 border-t border-slate-100 dark:border-slate-700">
            {isOwner && <button
              type="button"
              onClick={handleShareAll}
              disabled={isSharingAll}
              className={`bg-slate-950 dark:bg-white dark:text-slate-950 text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-all flex items-center gap-2 ${isSharingAll ? 'opacity-70 cursor-wait scale-95' : 'hover:scale-105'}`}
            >
              {isSharingAll ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {t('share.processing')}
                </>
              ) : (
                <>
                  <Share2 className="w-5 h-5" aria-hidden="true" />
                  {t('tenantsPage.shareAll')}
                </>
              )}
            </button>}
          </div>
        </div>
      </Modal>

      {/* Inquiry PDF Share Fallback Modal */}
      <Modal
        isOpen={isInquiryShareFallbackOpen}
        onClose={() => setIsInquiryShareFallbackOpen(false)}
        title={tr('تنزيل ملف PDF')}
      >
        <div className="text-center space-y-4">
          <p className="text-slate-700 dark:text-slate-300">{tr('الملف جاهز للتنزيل')}</p>
          {inquiryDownloadUrl && inquiryShareableFile && (
            <a
              href={inquiryDownloadUrl}
              download={inquiryShareableFile.name}
              onClick={() => setTimeout(() => setIsInquiryShareFallbackOpen(false), 300)}
              className="inline-block w-full bg-slate-950 dark:bg-white dark:text-slate-950 text-white px-6 py-3 rounded-xl shadow-soft hover:bg-slate-800 dark:hover:bg-slate-200 hover:shadow-lg transition-all duration-300 mt-4 font-bold"
            >
              <span className="inline-flex items-center gap-2"><Icon name="download" className="w-5 h-5" /> {tr('تنزيل PDF')}</span>
            </a>
          )}
        </div>
      </Modal>

      {/* History Modal */}
      <Modal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        title={t('tenantsPage.previousContracts')}
      >
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          {historyTenant && historyTenant.history && historyTenant.history.length > 0 ? (
            historyTenant.history.slice().reverse().map((contract, index) => (
              <div key={index} className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-200 dark:border-slate-600 shadow-sm">
                <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-3 pb-2 border-b border-slate-200 dark:border-slate-600">
                  {t('tenantForm.contractLabel')} {historyTenant.history!.length - index}
                </h4>
                <div className="grid grid-cols-2 gap-3 text-sm text-slate-600 dark:text-slate-300">
                  <p><span className="font-semibold text-slate-800 dark:text-slate-200">{t('tenantsPage.startDate')}:</span> {formatDateForUi(contract.startDate, 'N/A', '-')}</p>
                  <p><span className="font-semibold text-slate-800 dark:text-slate-200">{t('tenantsPage.endDate')}:</span> {formatDateForUi(calculateEndDate(contract.startDate, Number(contract.duration), contract.durationUnit), 'N/A', '-')}</p>
                  <p><span className="font-semibold text-slate-800 dark:text-slate-200">{t('tenantsPage.amount')}:</span> <span className="font-bold text-green-600">{contract.amount.toFixed(2)}</span></p>
                  {contract.terminationDate && (
                    <p className="col-span-2"><span className="font-semibold text-red-600">{t('tenantsPage.terminationDateLabelCard')}:</span> {formatDateForUi(contract.terminationDate, 'N/A', '-')}</p>
                  )}
                </div>
                <ContractPayments tenant={historyTenant} contractIndex={historyTenant.history!.length - 1 - index} />
              </div>
            ))
          ) : (
            <p className="text-center text-slate-500 py-6">{t('tenantsPage.noExpiredTenants')}</p>
          )}
        </div>
      </Modal>

      {/* Overdue Warning Modal */}
      <Modal
        isOpen={isOverdueWarningOpen}
        onClose={handleCloseWarning}
        title={tr('تنبيه: دفعات متأخرة معلقة')}
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 bg-amber-50 dark:bg-amber-950/20 p-4 rounded-2xl border border-amber-200/50 dark:border-amber-900/30">
            <span className="flex-none flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300"><Icon name="warning" className="w-6 h-6" /></span>
            <div>
              <h4 className="font-bold text-amber-800 dark:text-amber-400 text-sm">{tr('المستأجر لديه مبالغ متأخرة!')}</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {tr('المستأجر')} <strong className="text-slate-900 dark:text-slate-100">{tenantWithOverdue?.name}</strong> {tr('لديه دفعة أو أكثر مستحقة لم يتم دفعها بعد.')}
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {tr('يرجى تحديد الإجراء المناسب. يمكنك المتابعة في فسخ العقد مباشرة، أو الانتقال لصفحة الدفعات لتحصيل المبالغ المستحقة أولاً، أو التراجع والعودة.')}
          </p>
          <div className="flex gap-2 pt-2">
            <button
              onClick={handleContinueTermination}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl shadow-soft transition-colors text-xs"
            >
              {tr('متابعة')}
            </button>
            <button
              onClick={handleGoToPayments}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl shadow-soft transition-colors text-xs"
            >
              {tr('دفع')}
            </button>
            <button
              onClick={handleCloseWarning}
              className="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 py-2.5 rounded-xl font-bold transition-colors text-xs"
            >
              {tr('عودة')}
            </button>
          </div>
        </div>
      </Modal>

      {/* Terminate Modal */}
      <Modal
        isOpen={isTerminateModalOpen}
        onClose={() => setIsTerminateModalOpen(false)}
        title={t('tenantsPage.terminateModalTitle')}
      >
        <div className="space-y-4">
          <p className="text-slate-700 dark:text-slate-300">
            {t('tenantsPage.terminateModalMessage').replace('{tenantName}', tenantToTerminate?.name || '')}
          </p>
          <div>
            <label htmlFor="terminationDate" className="block mb-2 font-semibold text-slate-700 dark:text-slate-300">
              {t('tenantsPage.terminationDateLabel')}
            </label>
            <div className="relative" style={{ direction: 'ltr' }}>
              <div className="absolute inset-y-0 start-0 flex items-center ps-4 pointer-events-none z-10">
                <CalendarDays className="w-5 h-5 text-slate-400" aria-hidden="true" />
              </div>
              <div
                onClick={() => setShowDatePicker(true)}
                className="w-full px-4 py-3 text-left ps-12 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-200 cursor-pointer font-bold"
                style={{ fontFamily: 'Inter, sans-serif' }}
              >
                {formatDateForDisplayPadded(terminationDate, '', '/')}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button type="button" onClick={() => setIsTerminateModalOpen(false)} className="bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 px-5 py-2.5 rounded-xl font-bold">{t('addBuildingModal.cancel')}</button>
            <button type="button" onClick={handleConfirmTermination} className="bg-red-600 text-white px-5 py-2.5 rounded-xl shadow-soft font-bold">{t('tenantsPage.terminateContract')}</button>
          </div>
        </div>
      </Modal>

      {/* Custom Delete Tenant Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title={tr('تأكيد الحذف النهائي')}
      >
        <div className="space-y-4">
          <p className="text-slate-700 dark:text-slate-300 font-medium">
            {tr('هل أنت متأكد من الحذف النهائي للمستأجر')} <strong className="text-red-600">{tenantToDelete?.name}</strong> {tr('من الوحدة')} <strong className="text-slate-900 dark:text-slate-100">{getDisplayFlatNo(tenantToDelete)}</strong>؟
          </p>
          <p className="text-xs text-red-500 bg-red-50 dark:bg-red-950/20 p-2.5 rounded-lg border border-red-100 dark:border-red-950/30">
            {tr('⚠️ هذا الإجراء لا يمكن التراجع عنه وسيحذف جميع الدفعات والبيانات المرتبطة بهذا المستأجر نهائياً.')}
          </p>
          <div>
            <label className="block mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              {tr('الرجاء إدخال الرقم السري للمالك لتأكيد الحذف:')}
            </label>
            <input
              type="password"
              placeholder="••••"
              value={deletePassword}
              onChange={(e) => {
                setDeletePassword(e.target.value);
                setDeleteError('');
              }}
              className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-4 focus:ring-red-500 text-sm"
              onKeyDown={(e) => {
                if (e.key === 'Enter') confirmDeleteTenant();
              }}
            />
          </div>
          {deleteError && (
            <div className="text-xs text-red-600 dark:text-red-400 bg-red-100/50 dark:bg-red-900/20 p-2 rounded-lg text-center font-bold">
              {deleteError}
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setIsDeleteModalOpen(false)}
              className="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 py-2.5 rounded-xl font-bold transition-colors text-sm"
            >
              {tr('تراجع')}
            </button>
            <button
              onClick={confirmDeleteTenant}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-xl font-bold transition-colors shadow-soft shadow-red-500/10 text-sm"
            >
              {tr('حذف نهائي')}
            </button>
          </div>
        </div>
      </Modal>

      {/* Date Picker Modal */}
      <DatePickerModal
        isOpen={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={(date) => {
          setTerminationDate(formatDateForInput(date));
        }}
        initialDate={parseDate(terminationDate) || undefined}
      />

      {/* Hidden Print Areas */}
      <div style={{ position: 'absolute', top: '-9999px', left: '-9999px' }}>
        {tenantToPrint && (
          <div ref={printRef} style={{ width: '800px' }}>
            <TenantInfoSheet tenant={tenantToPrint} paymentsLabel={formatPaymentsDisplay(tenantToPrint)} />
          </div>
        )}
        <div ref={printListRef} style={{ width: '800px' }}>
          <TenantsListSheet
            buildingName={decodedBuildingName}
            title={inquiryFilter === 'current' ? tr('استعلام المستأجرين الحاليين') : tr('استعلام المستأجرين السابقين')}
            tenants={inquiryTenants}
            paymentsLabel={formatPaymentsDisplay}
          />
        </div>
      </div>

    </div>
  );
};

export default BuildingPage;
