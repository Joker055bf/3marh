import React, { useState, useEffect } from 'react';
import { tr } from '../utils/tr';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import SettingsModal, { View as SettingsView } from '../components/SettingsModal';
import Modal from '../components/Modal';
import SetupModal from '../components/SetupModal';
import { useTranslation } from '../hooks/useTranslation';
import { Capacitor } from '@capacitor/core';
import { useAuth } from '../contexts/AuthContext';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';

import { getBuildings, addBuilding, deleteBuilding, isSetupComplete, verifyPassword } from '../services/dbService';
import { Icon, EmptyState } from '../components/ui';
import { Building } from '../types';

const BuildingIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-9 h-9 text-white">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
  </svg>
);

const SettingsIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path fillRule="evenodd" d="M11.828 2.25c-.916 0-1.699.663-1.85 1.567l-.091.549a.798.798 0 01-.517.608 7.45 7.45 0 00-.478.198.798.798 0 01-.796-.064l-.453-.324a1.875 1.875 0 00-2.416.2l-.043.044a1.875 1.875 0 00-.2 2.416l.324.453a.798.798 0 01.064.796 7.448 7.448 0 00-.198.478.798.798 0 01-.608.517l-.55.09c-.903.152-1.566.934-1.566 1.85v.064c0 .916.663 1.698 1.566 1.85l.55.09c.281.047.508.25.608.517.06.162.127.321.198.478a.798.798 0 01-.064.796l-.324.453a1.875 1.875 0 00.2 2.416l.043.044a1.875 1.875 0 002.416.2l.453-.324a.798.798 0 01.796-.064c.157.071.316.137.478.198a.798.798 0 01.517.608l.092.549c.15.903.932 1.566 1.849 1.566h.064c.917 0 1.699-.663 1.85-1.566l.091-.549a.798.798 0 01.517-.608 7.52 7.52 0 00.478-.198.798.798 0 01.796.064l.453.324a1.875 1.875 0 002.416-.2l.043-.044a1.875 1.875 0 00.2-2.416l-.324-.453a.798.798 0 01-.064-.796c.071-.157.137-.316.198-.478a.798.798 0 01.608-.517l.55-.09c.903-.152 1.566-.934 1.566-1.85v-.064c0-.916-.663-1.698-1.566-1.85l-.55-.09a.798.798 0 01-.608-.517 7.493 7.493 0 00-.198-.478.798.798 0 01.064-.796l.324-.453a1.875 1.875 0 00-.2-2.416l-.043-.044a1.875 1.875 0 00-2.416-.2l-.453.324a.798.798 0 01-.796.064 7.462 7.462 0 00-.478-.198.798.798 0 01-.517-.608l-.091-.549a1.874 1.874 0 00-1.85-1.567h-.064zM12 15.75a3.75 3.75 0 100-7.5 3.75 3.75 0 000 7.5z" clipRule="evenodd" />
  </svg>
);

const PlusIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
  </svg>
);

const DeleteIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
  </svg>
);



const MainPage: React.FC = () => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsInitialView, setSettingsInitialView] = useState<SettingsView>();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [buildingToDelete, setBuildingToDelete] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [newBuildingName, setNewBuildingName] = useState('');
  const [newTotalUnits, setNewTotalUnits] = useState('');
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);

  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {
    if (isNative && !isSetupComplete()) {
      setIsSetupModalOpen(true);
      setIsLoading(false);
    } else {
      let allBuildings = getBuildings();
      // Filter buildings based on worker permissions
      if (user && user.role === 'worker' && Array.isArray(user.permissions?.allowedBuildings) && user.permissions.allowedBuildings.length > 0) {
        allBuildings = allBuildings.filter(b => 
          user.permissions!.allowedBuildings!.includes(b.name)
        );
      }
      setBuildings(allBuildings);
      
      // Artificial delay to show skeleton if it's too fast (optional, but good for "feel")
      const timer = setTimeout(() => setIsLoading(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isNative, user]);

  const handleSetupComplete = () => {
    setIsSetupModalOpen(false);
    let allBuildings = getBuildings();
    if (user && user.role === 'worker' && Array.isArray(user.permissions?.allowedBuildings) && user.permissions.allowedBuildings.length > 0) {
      allBuildings = allBuildings.filter(b => user.permissions!.allowedBuildings!.includes(b.name));
    }
    setBuildings(allBuildings);
  };

  const handleAddBuilding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBuildingName.trim()) return;
    try {
      addBuilding(newBuildingName.trim(), Number(newTotalUnits));
      setBuildings(getBuildings());
      setNewBuildingName('');
      setNewTotalUnits('');
      setIsAddModalOpen(false);
    } catch (error: any) {
      if (error.message === 'DUPLICATE_BUILDING_NAME') {
        alert(t('addBuildingModal.duplicateError'));
      }
    }
  };

  const handleDeleteBuilding = (name: string) => {
    setBuildingToDelete(name);
    setIsDeleteModalOpen(true);
    setDeletePassword('');
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await verifyPassword(deletePassword)) {
      if (buildingToDelete) {
        deleteBuilding(buildingToDelete);
        setBuildings(getBuildings());
      }
      setIsDeleteModalOpen(false);
      setBuildingToDelete(null);
    } else {
      alert(t('deleteBuildingModal.incorrectPasswordError'));
    }
  };

  const displayName = user ? (user.role === 'worker' ? (user.workerName || user.username) : (user.username || tr('المالك'))) : tr('المالك');
  const greeting = new Date().getHours() < 12 ? tr('صباح الخير') : tr('مساء الخير');

  const openForgotPassword = () => {
    setIsDeleteModalOpen(false);
    setSettingsInitialView('forgotPassword_email');
    setIsSettingsOpen(true);
  }

  return (
    <Layout>
      {isNative && <SetupModal isOpen={isSetupModalOpen} onComplete={handleSetupComplete} />}

      {!isSetupModalOpen && (
        <div className="pt-2 pb-4">

          {/* Greeting bar */}
          <header className="flex items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex-none h-12 w-12 rounded-full tile-lilac flex items-center justify-center font-display text-lg font-bold">
                {displayName.charAt(0)}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">{greeting}</p>
                <h1 className="font-display text-xl font-bold text-slate-950 dark:text-white truncate">{displayName}</h1>
              </div>
            </div>
            <div className="flex-none flex items-center gap-2">
              {(!user || user?.role === 'owner') && (
                <button
                  onClick={() => navigate('/worker-management')}
                  aria-label={tr('العمال')}
                  title={tr('العمال')}
                  className="icon-btn bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800"
                >
                  <Icon name="users" className="w-5 h-5" />
                </button>
              )}
              <button
                onClick={() => setIsSettingsOpen(true)}
                aria-label={tr('الإعدادات')}
                className="icon-btn bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800"
              >
                <Icon name="cog" className="w-5 h-5" />
              </button>
              <button
                onClick={logout}
                aria-label={t('auth.logout')}
                title={t('auth.logout')}
                className="flex items-center justify-center gap-1.5 h-10 min-w-10 rounded-full px-3 sm:px-3.5 text-sm font-bold text-red-600 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
              >
                <Icon name="logout" className="w-[18px] h-[18px]" />
                <span className="hidden sm:inline">{t('auth.logout')}</span>
              </button>
            </div>
          </header>

          {/* Buildings */}
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white whitespace-nowrap">{tr('عقاراتك')} {!isLoading && buildings.length > 0 && <span className="text-slate-400 font-medium">({buildings.length})</span>}</h2>
            {(!user || user?.role === 'owner') && (
              <button onClick={() => setIsAddModalOpen(true)} className="btn-primary h-10 px-4 py-0 rounded-full text-sm whitespace-nowrap">
                <PlusIcon />
                {t('mainPage.addBuilding')}
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="grid md:grid-cols-2 gap-3">
              {[1, 2].map(i => <div key={i} className="h-[4.5rem] skeleton rounded-[1.75rem]" />)}
            </div>
          ) : buildings.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-3 stagger">
              {buildings.map((building, index) => {
                const tones = ['tile-lilac', 'tile-mint', 'tile-peach', 'tile-sky', 'tile-lemon'];
                return (
                  <div key={building.name} className="group relative">
                    <Link
                      to={`/${encodeURIComponent(building.name)}`}
                      className="surface card-hover flex items-center gap-3 p-3 pe-4"
                    >
                      <span className={`flex-none h-12 w-12 rounded-2xl flex items-center justify-center ${tones[index % tones.length]}`}>
                        <Icon name="building" className="w-6 h-6" />
                      </span>
                      <p className="flex-1 min-w-0 font-display text-lg font-bold text-slate-950 dark:text-white truncate">{building.name}</p>
                      <span className="flex-none h-9 w-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 group-hover:bg-slate-950 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-slate-950 transition-colors">
                        <Icon name="chevron" className="w-4 h-4 ltr:rotate-180" />
                      </span>
                    </Link>
                    {(!user || user?.role === 'owner') && (
                      <button
                        onClick={() => handleDeleteBuilding(building.name)}
                        className="absolute -top-2 -end-2 h-8 w-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-red-500 hover:bg-red-600 hover:text-white hover:border-red-600 flex items-center justify-center shadow-soft opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity duration-200"
                        aria-label={t('mainPage.deleteBuilding')}
                      >
                        <Icon name="trash" className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState icon="building" text={t('mainPage.noBuildings')}>
              {(!user || user?.role === 'owner') && (
                <button onClick={() => setIsAddModalOpen(true)} className="btn-primary mt-5 rounded-full">
                  <PlusIcon />
                  {t('mainPage.addBuilding')}
                </button>
              )}
            </EmptyState>
          )}

          <footer className="mt-10 text-center text-xs font-medium">
            <span className="text-slate-400 dark:text-slate-500">{tr('تطوير وبرمجة:')} </span>
            <span className="text-slate-700 dark:text-slate-300 font-bold">JokeR_β</span>
            <span className="text-slate-300 dark:text-slate-700 mx-2">·</span>
            <Link to="/contact" className="text-slate-400 hover:text-slate-900 dark:text-slate-500 dark:hover:text-white">{tr('تواصل معنا')}</Link>
          </footer>
          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => {
              setIsSettingsOpen(false);
              setSettingsInitialView(undefined);
            }}
            initialView={settingsInitialView}
          />

          <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title={t('addBuildingModal.title')}>
            <form onSubmit={handleAddBuilding}>
              <div className="space-y-4">
                <div>
                  <label htmlFor="buildingName" className="field-label">{t('addBuildingModal.nameLabel')}</label>
                  <input
                    type="text"
                    id="buildingName"
                    value={newBuildingName}
                    onChange={e => setNewBuildingName(e.target.value)}
                    required
                    className="field" />
                </div>
                <div>
                  <label htmlFor="totalUnits" className="field-label">{t('buildingPage.totalUnitsLabel')}</label>
                  <input
                    type="number"
                    id="totalUnits"
                    min="0"
                    value={newTotalUnits}
                    onChange={e => setNewTotalUnits(e.target.value)}
                    required
                    className="field"
                  />
                </div>
                <div className="flex justify-end gap-4">
                  <button type="button" onClick={() => setIsAddModalOpen(false)} className="btn-soft px-5 py-2.5 rounded-xl">{t('addBuildingModal.cancel')}</button>
                  <button type="submit" className="btn-primary px-5 py-2.5 rounded-xl">{t('addBuildingModal.save')}</button>
                </div>
              </div>
            </form>
          </Modal>

          <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title={t('deleteBuildingModal.title')}>
            <form onSubmit={handleConfirmDelete}>
              <div className="space-y-4">
                <p className="text-slate-700 dark:text-slate-300">
                  {t('deleteBuildingModal.confirmMessage').replace('{buildingName}', buildingToDelete || '')}
                </p>
                <div>
                  <label htmlFor="deletePassword" className="field-label">{t('deleteBuildingModal.passwordLabel')}</label>
                  <input
                    type="password"
                    id="deletePassword"
                    value={deletePassword}
                    onChange={e => setDeletePassword(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-4 focus:ring-red-500 focus:border-red-500"
                  />
                </div>
                <div className="text-sm">
                  <button type="button" onClick={openForgotPassword} className="font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300">
                    {t('deleteBuildingModal.forgotPassword')}
                  </button>
                </div>
                <div className="flex justify-end gap-4">
                  <button type="button" onClick={() => setIsDeleteModalOpen(false)} className="btn-soft px-5 py-2.5 rounded-xl">{t('deleteBuildingModal.cancelButton')}</button>
                  <button type="submit" className="btn px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-sm">{t('deleteBuildingModal.confirmButton')}</button>
                </div>
              </div>
            </form>
          </Modal>
        </div>
      )}
    </Layout>
  );
};

export default MainPage;
