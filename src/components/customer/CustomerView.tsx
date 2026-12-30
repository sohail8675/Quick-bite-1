import React, { useEffect, useState } from 'react';
import {
  Building2,
  Bus,
  ChevronDown,
  LogOut,
  Receipt,
  ShoppingBag,
  Sparkles,
  User,
  Utensils,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getRouteService } from '../../data/services';
import type { BusServiceType, MenuItem } from '../../types';
import { CartPanel } from './CartPanel';
import {
  CheckoutModal,
  CompanySwitchModal,
  OrderDetailsModal,
  OrderSuccessModal,
  ProductDetailsModal,
} from './CustomerModals';
import { MenuPage } from './MenuPage';
import { OrdersPage } from './OrdersPage';
import { ProfilePage } from './ProfilePage';
import { TransportPage } from './TransportPage';
import type { CustomerTab, MenuItemWithRestaurant } from './customerTypes';
import { Drawer, Toast, cx } from './customerUI';

const NAV_ITEMS: Array<{ id: CustomerTab; label: string; icon: typeof Utensils }> = [
  { id: 'order', label: 'Menu', icon: Utensils },
  { id: 'routes', label: 'Transport', icon: Bus },
  { id: 'orders', label: 'Orders', icon: Receipt },
  { id: 'profile', label: 'Profile', icon: User },
];

const PAGE_TITLES: Record<CustomerTab, string> = {
  order: 'Discover',
  routes: 'Transport',
  orders: 'My orders',
  profile: 'Profile',
};

export const CustomerView: React.FC = () => {
  const {
    currentCustomer,
    companies,
    routes,
    orders,
    cart,
    addToCart,
    updateCartQuantity,
    placeOrder,
    logout,
    customerActiveTab,
    setCustomerActiveTab,
    switchCustomerCompany,
  } = useApp();

  const [selectedService, setSelectedService] = useState<BusServiceType>(() => {
    const assignedRoute = routes.find((route) => route.id === currentCustomer?.assignedRouteId);
    return getRouteService(assignedRoute);
  });
  const [selectedRouteId, setSelectedRouteId] = useState(() => {
    const assignedRoute = routes.find((route) => route.id === currentCustomer?.assignedRouteId);
    return assignedRoute?.id || routes.find((route) => route.companyId === currentCustomer?.companyId)?.id || '';
  });
  const [selectedStopId, setSelectedStopId] = useState(() => {
    const assignedRoute = routes.find((route) => route.id === currentCustomer?.assignedRouteId);
    return assignedRoute?.stops.find((stop) => stop.stopOrder === 1)?.id || assignedRoute?.stops[0]?.id || '';
  });
  const [deliveryNote, setDeliveryNote] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [successOrder, setSuccessOrder] = useState<typeof orders[number] | null>(null);
  const [selectedItem, setSelectedItem] = useState<MenuItemWithRestaurant | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const company = companies.find((item) => item.id === currentCustomer?.companyId);
  const companyRoutes = routes.filter((route) => route.companyId === currentCustomer?.companyId);
  const serviceRoutes = companyRoutes.filter((route) => getRouteService(route) === selectedService);
  const activeRoute = serviceRoutes.find((route) => route.id === selectedRouteId) || serviceRoutes[0];
  const activeStop = activeRoute?.stops.find((stop) => stop.id === selectedStopId) || activeRoute?.stops.find((stop) => stop.stopOrder === 1) || activeRoute?.stops[0];
  const selectedOrder = orders.find((order) => order.id === selectedOrderId) || null;
  const cartCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const ongoingCount = orders.filter((order) => (order.customerId === currentCustomer?.id || order.customerEmpId === currentCustomer?.id) && order.status !== 'delivered' && order.status !== 'cancelled').length;

  useEffect(() => {
    if (!currentCustomer || serviceRoutes.length === 0) return;
    if (!serviceRoutes.some((route) => route.id === selectedRouteId)) {
      const nextRoute = serviceRoutes[0];
      setSelectedRouteId(nextRoute.id);
      setSelectedStopId(nextRoute.stops.find((stop) => stop.stopOrder === 1)?.id || nextRoute.stops[0]?.id || '');
    }
  }, [currentCustomer?.id, currentCustomer?.companyId, selectedService, routes]);

  useEffect(() => {
    if (!activeRoute) {
      if (selectedStopId) setSelectedStopId('');
      return;
    }
    if (!activeRoute.stops.some((stop) => stop.id === selectedStopId)) {
      setSelectedStopId(activeRoute.stops.find((stop) => stop.stopOrder === 1)?.id || activeRoute.stops[0]?.id || '');
    }
  }, [selectedRouteId, routes]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  if (!currentCustomer) {
    return <div className="flex min-h-screen items-center justify-center bg-[#f7f6f2] p-6 text-center"><div><h1 className="text-xl font-extrabold text-stone-900">Customer demo session</h1><p className="mt-2 text-sm text-stone-500">Choose a customer profile to open the panel.</p><button type="button" onClick={logout} className="mt-5 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white">Back to role selection</button></div></div>;
  }

  const showToast = (message: string) => setToast(message);

  const navigateToTab = (tab: CustomerTab) => {
    setCustomerActiveTab(tab);
    setSelectedItem(null);
    setSelectedOrderId(null);
    setCompanyModalOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleServiceChange = (service: BusServiceType) => {
    const nextRoutes = routes.filter((route) => route.companyId === currentCustomer.companyId && getRouteService(route) === service);
    const nextRoute = nextRoutes[0];
    setSelectedService(service);
    setSelectedRouteId(nextRoute?.id || '');
    setSelectedStopId(nextRoute?.stops.find((stop) => stop.stopOrder === 1)?.id || nextRoute?.stops[0]?.id || '');
  };

  const handleRouteChange = (routeId: string) => {
    const route = routes.find((item) => item.id === routeId && item.companyId === currentCustomer.companyId);
    if (!route) return;
    setSelectedRouteId(route.id);
    setSelectedService(getRouteService(route));
    setSelectedStopId(route.stops.find((stop) => stop.stopOrder === 1)?.id || route.stops[0]?.id || '');
  };

  const handleUseRoute = (routeId: string, stopId?: string) => {
    const route = routes.find((item) => item.id === routeId && item.companyId === currentCustomer.companyId);
    if (!route) return;
    handleRouteChange(routeId);
    setSelectedStopId(stopId || route.stops.find((stop) => stop.stopOrder === 1)?.id || route.stops[0]?.id || '');
    navigateToTab('order');
    showToast(`${getRouteService(route)} service selected · ${route.stops.find((stop) => stop.id === stopId)?.name || 'first stop'} ready for checkout.`);
  };

  const handleAddItem = (restaurantId: string, item: MenuItem) => {
    if (cart.restaurantId && cart.restaurantId !== restaurantId) {
      showToast('Started a new bag with this kitchen. Your previous kitchen items were replaced.');
    }
    addToCart(restaurantId, item);
  };

  const handleCompanySwitch = (companyId: string) => {
    const targetCompany = companies.find((item) => item.id === companyId);
    const targetRoutes = routes.filter((route) => route.companyId === companyId);
    const targetLocalRoute = targetRoutes.find((route) => getRouteService(route) === 'LOCAL') || targetRoutes[0];
    switchCustomerCompany(companyId);
    setSelectedService(getRouteService(targetLocalRoute));
    setSelectedRouteId(targetLocalRoute?.id || '');
    setSelectedStopId(targetLocalRoute?.stops.find((stop) => stop.stopOrder === 1)?.id || targetLocalRoute?.stops[0]?.id || '');
    setDeliveryNote('');
    setCompanyModalOpen(false);
    setSelectedItem(null);
    setSelectedOrderId(null);
    setCartOpen(false);
    showToast(`Switched to ${targetCompany?.name || 'demo company'}. The bag was cleared for a clean start.`);
  };

  const handleCheckout = () => {
    if (cart.items.length === 0) return;
    if (!activeRoute || !activeStop) {
      setCartOpen(false);
      navigateToTab('routes');
      showToast('Choose a route and handover stop before checkout.');
      return;
    }
    setCheckoutOpen(true);
  };

  const handlePlaceDemoOrder = () => {
    if (processing || !activeRoute || !activeStop) return;
    setProcessing(true);
    window.setTimeout(() => {
      const createdOrder = placeOrder({
        deliveryType: 'BUS_DELIVERY',
        serviceType: selectedService,
        routeId: activeRoute.id,
        stopId: activeStop.id,
        deliveryLocationNote: `Demo handover at ${activeStop.name}${activeStop.landmark ? ` · ${activeStop.landmark}` : ''}${deliveryNote.trim() ? ` · ${deliveryNote.trim()}` : ''}`,
      });
      setProcessing(false);
      setCheckoutOpen(false);
      setCartOpen(false);
      if (createdOrder) {
        setDeliveryNote('');
        setSuccessOrder(createdOrder);
        showToast('Demo order created in this browser. No payment was collected.');
      } else {
        showToast('Your bag could not be placed. Please review the items and try again.');
      }
    }, 650);
  };

  const renderCartPanel = (onClose?: () => void) => (
    <CartPanel
      selectedService={selectedService}
      selectedRouteId={activeRoute?.id || ''}
      selectedStopId={activeStop?.id || ''}
      deliveryNote={deliveryNote}
      onServiceChange={handleServiceChange}
      onRouteChange={handleRouteChange}
      onStopChange={setSelectedStopId}
      onNoteChange={setDeliveryNote}
      onCheckout={handleCheckout}
      onBrowse={() => {
        setCartOpen(false);
        navigateToTab('order');
      }}
      onBrowseTransport={() => {
        setCartOpen(false);
        navigateToTab('routes');
      }}
      onClose={onClose}
    />
  );

  return (
    <div className="min-h-screen bg-[#f7f6f2] text-stone-900">
      <div className="lg:flex lg:min-h-screen">
        <aside className="hidden w-64 shrink-0 flex-col bg-[#122f2c] px-4 py-6 text-white lg:flex">
          <div className="flex items-center gap-3 px-2"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-400 font-display text-lg font-black text-stone-950">QB</div><div><div className="font-display text-xl font-black tracking-tight">Quick Bite</div><div className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-100/50">Customer panel</div></div></div>
          <div className="mt-8 px-2 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-100/40">Workspace</div>
          <nav className="mt-3 space-y-1">{NAV_ITEMS.map((item) => { const Icon = item.icon; const active = customerActiveTab === item.id; return <button type="button" key={item.id} onClick={() => navigateToTab(item.id)} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold transition', active ? 'bg-white/10 text-orange-300' : 'text-emerald-50/60 hover:bg-white/5 hover:text-white')}><Icon className="h-5 w-5" /><span className="flex-1">{item.label}</span>{item.id === 'orders' && ongoingCount > 0 && <span className="rounded-full bg-orange-400 px-2 py-0.5 text-[10px] font-black text-stone-950">{ongoingCount}</span>}</button>; })}</nav>
          <div className="mt-8 border-t border-white/10 pt-5"><button type="button" onClick={() => setCompanyModalOpen(true)} className="w-full rounded-2xl border border-white/10 bg-white/5 p-3 text-left transition hover:bg-white/10"><span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-100/50"><Building2 className="h-3.5 w-3.5" /> Demo workplace</span><span className="mt-2 block truncate text-xs font-bold text-white">{company?.name || 'Select company'}</span><span className="mt-1 flex items-center gap-1 text-[11px] text-orange-300">Switch company <ChevronDown className="h-3 w-3" /></span></button></div>
          <div className="mt-auto px-2 pt-8"><div className="rounded-2xl bg-black/10 p-3"><div className="flex items-center gap-2 text-[11px] font-bold text-orange-200"><Sparkles className="h-3.5 w-3.5" /> Investor demo</div><p className="mt-2 text-[11px] leading-relaxed text-emerald-50/45">Sample data only. No real payments, GPS, SMS, or secure authentication.</p></div><button type="button" onClick={logout} className="mt-4 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-emerald-50/50 transition hover:bg-white/5 hover:text-white"><LogOut className="h-4 w-4" /> Switch demo role</button></div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#f7f6f2]/95 backdrop-blur-md">
            <div className="mx-auto flex h-[72px] max-w-[1500px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-400 font-display text-sm font-black text-stone-950 lg:hidden">QB</div><div className="min-w-0"><div className="hidden text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400 lg:block">Quick Bite / Customer</div><h1 className="truncate text-lg font-extrabold tracking-tight text-stone-900 lg:mt-0.5">{PAGE_TITLES[customerActiveTab]}</h1></div></div>
              <div className="flex shrink-0 items-center gap-2">
                <button type="button" onClick={() => setCompanyModalOpen(true)} className="hidden max-w-[230px] items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-left transition hover:border-orange-300 sm:flex"><Building2 className="h-4 w-4 shrink-0 text-orange-600" /><span className="min-w-0"><span className="block truncate text-xs font-bold text-stone-800">{company?.name || 'Select company'}</span><span className="block text-[10px] text-stone-400">Switch workplace</span></span><ChevronDown className="h-3.5 w-3.5 text-stone-400" /></button>
                <button type="button" onClick={() => setCartOpen(true)} aria-label="Open cart" className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 transition hover:border-orange-300 hover:text-orange-700"><ShoppingBag className="h-5 w-5" />{cartCount > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-black text-white">{cartCount}</span>}</button>
                <button type="button" onClick={() => navigateToTab('profile')} aria-label="Open profile" className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#173c38] text-sm font-black text-orange-300">{currentCustomer.name.charAt(0)}</button>
              </div>
            </div>
          </header>
          <main className="mx-auto max-w-[1500px] px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:pb-10">
            {customerActiveTab === 'order' && <MenuPage selectedService={selectedService} onSelectService={handleServiceChange} onOpenItem={setSelectedItem} onAddItem={handleAddItem} onUpdateQuantity={updateCartQuantity} onOpenCart={() => setCartOpen(true)} onNavigateTransport={() => navigateToTab('routes')} onNavigateOrders={() => navigateToTab('orders')} onSwitchCompany={() => setCompanyModalOpen(true)} />}
            {customerActiveTab === 'routes' && <TransportPage selectedService={selectedService} onSelectService={handleServiceChange} onUseRoute={handleUseRoute} />}
            {customerActiveTab === 'orders' && <OrdersPage onOpenOrder={setSelectedOrderId} onOrderFood={() => navigateToTab('order')} onNavigateTransport={() => navigateToTab('routes')} />}
            {customerActiveTab === 'profile' && <ProfilePage onSwitchCompany={() => setCompanyModalOpen(true)} onNavigateOrders={() => navigateToTab('orders')} onNavigateTransport={() => navigateToTab('routes')} onLogout={logout} />}
          </main>
        </div>

        <aside className="hidden w-[340px] shrink-0 border-l border-stone-200 bg-[#fbfaf7] xl:block"><div className="sticky top-0 h-screen">{renderCartPanel()}</div></aside>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-stone-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">{NAV_ITEMS.map((item) => { const Icon = item.icon; const active = customerActiveTab === item.id; return <button type="button" key={item.id} onClick={() => navigateToTab(item.id)} className={cx('relative flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-bold transition', active ? 'text-orange-700' : 'text-stone-400')}><Icon className="h-5 w-5" /><span>{item.label}</span>{item.id === 'orders' && ongoingCount > 0 && <span className="absolute right-5 top-2 h-2 w-2 rounded-full bg-orange-500" />}</button>; })}</nav>

      {cartOpen && <Drawer onClose={() => setCartOpen(false)} label="Your bag">{renderCartPanel(() => setCartOpen(false))}</Drawer>}
      {selectedItem && <ProductDetailsModal item={selectedItem} onClose={() => setSelectedItem(null)} onAdd={handleAddItem} onUpdateQuantity={updateCartQuantity} />}
      {selectedOrder && <OrderDetailsModal order={selectedOrder} onClose={() => setSelectedOrderId(null)} onNotify={showToast} />}
      {companyModalOpen && <CompanySwitchModal onClose={() => setCompanyModalOpen(false)} onSwitch={handleCompanySwitch} />}
      {checkoutOpen && <CheckoutModal service={selectedService} route={activeRoute} stop={activeStop} deliveryNote={deliveryNote} processing={processing} onClose={() => !processing && setCheckoutOpen(false)} onConfirm={handlePlaceDemoOrder} />}
      {successOrder && <OrderSuccessModal order={successOrder} onClose={() => { setSuccessOrder(null); navigateToTab('order'); }} onTrack={() => { setSuccessOrder(null); navigateToTab('orders'); }} />}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
