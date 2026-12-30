import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { MobileShell } from './components/common/MobileShell';
import { LoginScreen } from './components/auth/LoginScreen';
import { CustomerView } from './components/customer/CustomerView';
import { AdminView } from './components/admin/AdminView';
import { RestaurantView } from './components/restaurant/RestaurantView';
import { OpsView } from './components/ops/OpsView';

const AppContent: React.FC = () => {
  const { currentUserRole, isAdmin, isOps } = useApp();

  // Super Admin is a desktop-first SaaS control center with its own full-screen layout.
  if (isAdmin) return <AdminView />;

  return (
    <MobileShell>
      {!currentUserRole && <LoginScreen />}
      {currentUserRole === 'customer' && <CustomerView />}
      {currentUserRole === 'restaurant' && <RestaurantView />}
      {isOps && <OpsView />}
      {/* Fail closed if a staff role is present without a valid staff session */}
      {(currentUserRole === 'admin' || currentUserRole === 'ops') && !isAdmin && !isOps && <LoginScreen />}
    </MobileShell>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
