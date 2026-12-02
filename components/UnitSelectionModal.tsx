import React from 'react';
import { useTranslation } from '../hooks/useTranslation';

interface UnitSelectionModalProps {
    isOpen: boolean;
    onClose: () => void;
    availableUnits: string[];
    selectedUnit: string;
    onSelect: (unit: string) => void;
    title: string;
}

const UnitSelectionModal: React.FC<UnitSelectionModalProps> = ({
    isOpen,
    onClose,
    availableUnits,
    selectedUnit,
    onSelect,
    title,
}) => {
    const { t } = useTranslation();

    if (!isOpen) return null;

    return (
        <div className="modal-backdrop fixed inset-0 bg-slate-950/45 backdrop-blur-[6px] flex items-center justify-center p-4 z-50">
            <div
                className="modal-panel bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 w-full max-w-[320px] rounded-[1.5rem] shadow-2xl ring-1 ring-slate-900/5 dark:ring-white/10 overflow-hidden"
                role="dialog"
                aria-modal="true"
            >
                {/* Header */}
                <div className="p-4 border-b border-slate-100 dark:border-slate-800">
                    <h3 className="font-display text-base font-semibold text-center">{title}</h3>
                </div>

                {/* List */}
                <div className="max-h-[60vh] overflow-y-auto">
                    {availableUnits.map((unit) => (
                        <label
                            key={unit}
                            className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer last:border-0 transition-colors"
                            onClick={() => {
                                onSelect(unit);
                                onClose();
                            }}
                        >
                            <span className="text-base font-bold">{unit}</span>
                            <div className="relative flex items-center">
                                <input
                                    type="radio"
                                    name="unit_selection"
                                    checked={selectedUnit === unit}
                                    onChange={() => { }} // Handled by label click
                                    className="peer h-5 w-5 appearance-none rounded-full border-2 border-slate-300 dark:border-slate-600 bg-transparent checked:border-blue-600 checked:bg-transparent"
                                />
                                <div className="pointer-events-none absolute inset-0 flex items-center justify-center peer-checked:after:block peer-checked:after:h-2.5 peer-checked:after:w-2.5 peer-checked:after:rounded-full peer-checked:after:bg-blue-600"></div>
                            </div>

                        </label>
                    ))}
                    {availableUnits.length === 0 && (
                        <div className="p-4 text-center text-slate-400">
                            {t('buildingPage.noAvailableUnits')}
                        </div>
                    )}
                </div>

                {/* Footer (Cancel) - Optional, mimicking Android dialog behavior typically allows click-outside or specific cancel, 
                   but usually selecting an item closes it. I'll add a cancel anyway or rely on click-outside wrapper?
                   I'll add a click handling on the wrapper to close.
                */}
            </div>
            {/* Overlay click to close */}
            <div className="fixed inset-0 -z-10" onClick={onClose}></div>
        </div>
    );
};

export default UnitSelectionModal;
