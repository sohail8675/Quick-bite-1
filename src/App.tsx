import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { MobileShell } from './components/common/MobileShell';
import { LoginScreen } from './components/auth/LoginScreen';
import { CustomerView } from './components/customer/CustomerView';
import { AdminView } from './components/admin/AdminView';
import { RestaurantView } from './components/restaurant/RestaurantView';

const AppContent: React.FC = () => {
  const { currentUserRole } = useApp();

  return (
    <MobileShell>
      {!currentUserRole && <LoginScreen />}
      {currentUserRole === 'customer' && <CustomerView />}
      {currentUserRole === 'admin' && <AdminView />}
      {currentUserRole === 'restaurant' && <RestaurantView />}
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
