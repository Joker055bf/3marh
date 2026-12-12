import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Tenant } from '../types';
import { tr } from '../utils/tr';

// Button under a previous contract that opens its payments on the payments page.
const ContractPayments: React.FC<{ tenant: Tenant; contractIndex: number }> = ({ tenant, contractIndex }) => {
    const navigate = useNavigate();
    return (
        <button
            type="button"
            onClick={() => navigate(`/${encodeURIComponent(tenant.building)}/tenants/${encodeURIComponent(tenant.flatNo)}/payments?contract=${contractIndex}`)}
            className="mt-3 w-full rounded-xl px-3 py-2 text-sm font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
        >
            {tr('دفعات العقد')}
        </button>
    );
};

export default ContractPayments;
