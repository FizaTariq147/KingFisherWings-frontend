import { useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { accountsMenu } from '../../features/chartOfAccounts/config/accountsMenu';
import { filterAccountsMenuTiles } from '../../features/chartOfAccounts/utils/accountsArApVisibility';
import { ModuleMenuShell } from '../../components/widgets/ModuleMenuShell';

export default function AccountsMenuPage() {
  const { user } = useAuth();
  const tiles = useMemo(() => filterAccountsMenuTiles(accountsMenu, user), [user]);

  return <ModuleMenuShell title="accounts" tiles={tiles} />;
}
