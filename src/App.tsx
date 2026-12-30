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

  // Super Admin and QB Operations are desktop-first SaaS consoles with their own full-screen layouts.
  if (isAdmin) return <AdminView />;
  if (isOps) return <OpsView />;

  return (
    <MobileShell>
      {!currentUserRole && <LoginScreen />}
      {currentUserRole === 'customer' && <CustomerView />}
      {currentUserRole === 'restaurant' && <RestaurantView />}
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
