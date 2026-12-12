import { useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { accountsMenu } from '../../features/chartOfAccounts/config/accountsMenu';
import { filterAccountsMenuTiles } from '../../features/chartOfAccounts/utils/accountsArApVisibility';
import { ModuleMenuShell } from '../../components/widgets/ModuleMenuShell';

export default function AccountsMenuPage() {
  const { user } = useAuth();
  const tiles = useMemo(() => filterAccountsMenuTiles(accountsMenu, user), [user]);

  if (tiles.length === 0) {
    return (
      <div className="space-y-2 p-6">
        <h2 className="text-lg font-semibold text-[var(--fresa-header-text,#0A2942)]">
          Accounts
        </h2>
        <p className="text-sm text-[var(--color-neutral-500)]">
          No Accounts tiles for your access. For Vendor (AP) only, ask Tenant Admin to enable
          purchase invoices or cost (and optionally AR/AP aging). Chart of Accounts and vouchers
          need separate GL permissions.
        </p>
      </div>
    );
  }

  return <ModuleMenuShell title="accounts" tiles={tiles} />;
}
