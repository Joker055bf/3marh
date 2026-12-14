import React, { useState, useEffect } from 'react';
import { notify } from '../components/Toaster';
import { Icon, EmptyState } from '../components/ui';
import { useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import Header from '../components/Header';
import Modal from '../components/Modal';
import AccessDenied from '../components/AccessDenied';
import { getNotes, addNote, deleteNote } from '../services/dbService';
import { Note } from '../types';
import { useTranslation } from '../hooks/useTranslation';
import { usePermissions } from '../hooks/usePermissions';

const NotesPage: React.FC = () => {
    const { buildingName } = useParams<{ buildingName: string }>();
    const decodedBuildingName = buildingName ? decodeURIComponent(buildingName) : '';
    const { t } = useTranslation();
    const { isOwner, can, canAccessBuilding } = usePermissions();
    const canViewNotes = can('canViewNotes');

    const [notes, setNotes] = useState<Note[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newNote, setNewNote] = useState({ note: '' });
    const [forceUpdate, setForceUpdate] = useState(0);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);

    useEffect(() => {
        setNotes(getNotes(decodedBuildingName));
    }, [decodedBuildingName, forceUpdate]);

    const handleAddNote = () => {
        if (!newNote.note.trim()) {
            notify(t('notesPage.fillAllFields'));
            return;
        }
        addNote({ building: decodedBuildingName, ...newNote });
        setIsModalOpen(false);
        setNewNote({ note: '' });
        setForceUpdate(f => f + 1);
    };

    const promptDelete = (note: Note) => {
        setNoteToDelete(note);
        setIsDeleteModalOpen(true);
    };

    const handleConfirmDelete = () => {
        if (noteToDelete) {
            deleteNote(noteToDelete.id);
            setIsDeleteModalOpen(false);
            setNoteToDelete(null);
            setForceUpdate(f => f + 1);
        }
    };

    if (!canViewNotes || !canAccessBuilding(decodedBuildingName)) {
        return (
            <Layout>
                <Header title={`${t('notesPage.title')} - ${decodedBuildingName}`} showBackButton backTo={`/${buildingName}`} />
                <AccessDenied backTo={`/${buildingName}`} />
            </Layout>
        );
    }

    return (
        <Layout>
            <Header title={`${t('notesPage.title')} - ${decodedBuildingName}`} showBackButton backTo={`/${buildingName}`} />

            <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                    {t('notesPage.title')} {notes.length > 0 && <span className="text-slate-400 font-medium">({notes.length})</span>}
                </h2>
                {isOwner && (
                    <button onClick={() => setIsModalOpen(true)} className="btn-primary h-10 px-4 py-0 rounded-full text-sm">
                        <Icon name="plus" className="w-5 h-5" />
                        {t('notesPage.addNew')}
                    </button>
                )}
            </div>

            {notes.length > 0 ? (
                <div className="grid sm:grid-cols-2 gap-3 stagger">
                    {notes.map((note, index) => (
                        <div key={note.id} className={`${['tile-lemon', 'tile-lilac', 'tile-mint', 'tile-sky', 'tile-peach'][index % 5]} rounded-[1.5rem] p-4 flex flex-col gap-3 min-h-[7rem]`}>
                            <div className="flex items-start gap-3">
                                <span className="flex-none h-9 w-9 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center">
                                    <Icon name="note" className="w-[18px] h-[18px]" />
                                </span>
                                <p className="flex-1 text-sm font-medium leading-relaxed whitespace-pre-wrap text-slate-900 dark:text-slate-100 pt-1.5">{note.note}</p>
                            </div>
                            {isOwner && (
                                <div className="mt-auto flex justify-end">
                                    <button
                                        onClick={() => promptDelete(note)}
                                        aria-label={t('notesPage.delete')}
                                        title={t('notesPage.delete')}
                                        className="h-9 w-9 rounded-full bg-white/60 dark:bg-white/10 text-red-600 dark:text-red-300 hover:bg-white flex items-center justify-center"
                                    >
                                        <Icon name="trash" className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <EmptyState icon="note" text={t('notesPage.noNotes')}>
                    {isOwner && (
                        <button onClick={() => setIsModalOpen(true)} className="btn-primary mt-5 rounded-full text-sm">
                            <Icon name="plus" className="w-5 h-5" />
                            {t('notesPage.addNew')}
                        </button>
                    )}
                </EmptyState>
            )}

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={t('notesPage.addModalTitle')}>
                <div className="space-y-4">
                    <div>
                        <label className="field-label">{t('notesPage.note')}</label>
                        <textarea value={newNote.note} onChange={e => setNewNote(p => ({ ...p, note: e.target.value }))} className="field" rows={4}></textarea>
                    </div>
                    <div className="flex justify-end gap-4">
                        <button onClick={() => setIsModalOpen(false)} className="btn-soft px-5 py-2.5 rounded-xl">{t('notesPage.cancel')}</button>
                        <button onClick={handleAddNote} className="btn-primary px-5 py-2.5 rounded-xl">{t('notesPage.add')}</button>
                    </div>
                </div>
            </Modal>

            <Modal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                title={t('notesPage.deleteModalTitle')}
            >
                <div className="space-y-4">
                    <p className="text-slate-700 dark:text-slate-300">
                        {t('notesPage.deleteModalMessage')}
                    </p>
                    {noteToDelete && (
                        <div className="bg-slate-100 dark:bg-slate-700 p-3 rounded-lg text-slate-900 dark:text-slate-200">
                            <p className="whitespace-pre-wrap">{noteToDelete.note}</p>
                        </div>
                    )}
                    <div className="flex justify-end gap-4">
                        <button
                            type="button"
                            onClick={() => setIsDeleteModalOpen(false)}
                            className="btn-soft px-5 py-2.5 rounded-xl"
                        >
                            {t('notesPage.cancel')}
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirmDelete}
                            className="btn px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-sm"
                        >
                            {t('notesPage.delete')}
                        </button>
                    </div>
                </div>
            </Modal>
        </Layout>
    );
};

export default NotesPage;