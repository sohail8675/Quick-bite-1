import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DeliveryType, MenuItem, BusRoute, Order } from '../../types';
import {
  Utensils,
  Bus,
  Clock,
  Building2,
  ChevronRight,
  ShoppingBag,
  Plus,
  Minus,
  MapPin,
  CheckCircle2,
  User,
  ArrowLeft,
  X,
  Phone,
  ShieldAlert,
  Sparkles,
  ChevronDown,
  Store,
  ShieldCheck,
  Eye,
  Receipt,
  Copy,
  Check,
  CreditCard,
  Calendar,
  AlertCircle,
  Truck,
  RotateCcw,
  BellRing,
  PhoneCall,
} from 'lucide-react';

export const CustomerView: React.FC = () => {
  const {
    currentCustomer,
    companies,
    routes,
    restaurants,
    orders,
    cart,
    selectedDeliveryType,
    setSelectedDeliveryType,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    placeOrder,
    logout,
    loginAdmin,
    loginRestaurant,
    customerActiveTab,
    setCustomerActiveTab,
    inspectedRouteId,
    setInspectedRouteId,
    switchCustomerCompany,
    firebaseUser,
    firebaseUid,
  } = useApp();

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [showCompanySwitchModal, setShowCompanySwitchModal] = useState(false);
  const [companySwitchToast, setCompanySwitchToast] = useState<string | null>(null);
  const [selectedRouteForOrder, setSelectedRouteForOrder] = useState<string>(
    currentCustomer?.assignedRouteId || routes[0]?.id || ''
  );
  const [deliveryNote, setDeliveryNote] = useState('');
  const [tabHistory, setTabHistory] = useState<('order' | 'routes' | 'orders' | 'profile')[]>([]);

  // My Orders sub-tabs: 'ongoing' vs 'completed' (Strict separation)
  const [ordersSubTab, setOrdersSubTab] = useState<'ongoing' | 'completed'>('ongoing');

  // Order Details Modal / View state
  const [selectedDetailOrder, setSelectedDetailOrder] = useState<Order | null>(null);
  const [copiedHandoverCode, setCopiedHandoverCode] = useState(false);
  const [selectedProductDetail, setSelectedProductDetail] = useState<(MenuItem & { restaurantId: string; restaurantName?: string }) | null>(null);

  // Fast Checkout Payment Modal
  const [showPaymentGateway, setShowPaymentGateway] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccessOrder, setPaymentSuccessOrder] = useState<Order | null>(null);

  const handleSwitchCompany = (companyId: string) => {
    switchCustomerCompany(companyId);
    const targetComp = companies.find((c) => c.id === companyId);
    const targetCompRoutes = routes.filter((r) => r.companyId === companyId);
    if (targetCompRoutes.length > 0) {
      setSelectedRouteForOrder(targetCompRoutes[0].id);
    } else {
      setSelectedRouteForOrder('');
    }
    setInspectedRouteId(null);
    setSelectedProductDetail(null);
    setShowCompanySwitchModal(false);
    setCompanySwitchToast(
      `Viewing ${targetComp?.name || 'Company'} — only this company's buses & routes are visible.`
    );
    setTimeout(() => setCompanySwitchToast(null), 4000);
  };

  const navigateToTab = (newTab: 'order' | 'routes' | 'orders' | 'profile') => {
    if (newTab === customerActiveTab && !inspectedRouteId && !selectedDetailOrder && !selectedProductDetail) return;
    setTabHistory((prev) => [...prev, customerActiveTab]);
    setCustomerActiveTab(newTab);
    setInspectedRouteId(null);
    setSelectedDetailOrder(null);
    setSelectedProductDetail(null);
  };

  const handleGoBack = () => {
    if (selectedProductDetail) {
      setSelectedProductDetail(null);
      return;
    }
    if (selectedDetailOrder) {
      setSelectedDetailOrder(null);
      return;
    }
    if (showPaymentGateway) {
      setShowPaymentGateway(false);
      return;
    }
    if (showCartDrawer) {
      setShowCartDrawer(false);
      return;
    }
    if (inspectedRouteId) {
      setInspectedRouteId(null);
      return;
    }
    if (tabHistory.length > 0) {
      const prev = tabHistory[tabHistory.length - 1];
      setTabHistory((old) => old.slice(0, -1));
      setCustomerActiveTab(prev);
    } else if (customerActiveTab !== 'order') {
      setCustomerActiveTab('order');
    } else {
      logout();
    }
  };

  // Active company for this customer
  const customerCompany = companies.find((c) => c.id === currentCustomer?.companyId);

  // Available routes for this customer's company
  const companyRoutes = routes.filter((r) => r.companyId === currentCustomer?.companyId);

  // Active inspected route (if inspecting route details)
  const currentInspectedRoute = routes.find((r) => r.id === inspectedRouteId);

  // Filter restaurants available for this company
  const availableRestaurants = restaurants.filter(
    (r) => r.companyId === currentCustomer?.companyId
  );

  // Collect menu items
  const allMenuItems = availableRestaurants.flatMap((r) =>
    r.menu.map((m) => ({ ...m, restaurantId: r.id, restaurantName: r.name }))
  );

  const filteredMenuItems = allMenuItems.filter((item) => {
    if (activeCategory === 'All') return true;
    return item.category === activeCategory;
  });

  const cartTotalItems = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const deliveryFee = selectedDeliveryType === 'BUS_DELIVERY' ? 15 : 10;
  const cartGrandTotal = cartSubtotal + deliveryFee;

  // Selected route object (isolated to this customer's company)
  const activeRouteObj =
    companyRoutes.find((r) => r.id === selectedRouteForOrder) || companyRoutes[0];
  const firstStop = activeRouteObj?.stops.find((s) => s.stopOrder === 1);

  // Customer orders split into strictly separate datasets
  const allCustomerOrders = orders.filter((o) => o.customerId === currentCustomer?.id);
  const ongoingOrders = allCustomerOrders.filter(
    (o) => o.status !== 'delivered' && o.status !== 'cancelled'
  );
  const completedOrders = allCustomerOrders.filter(
    (o) => o.status === 'delivered' || o.status === 'cancelled'
  );

  const handleStartCheckout = () => {
    if (!currentCustomer || cart.items.length === 0) return;
    setShowPaymentGateway(true);
  };

  const handleExecutePayment = () => {
    if (!currentCustomer) return;
    setIsProcessingPayment(true);

    setTimeout(() => {
      const note =
        deliveryNote.trim() ||
        (selectedDeliveryType === 'BUS_DELIVERY'
          ? `Handover at Stop 1 (${firstStop?.name || 'First Stop'}) on bus arrival`
          : `Deliver to ${currentCustomer.department || 'Canteen'} before ${customerCompany?.lunchBreakStart || 'lunch'}`);

      const createdOrder = placeOrder({
        deliveryType: selectedDeliveryType,
        routeId: selectedDeliveryType === 'BUS_DELIVERY' ? activeRouteObj?.id : undefined,
        stopId: selectedDeliveryType === 'BUS_DELIVERY' ? firstStop?.id : undefined,
        deliveryLocationNote: note,
        lunchBreakTarget:
          selectedDeliveryType === 'COMPANY_DELIVERY'
            ? `Before ${customerCompany?.lunchBreakStart || '12:30 PM'} Lunch Break`
            : undefined,
      });

      setIsProcessingPayment(false);
      setShowPaymentGateway(false);
      setShowCartDrawer(false);
      setDeliveryNote('');

      if (createdOrder) {
        setPaymentSuccessOrder(createdOrder);
        setOrdersSubTab('ongoing');
      }
    }, 900);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedHandoverCode(true);
    setTimeout(() => setCopiedHandoverCode(false), 2000);
  };

  return (
    <div className="flex flex-col min-h-full bg-stone-50 pb-20">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-stone-200/80 px-3.5 py-2.5 shadow-2xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 text-white flex items-center justify-center font-bold font-display shadow-2xs">
              QB
            </div>
            <div>
              <div className="flex items-center gap-1">
                <span className="text-xs font-bold text-stone-900 leading-none">
                  {currentCustomer?.name}
                </span>
                <span className="text-[10px] text-stone-500 font-mono">
                  ({currentCustomer?.id})
                </span>
              </div>

              {/* Tapping on Company opens workplace switcher */}
              <button
                onClick={() => setShowCompanySwitchModal(true)}
                className="group flex items-center gap-1 text-left mt-0.5 bg-amber-50/90 hover:bg-amber-100/90 border border-amber-200/80 px-2 py-0.5 rounded-lg transition-all"
                title="Tap to select or switch your company"
              >
                <Building2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span className="text-xs font-bold text-stone-900 group-hover:text-amber-800 transition-colors line-clamp-1 max-w-[150px] sm:max-w-[200px]">
                  {customerCompany?.name || 'Select Company'}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-amber-900 bg-amber-200/80 px-1 py-0.2 rounded shrink-0">
                  Switch
                </span>
                <ChevronDown className="w-3 h-3 text-stone-500 group-hover:text-amber-700 transition-colors shrink-0" />
              </button>
            </div>
          </div>

          {/* Cart Icon Button */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCartDrawer(true)}
              className="relative p-2 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-xl transition-colors active:scale-95"
              aria-label="View Cart"
            >
              <ShoppingBag className="w-5 h-5 text-amber-700" />
              {cartTotalItems > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-in zoom-in">
                  {cartTotalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Company Switch Notification Toast */}
        {companySwitchToast && (
          <div className="mt-2 bg-stone-900 text-white text-[11px] px-2.5 py-1.5 rounded-xl flex items-center justify-between shadow-xs animate-in slide-in-from-top-2 duration-150">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{companySwitchToast}</span>
            </div>
            <button
              onClick={() => setCompanySwitchToast(null)}
              className="text-stone-400 hover:text-white p-0.5 ml-1"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </header>

      {/* Main Tab Content */}
      <main className="flex-1 p-3.5 space-y-4">
        {/* ===================== TAB 1: ORDER FOOD ===================== */}
        {customerActiveTab === 'order' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* Delivery Type Selector (The 2 Core Deliveries) */}
            <div className="bg-white p-3 rounded-2xl border border-stone-200 shadow-xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-400 mb-2">
                Choose How You Receive Food
              </div>

              <div className="grid grid-cols-2 gap-2">
                {/* Bus Delivery Option */}
                <button
                  onClick={() => setSelectedDeliveryType('BUS_DELIVERY')}
                  className={`p-2.5 rounded-xl border text-left transition-all relative ${
                    selectedDeliveryType === 'BUS_DELIVERY'
                      ? 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20'
                      : 'border-stone-200 hover:border-stone-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                        selectedDeliveryType === 'BUS_DELIVERY'
                          ? 'bg-amber-500 text-white'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      <Bus className="w-3.5 h-3.5" />
                    </div>
                    {selectedDeliveryType === 'BUS_DELIVERY' && (
                      <span className="text-[10px] font-bold text-amber-600">Selected</span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-stone-900">Bus Delivery</div>
                  <div className="text-[10px] text-stone-500 leading-snug mt-0.5">
                    Stop 1 handover on bus boarding
                  </div>
                </button>

                {/* Company Delivery Option */}
                <button
                  onClick={() => setSelectedDeliveryType('COMPANY_DELIVERY')}
                  className={`p-2.5 rounded-xl border text-left transition-all relative ${
                    selectedDeliveryType === 'COMPANY_DELIVERY'
                      ? 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20'
                      : 'border-stone-200 hover:border-stone-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                        selectedDeliveryType === 'COMPANY_DELIVERY'
                          ? 'bg-amber-500 text-white'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.2 rounded-md">
                      ON HOLD
                    </span>
                  </div>
                  <div className="text-xs font-bold text-stone-900 flex items-center gap-1">
                    <span>Company Delivery</span>
                  </div>
                  <div className="text-[10px] text-stone-500 leading-snug mt-0.5">
                    Lunchroom drop · Temporarily On Hold
                  </div>
                </button>
              </div>

              {/* On Hold Notification Banner if Company Delivery is Selected */}
              {selectedDeliveryType === 'COMPANY_DELIVERY' && (
                <div className="mt-2.5 p-2 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-amber-900">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="text-[11px] font-medium leading-tight">
                      In-company desk delivery is currently <strong>on hold</strong>. Switch to Bus Delivery for immediate fulfillment at Stop 1.
                    </span>
                  </div>
                  <button
                    onClick={() => setSelectedDeliveryType('BUS_DELIVERY')}
                    className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-[10px] rounded-lg shrink-0 transition-colors"
                  >
                    Use Bus Delivery
                  </button>
                </div>
              )}
            </div>

            {/* Category Filter Pills & Search */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                {['All', 'Lunch Meals', 'Quick Snacks', 'Combos', 'Beverages'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                      activeCategory === cat
                        ? 'bg-stone-900 text-white shadow-2xs'
                        : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Items Catalogue - 4-Column Compact Side-by-Side Product Grid */}
            {filteredMenuItems.length === 0 ? (
              <div className="bg-white p-6 rounded-2xl border border-stone-200 text-center space-y-2">
                <Store className="w-8 h-8 text-stone-300 mx-auto" />
                <h4 className="text-xs font-bold text-stone-700">No Meals Available in this Category</h4>
                <p className="text-[11px] text-stone-400 max-w-xs mx-auto">
                  Workplace kitchens mapped to {customerCompany?.name} can add more items directly in the Menu Management tab.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                {filteredMenuItems.map((item) => {
                  const inCart = cart.items.find((i) => i.menuItemId === item.id);
                  const isAvailable = item.available !== false;

                  return (
                    <div
                      key={item.id}
                      className={`bg-white rounded-xl border flex flex-col justify-between overflow-hidden transition-all select-none ${
                        isAvailable
                          ? 'border-stone-200/90 hover:border-amber-400 shadow-2xs hover:shadow-xs'
                          : 'border-stone-200 bg-stone-50/70 opacity-80'
                      }`}
                    >
                      {/* Top: Food Image (Compact) */}
                      <div
                        onClick={() => setSelectedProductDetail(item)}
                        className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100 cursor-pointer group"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className={`w-full h-full object-cover transition-transform duration-300 ${
                            !isAvailable ? 'grayscale opacity-50' : 'group-hover:scale-105'
                          }`}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />

                        {/* Veg / Non-Veg Indicator */}
                        <div
                          className={`absolute top-1 left-1 w-2.5 h-2.5 rounded-[3px] bg-white/95 border flex items-center justify-center shadow-xs ${
                            item.isVeg ? 'border-emerald-600' : 'border-rose-600'
                          }`}
                          title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                        >
                          <span
                            className={`w-1 h-1 rounded-full ${
                              item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                          />
                        </div>

                        {/* Prep Time Badge */}
                        <div className="absolute top-1 right-1 bg-stone-900/80 backdrop-blur-xs text-white text-[7.5px] font-bold px-1 py-0.2 rounded flex items-center gap-0.5 shadow-2xs">
                          <Clock className="w-2 h-2 text-amber-300" />
                          <span>{item.prepTimeMinutes || 10}m</span>
                        </div>

                        {/* Sold Out Overlay */}
                        {!isAvailable && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center p-0.5">
                            <span className="bg-rose-600 text-white font-bold text-[7px] sm:text-[7.5px] px-1 py-0.2 rounded uppercase tracking-wider shadow-xs text-center leading-tight">
                              Sold Out
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Content Area: Name, Category, Price & Action Button */}
                      <div className="p-1 sm:p-1.5 flex-1 flex flex-col justify-between gap-1">
                        {/* Title & Short Category Info */}
                        <div
                          onClick={() => setSelectedProductDetail(item)}
                          className="cursor-pointer"
                        >
                          <h4
                            className="text-[10px] sm:text-[11px] font-bold text-stone-900 leading-tight line-clamp-2 min-h-[1.75rem]"
                            title={item.name}
                          >
                            {item.name}
                          </h4>
                          <p className="text-[8.5px] sm:text-[9px] text-stone-400 font-medium truncate mt-0.5">
                            {item.category}
                          </p>
                        </div>

                        {/* Price & ADD Button Row */}
                        <div className="pt-1 border-t border-stone-100 flex flex-col gap-1 mt-auto">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] sm:text-[11px] font-black text-amber-950 leading-none">
                              ₹{item.price}
                            </span>
                          </div>

                          <div className="w-full">
                            {isAvailable ? (
                              inCart ? (
                                <div className="flex items-center justify-between bg-amber-500 text-stone-950 font-bold rounded-md px-1 py-0.5 shadow-2xs border border-amber-600/30 h-6 w-full">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateCartQuantity(item.id, -1);
                                    }}
                                    className="p-0.5 hover:bg-amber-600 text-white rounded transition-colors active:scale-90"
                                    aria-label="Decrease quantity"
                                  >
                                    <Minus className="w-2.5 h-2.5" />
                                  </button>
                                  <span className="text-[9px] sm:text-[10px] font-black min-w-3 text-center tabular-nums text-white">
                                    {inCart.quantity}
                                  </span>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateCartQuantity(item.id, 1);
                                    }}
                                    className="p-0.5 hover:bg-amber-600 text-white rounded transition-colors active:scale-90"
                                    aria-label="Increase quantity"
                                  >
                                    <Plus className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    addToCart(item.restaurantId, item);
                                  }}
                                  className="w-full h-6 px-1 bg-amber-500 hover:bg-amber-600 active:scale-95 text-stone-950 text-[9px] sm:text-[10px] font-bold rounded-md shadow-2xs transition-all flex items-center justify-center gap-0.5 border border-amber-600/20"
                                >
                                  <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                                  <span>ADD</span>
                                </button>
                              )
                            ) : (
                              <button
                                disabled
                                className="w-full h-6 px-0.5 bg-stone-100 border border-stone-200 text-stone-400 text-[8px] font-bold rounded-md cursor-not-allowed flex items-center justify-center leading-none"
                              >
                                SOLD OUT
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ===================== TAB 2: BUS STOPS & HANDOVER POINTS ===================== */}
        {customerActiveTab === 'routes' && (
          <div className="space-y-3.5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <button
                onClick={handleGoBack}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-amber-800 bg-white hover:bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-xl shadow-xs transition-colors active:scale-95"
              >
                <ArrowLeft className="w-4 h-4 text-amber-600" />
                <span>Back to Food Menu</span>
              </button>
              <span className="text-[11px] text-stone-500 font-medium">
                {customerCompany?.name} Transport
              </span>
            </div>

            {!inspectedRouteId ? (
              <div className="space-y-3">
                <div className="bg-gradient-to-br from-amber-500 to-amber-700 text-white p-4 rounded-2xl shadow-xs">
                  <div className="flex items-center gap-2 mb-1">
                    <Bus className="w-4 h-4 text-amber-200" />
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-100">
                      Company Transport System
                    </span>
                  </div>
                  <h3 className="text-sm font-bold">{customerCompany?.name} Shuttle Buses</h3>
                  <p className="text-[11px] text-amber-100 mt-1 leading-snug">
                    Each bus has 5 defined stops. Food handover happens at <strong>Stop 1</strong> right after boarding!
                  </p>
                </div>

                <div className="space-y-2">
                  {companyRoutes.map((route, idx) => (
                    <div
                      key={route.id}
                      className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs hover:border-amber-300 transition-all cursor-pointer"
                      onClick={() => setInspectedRouteId(route.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs text-stone-900">
                              {route.busNumber || `Bus ${idx + 1}`}
                            </span>
                            <span className="font-mono text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded">
                              {route.routeNumber}
                            </span>
                          </div>
                          <h4 className="text-xs font-semibold text-stone-700 mt-0.5">
                            {route.name}
                          </h4>
                        </div>
                        <ChevronRight className="w-4 h-4 text-stone-400" />
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-stone-400" />
                          Departs: {route.departureTime}
                        </span>
                        <span className="font-bold text-amber-700">
                          {route.stops.length} Stops (Stop 1 Handover)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  onClick={() => setInspectedRouteId(null)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 hover:text-stone-900"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to all buses</span>
                </button>

                <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-amber-700">
                        {currentInspectedRoute?.busNumber || 'Bus Route'} · {currentInspectedRoute?.routeNumber}
                      </span>
                      <h3 className="text-sm font-bold text-stone-900 mt-0.5">
                        {currentInspectedRoute?.name}
                      </h3>
                    </div>
                  </div>

                  <div className="text-[11px] text-stone-600 bg-stone-50 p-2.5 rounded-xl border border-stone-200/80 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-stone-500" />
                      <span><strong>Boarding Bay:</strong> {currentInspectedRoute?.departurePoint}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-stone-500" />
                      <span><strong>Departure:</strong> {currentInspectedRoute?.departureTime}</span>
                    </div>
                  </div>

                  {/* 5 Stops Timeline */}
                  <div className="space-y-2 pt-1">
                    <div className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      5 Defined Stops On This Bus
                    </div>

                    {currentInspectedRoute?.stops.map((stop, idx) => {
                      const isHandoverStop = stop.stopOrder === 1;
                      const stopRestaurants = restaurants.filter((r) => r.stopId === stop.id);

                      return (
                        <div
                          key={stop.id}
                          className={`p-3 rounded-xl border text-left transition-all ${
                            isHandoverStop
                              ? 'bg-amber-50/70 border-amber-300 ring-2 ring-amber-500/20 shadow-xs'
                              : 'bg-white border-stone-200'
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2">
                              <div
                                className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[10px] font-bold ${
                                  isHandoverStop
                                    ? 'bg-amber-600 text-white shadow-xs'
                                    : 'bg-stone-200 text-stone-700'
                                }`}
                              >
                                {idx + 1}
                              </div>
                              <span className="text-xs font-bold text-stone-900">{stop.name}</span>
                            </div>
                            {isHandoverStop && (
                              <span className="text-[9px] font-extrabold uppercase bg-amber-500 text-white px-1.5 py-0.5 rounded-md shadow-2xs">
                                Handover Point
                              </span>
                            )}
                          </div>

                          <div className="ml-7 mt-1 space-y-1">
                            <p className="text-[11px] text-stone-500 leading-tight">
                              Landmark: {stop.landmark || 'Designated drop location'}
                            </p>
                            <div className="flex items-center gap-2 text-[10px] text-stone-400">
                              <span>+{stop.estimatedMinutesFromDeparture} min from departure</span>
                            </div>

                            {isHandoverStop && (
                              <div className="mt-1.5 p-1.5 bg-white/90 rounded-lg border border-amber-200 text-[10px] text-amber-900 font-medium">
                                ⚡ Kitchen staff hands over warm food boxes as your bus stops here.
                              </div>
                            )}

                            {stopRestaurants.length > 0 && (
                              <div className="mt-2 pt-2 border-t border-stone-200/60 flex items-center gap-1 text-[10px] text-stone-600">
                                <Utensils className="w-3 h-3 text-stone-400" />
                                <span>Served by:</span>
                                <span className="font-medium text-stone-800">
                                  {stopRestaurants.map((r) => r.name).join(', ')}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===================== TAB 3: MY ORDERS (Strict Ongoing vs Completed Separation) ===================== */}
        {customerActiveTab === 'orders' && (
          <div className="space-y-3 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <button
                onClick={handleGoBack}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-amber-800 bg-white hover:bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-xl shadow-xs transition-colors active:scale-95"
              >
                <ArrowLeft className="w-4 h-4 text-amber-600" />
                <span>Back to Food Menu</span>
              </button>
              <span className="text-[11px] text-stone-500 font-medium">
                Total Orders ({allCustomerOrders.length})
              </span>
            </div>

            {/* Sub-Tab Pill Switcher: Ongoing Orders vs Completed Orders */}
            <div className="bg-stone-200/80 p-1 rounded-2xl grid grid-cols-2 gap-1 text-xs">
              <button
                onClick={() => setOrdersSubTab('ongoing')}
                className={`py-2 px-3 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 ${
                  ordersSubTab === 'ongoing'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Clock className={`w-3.5 h-3.5 ${ordersSubTab === 'ongoing' ? 'text-amber-600' : 'text-stone-400'}`} />
                <span>Ongoing Orders</span>
                {ongoingOrders.length > 0 && (
                  <span className="bg-amber-500 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                    {ongoingOrders.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setOrdersSubTab('completed')}
                className={`py-2 px-3 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 ${
                  ordersSubTab === 'completed'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <CheckCircle2 className={`w-3.5 h-3.5 ${ordersSubTab === 'completed' ? 'text-emerald-600' : 'text-stone-400'}`} />
                <span>Completed Orders</span>
                {completedOrders.length > 0 && (
                  <span className="bg-stone-300 text-stone-800 text-[10px] font-black px-1.5 py-0.2 rounded-full">
                    {completedOrders.length}
                  </span>
                )}
              </button>
            </div>

            {/* SECTION 1: ONGOING ORDERS */}
            {ordersSubTab === 'ongoing' && (
              <div className="space-y-3">
                {ongoingOrders.length === 0 ? (
                  <div className="bg-white p-7 rounded-2xl border border-stone-200 text-center space-y-2">
                    <Clock className="w-10 h-10 text-stone-300 mx-auto" />
                    <h4 className="text-xs font-bold text-stone-700">No Active Ongoing Orders</h4>
                    <p className="text-[11px] text-stone-400 max-w-xs mx-auto">
                      You don&apos;t have any meals currently being prepared or delivered. Order a warm meal for your bus commute!
                    </p>
                    <button
                      onClick={() => setCustomerActiveTab('order')}
                      className="mt-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
                    >
                      Order Food Now
                    </button>
                  </div>
                ) : (
                  ongoingOrders.map((order) => {
                    const isBus = order.deliveryType === 'BUS_DELIVERY';
                    const isPlaced = order.status === 'placed';
                    const isConfirmedOrLater = order.status !== 'placed';

                    return (
                      <div
                        key={order.id}
                        className={`p-3.5 rounded-2xl border shadow-xs space-y-3 relative overflow-hidden transition-all ${
                          isPlaced
                            ? 'bg-amber-50/30 border-amber-300 ring-2 ring-amber-400/20'
                            : 'bg-white border-stone-200'
                        }`}
                      >
                        <div
                          className={`absolute top-0 left-0 right-0 h-1.5 ${
                            isPlaced ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'
                          }`}
                        />

                        {/* Top Card Header */}
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono text-xs font-extrabold text-stone-900 bg-stone-100 px-1.5 py-0.5 rounded border border-stone-200">
                                {order.id}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                  isBus
                                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                    : 'bg-stone-100 text-stone-800 border border-stone-200'
                                }`}
                              >
                                {isBus ? 'Bus Delivery' : 'Company Delivery'}
                              </span>
                              {isConfirmedOrLater ? (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Order Accepted</span>
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-amber-700 animate-spin" />
                                  <span>Awaiting Kitchen Acceptance</span>
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-bold text-stone-800 mt-1">
                              {order.restaurantName}
                            </div>
                            <div className="text-[10px] text-stone-400 flex items-center gap-1 mt-0.5">
                              <Calendar className="w-3 h-3" />
                              <span>{order.createdAt}</span>
                            </div>
                          </div>

                          {/* Handover Code Box */}
                          <div className="text-right shrink-0">
                            <span className="text-[9px] text-stone-400 block uppercase font-bold">
                              Handover PIN
                            </span>
                            <span className="font-mono text-sm font-black text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200 inline-block shadow-2xs">
                              {order.handoverCode}
                            </span>
                          </div>
                        </div>

                        {/* Case 1: Order is PLACED (Awaiting Kitchen Acceptance) */}
                        {isPlaced && (
                          <div className="bg-amber-50 border border-amber-300/80 p-2.5 rounded-xl text-[11px] text-amber-950 space-y-2">
                            <div className="flex items-start gap-2">
                              <BellRing className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 animate-bounce" />
                              <div className="space-y-0.5">
                                <span className="font-bold block text-amber-900">
                                  Instant Notification &amp; Loud Alert Dispatched to Kitchen:
                                </span>
                                <p className="text-[10px] text-amber-800 leading-snug">
                                  Alert sound sent to registered phone: <strong>{order.restaurantPhone || 'Kitchen Desk'}</strong>. Kitchen staff has been alerted to review and accept your order quickly.
                                </p>
                              </div>
                            </div>
                            <div className="pt-1.5 border-t border-amber-200/70 flex items-center justify-between text-[10px] text-amber-800">
                              <span>⏳ Status will update to <strong>Order Accepted</strong> with estimated arrival time</span>
                              <button
                                onClick={() => loginRestaurant(order.restaurantId)}
                                className="font-bold underline text-amber-950 hover:text-amber-800 shrink-0"
                                title="Open kitchen portal to accept (Demo)"
                              >
                                Accept as Kitchen (Demo)
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Case 2: Order is CONFIRMED or Later (Order Accepted) */}
                        {isConfirmedOrLater && (
                          <div className="space-y-2">
                            {/* Estimated Delivery / Arrival Time Highlight */}
                            <div className="bg-emerald-50 border border-emerald-300 p-2.5 rounded-xl text-[11px] text-emerald-950 flex items-center justify-between shadow-2xs">
                              <div className="flex items-center gap-1.5">
                                <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                                <div>
                                  <span className="font-bold block text-emerald-900">Estimated Delivery / Arrival Time:</span>
                                  <span className="text-[10px] text-emerald-700">
                                    {order.deliveryType === 'BUS_DELIVERY' ? 'Stop 1 Boarding Handover' : 'Shift Lunch Break Handover'}
                                  </span>
                                </div>
                              </div>
                              <div className="font-black text-xs text-emerald-900 bg-white px-2.5 py-1 rounded-lg border border-emerald-300 shadow-2xs text-right">
                                {order.estimatedDeliveryTime || (order.departureTime ? `${order.departureTime} (+${order.estimatedMinutes || 10}m Stop 1)` : '15-20 mins')}
                              </div>
                            </div>

                            {/* Saved Bus, Route, Stop & Pickup Details Box */}
                            <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-200/90 text-[11px] text-stone-700 space-y-2">
                              <div className="flex items-center justify-between border-b border-stone-200/70 pb-1">
                                <span className="font-bold text-stone-900 flex items-center gap-1">
                                  <Bus className="w-3.5 h-3.5 text-amber-700" />
                                  <span>Saved Bus, Route &amp; Pickup Details</span>
                                </span>
                                <span className="text-[9px] font-mono font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded">
                                  Confirmed
                                </span>
                              </div>

                              {isBus ? (
                                <div className="space-y-1 text-[11px]">
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <div className="bg-white p-1.5 rounded-lg border border-stone-200">
                                      <span className="text-[9px] uppercase font-bold text-stone-400 block">Saved Bus</span>
                                      <span className="font-bold text-stone-900 block truncate">{order.busNumber || 'Bus 1 (CP-01)'}</span>
                                    </div>
                                    <div className="bg-white p-1.5 rounded-lg border border-stone-200">
                                      <span className="text-[9px] uppercase font-bold text-stone-400 block">Saved Route</span>
                                      <span className="font-bold text-stone-900 block truncate">{order.routeName || order.routeNumber || 'Route 1'}</span>
                                    </div>
                                  </div>

                                  <div className="bg-amber-50/70 p-2 rounded-lg border border-amber-200">
                                    <span className="text-[9px] uppercase font-bold text-amber-800 block">Saved Handover Stop</span>
                                    <span className="font-bold text-amber-950 block">{order.stopName || 'Stop 1: Primary Handover Point'}</span>
                                    {order.stopLandmark && (
                                      <span className="text-[10px] text-amber-800 block mt-0.5">
                                        Landmark: {order.stopLandmark}
                                      </span>
                                    )}
                                  </div>

                                  {order.departurePoint && (
                                    <div className="text-[10px] text-stone-600 flex items-center gap-1">
                                      <MapPin className="w-3 h-3 text-stone-400 shrink-0" />
                                      <span>Boarding Bay: <strong>{order.departurePoint}</strong></span>
                                    </div>
                                  )}

                                  {order.deliveryLocationNote && (
                                    <div className="text-[10px] text-stone-600 italic">
                                      Pickup Note: {order.deliveryLocationNote}
                                    </div>
                                  )}

                                  <div className="p-1.5 bg-white rounded-lg border border-stone-200 text-[10px] text-stone-600">
                                    ⚡ <strong>Handover Protocol:</strong> Kitchen staff hands over warm food boxes directly at Stop 1 as your bus halts.
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-1.5 text-[11px]">
                                  <div className="bg-white p-2 rounded-lg border border-stone-200">
                                    <span className="text-[9px] uppercase font-bold text-stone-400 block">Workplace Lunch Target</span>
                                    <span className="font-bold text-stone-900">{order.lunchBreakTarget || 'Before Lunch Break'}</span>
                                  </div>
                                  <div className="bg-white p-2 rounded-lg border border-stone-200">
                                    <span className="text-[9px] uppercase font-bold text-stone-400 block">Drop Location / Desk</span>
                                    <span className="font-bold text-stone-900">{order.deliveryLocationNote || 'Office Lunch Room'}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Items Summary */}
                        <div className="text-[11px] text-stone-600 space-y-1">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between">
                              <span>
                                {item.quantity}x {item.name}
                              </span>
                              <span className="font-semibold text-stone-900">
                                ₹{item.price * item.quantity}
                              </span>
                            </div>
                          ))}
                          <div className="pt-1.5 border-t border-stone-100 flex justify-between font-bold text-xs text-stone-900">
                            <span>Total Paid</span>
                            <span>₹{order.totalAmount}</span>
                          </div>
                        </div>

                        {/* Live Status Progress Bar */}
                        <div className="pt-2 border-t border-stone-100 space-y-1.5">
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span className="text-stone-500 uppercase flex items-center gap-1">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  isPlaced ? 'bg-amber-500 animate-ping' : 'bg-emerald-500 animate-pulse'
                                }`}
                              />
                              Live Status:
                            </span>
                            <span
                              className={`uppercase font-black ${
                                order.status === 'confirmed'
                                  ? 'text-emerald-700'
                                  : isPlaced
                                  ? 'text-amber-700'
                                  : 'text-stone-800'
                              }`}
                            >
                              {order.status === 'confirmed'
                                ? 'Order Accepted'
                                : order.status === 'placed'
                                ? 'Placed (Awaiting Acceptance)'
                                : order.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden flex">
                            <div
                              className={`h-full transition-all duration-500 ${
                                order.status === 'placed'
                                  ? 'w-1/5 bg-amber-400'
                                  : order.status === 'confirmed'
                                  ? 'w-2/5 bg-emerald-500'
                                  : order.status === 'cooking'
                                  ? 'w-3/5 bg-amber-500'
                                  : order.status === 'out_for_delivery'
                                  ? 'w-4/5 bg-orange-500'
                                  : 'w-full bg-emerald-500'
                              }`}
                            />
                          </div>
                        </div>

                        {/* "View Order" Action Button */}
                        <div className="pt-1">
                          <button
                            onClick={() => setSelectedDetailOrder(order)}
                            className="w-full py-2 bg-stone-900 hover:bg-stone-800 active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5"
                          >
                            <Eye className="w-3.5 h-3.5 text-amber-400" />
                            <span>View Complete Order Details</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* SECTION 2: COMPLETED ORDERS */}
            {ordersSubTab === 'completed' && (
              <div className="space-y-3">
                {completedOrders.length === 0 ? (
                  <div className="bg-white p-7 rounded-2xl border border-stone-200 text-center space-y-2">
                    <CheckCircle2 className="w-10 h-10 text-stone-300 mx-auto" />
                    <h4 className="text-xs font-bold text-stone-700">No Completed Orders Yet</h4>
                    <p className="text-[11px] text-stone-400 max-w-xs mx-auto">
                      Past delivered orders will be archived here for easy history lookup and receipts.
                    </p>
                  </div>
                ) : (
                  completedOrders.map((order) => {
                    const isBus = order.deliveryType === 'BUS_DELIVERY';

                    return (
                      <div
                        key={order.id}
                        className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-3 relative overflow-hidden"
                      >
                        <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500" />

                        {/* Top Header */}
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono text-xs font-extrabold text-stone-900 bg-stone-100 px-1.5 py-0.5 rounded border border-stone-200">
                                {order.id}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                Delivered
                              </span>
                            </div>
                            <div className="text-xs font-bold text-stone-800 mt-1">
                              {order.restaurantName}
                            </div>
                            <div className="text-[10px] text-stone-400 flex items-center gap-1 mt-0.5">
                              <Calendar className="w-3 h-3" />
                              <span>{order.createdAt}</span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xs font-black text-stone-900 block">
                              ₹{order.totalAmount}
                            </span>
                            <span className="text-[9px] text-emerald-600 font-bold block">
                              Verified Handover
                            </span>
                          </div>
                        </div>

                        {/* Items Preview */}
                        <div className="text-[11px] text-stone-600 bg-stone-50 p-2.5 rounded-xl border border-stone-200/80">
                          <div className="font-semibold text-stone-800 mb-1">
                            {order.items.length} {order.items.length === 1 ? 'Meal' : 'Meals'} Delivered:
                          </div>
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-[11px] text-stone-600">
                              <span>{item.quantity}x {item.name}</span>
                              <span className="font-medium text-stone-800">₹{item.price * item.quantity}</span>
                            </div>
                          ))}
                        </div>

                        {/* "View Order" Action Button */}
                        <div className="pt-1">
                          <button
                            onClick={() => setSelectedDetailOrder(order)}
                            className="w-full py-2 bg-stone-100 hover:bg-stone-200 active:scale-[0.99] text-stone-800 font-bold text-xs rounded-xl border border-stone-300 transition-all flex items-center justify-center gap-1.5"
                          >
                            <Receipt className="w-3.5 h-3.5 text-stone-600" />
                            <span>View Complete Order Details & Receipt</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        {/* ===================== TAB 4: PROFILE ===================== */}
        {customerActiveTab === 'profile' && (
          <div className="space-y-3.5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <button
                onClick={handleGoBack}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-amber-800 bg-white hover:bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-xl shadow-xs transition-colors active:scale-95"
              >
                <ArrowLeft className="w-4 h-4 text-amber-600" />
                <span>Back to Food Menu</span>
              </button>
              <span className="text-[11px] text-stone-500 font-medium">Employee Profile</span>
            </div>

            {/* Employee ID Card */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-amber-50 rounded-bl-full pointer-events-none" />

              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold text-lg font-display shadow-xs">
                  {currentCustomer?.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    {currentCustomer?.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-xs font-bold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                      {currentCustomer?.id}
                    </span>
                    <span className="text-[11px] text-stone-500">
                      {currentCustomer?.department}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-stone-100 space-y-2 text-xs text-stone-600">
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">Company</span>
                  <span className="font-bold text-stone-900">{customerCompany?.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">Phone</span>
                  <span className="font-medium text-stone-800">{currentCustomer?.phone}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">Shift Hours</span>
                  <span className="font-medium text-stone-800">
                    {customerCompany?.lunchBreakStart} (Lunch) · {customerCompany?.shiftEndTime} (End)
                  </span>
                </div>
                <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[11px]">
                  <span className="text-stone-400 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Firebase Auth UID</span>
                  </span>
                  <span className="font-mono font-bold text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 truncate max-w-[180px]">
                    {currentCustomer?.firebaseUid || firebaseUid || 'Connected via OTP'}
                  </span>
                </div>
              </div>
            </div>

            {/* Preferred Food Receiving Method Settings */}
            <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-stone-900 font-bold text-xs">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>Preferred Food Receiving Method</span>
                </div>
                <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded font-semibold">
                  {selectedDeliveryType === 'BUS_DELIVERY' ? 'Bus Delivery Active' : 'Company (On Hold)'}
                </span>
              </div>
              <p className="text-[11px] text-stone-500 leading-snug">
                Choose how you prefer to receive meals ordered from workplace partner kitchens:
              </p>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  onClick={() => setSelectedDeliveryType('BUS_DELIVERY')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    selectedDeliveryType === 'BUS_DELIVERY'
                      ? 'border-amber-500 bg-amber-50/80 ring-2 ring-amber-500/20 text-stone-900'
                      : 'border-stone-200 bg-stone-50 hover:bg-white text-stone-600'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-5 h-5 rounded-md bg-amber-500 text-white flex items-center justify-center">
                      <Bus className="w-3 h-3" />
                    </div>
                    <span className="text-xs font-bold">Bus Delivery</span>
                  </div>
                  <p className="text-[10px] text-stone-500 leading-tight">
                    Stop 1 handover on bus boarding after shift.
                  </p>
                </button>

                <button
                  onClick={() => setSelectedDeliveryType('COMPANY_DELIVERY')}
                  className={`p-2.5 rounded-xl border text-left transition-all relative ${
                    selectedDeliveryType === 'COMPANY_DELIVERY'
                      ? 'border-amber-500 bg-amber-50/80 ring-2 ring-amber-500/20 text-stone-900'
                      : 'border-stone-200 bg-stone-50 hover:bg-white text-stone-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-md bg-stone-200 text-stone-700 flex items-center justify-center">
                        <Clock className="w-3 h-3" />
                      </div>
                      <span className="text-xs font-bold">Company</span>
                    </div>
                    <span className="text-[8px] font-bold uppercase bg-amber-200/80 text-amber-900 px-1 py-0.2 rounded">
                      On Hold
                    </span>
                  </div>
                  <p className="text-[10px] text-stone-500 leading-tight">
                    Lunchroom drop before shift break.
                  </p>
                </button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="space-y-2">
              <button
                onClick={() => setShowCompanySwitchModal(true)}
                className="w-full p-3 bg-white hover:bg-stone-50 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between text-xs font-bold text-stone-800 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-amber-600" />
                  <span>Switch Workplace Company</span>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-400" />
              </button>

              <button
                onClick={() => {
                  setOrdersSubTab('ongoing');
                  navigateToTab('orders');
                }}
                className="w-full p-3 bg-white hover:bg-stone-50 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between text-xs font-bold text-stone-800 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-amber-600" />
                  <span>View My Orders ({allCustomerOrders.length})</span>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-400" />
              </button>
            </div>

            {/* Switch Portal & Logout */}
            <div className="pt-2 space-y-2">
              <div className="bg-amber-50/70 p-3 rounded-2xl border border-amber-200/80 text-[11px] text-amber-950 space-y-2">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                  <span>Quick Partner &amp; Admin Access</span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => {
                      const demoRest = availableRestaurants[0] || restaurants[0];
                      if (demoRest) loginRestaurant(demoRest.id, 'quick123');
                    }}
                    className="py-1.5 px-2 bg-white hover:bg-amber-100 border border-amber-300 rounded-xl text-[10px] font-bold text-stone-800 text-center transition-colors"
                  >
                    Switch to Restaurant View
                  </button>
                  <button
                    onClick={() => loginAdmin()}
                    className="py-1.5 px-2 bg-white hover:bg-amber-100 border border-amber-300 rounded-xl text-[10px] font-bold text-stone-800 text-center transition-colors"
                  >
                    Switch to Admin Panel
                  </button>
                </div>
              </div>

              <button
                onClick={logout}
                className="w-full py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs rounded-xl transition-colors text-center"
              >
                Sign Out from Employee Account
              </button>
            </div>
          </div>
        )}
      </main>

      {/* ===================== MODAL: COMPLETE ORDER DETAILS ("VIEW ORDER") ===================== */}
      {selectedDetailOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md max-h-[90vh] rounded-3xl shadow-2xl border border-stone-200 flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-stone-100 bg-stone-50/90 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedDetailOrder(null)}
                  className="p-1 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 transition-colors"
                  title="Close"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h3 className="text-xs font-black text-stone-900 uppercase tracking-wide">
                    Complete Order Details
                  </h3>
                  <div className="flex items-center gap-1.5 text-[10px] text-stone-500 font-mono">
                    <span>{selectedDetailOrder.id}</span>
                    <span>·</span>
                    <span>{selectedDetailOrder.createdAt}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedDetailOrder(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Order Details Body */}
            <div className="p-4 space-y-3.5 overflow-y-auto flex-1 text-xs">
              {/* 1. Live Status & Tracker */}
              <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                    Live Order Status
                  </span>
                  <span
                    className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-md ${
                      selectedDetailOrder.status === 'delivered'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : selectedDetailOrder.status === 'confirmed'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : selectedDetailOrder.status === 'placed'
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'bg-orange-100 text-orange-900 border border-orange-300'
                    }`}
                  >
                    {selectedDetailOrder.status === 'confirmed'
                      ? 'Order Accepted'
                      : selectedDetailOrder.status === 'placed'
                      ? 'Placed (Awaiting Acceptance)'
                      : selectedDetailOrder.status.replace(/_/g, ' ')}
                  </span>
                </div>

                {/* Visual Step Tracker (5 Steps: Placed -> Accepted -> Cooking -> Out -> Delivered) */}
                <div className="grid grid-cols-5 gap-1 text-center text-[9px] pt-1">
                  {[
                    { key: 'placed', label: 'Placed' },
                    { key: 'confirmed', label: 'Accepted' },
                    { key: 'cooking', label: 'Cooking' },
                    { key: 'out_for_delivery', label: 'Out / Ready' },
                    { key: 'delivered', label: 'Delivered' },
                  ].map((step, idx) => {
                    const statusOrder = ['placed', 'confirmed', 'cooking', 'out_for_delivery', 'delivered'];
                    const currentIdx = statusOrder.indexOf(selectedDetailOrder.status);
                    const isDone = currentIdx >= idx;
                    const isCurrent = currentIdx === idx;

                    return (
                      <div key={step.key} className="space-y-1">
                        <div
                          className={`h-1.5 rounded-full transition-all ${
                            isDone ? (idx <= 1 ? 'bg-emerald-500' : 'bg-amber-500') : 'bg-stone-200'
                          }`}
                        />
                        <span
                          className={`block font-bold leading-tight ${
                            isCurrent
                              ? 'text-emerald-700 font-black'
                              : isDone
                              ? 'text-stone-800'
                              : 'text-stone-400'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* If Placed: Alert notification status box */}
                {selectedDetailOrder.status === 'placed' ? (
                  <div className="bg-amber-50 border border-amber-300/80 p-2.5 rounded-xl text-[10px] text-amber-950 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-amber-900">
                      <BellRing className="w-3.5 h-3.5 text-amber-600 animate-bounce" />
                      <span>Instant Loud Alert Dispatched to Kitchen</span>
                    </div>
                    <p className="text-amber-800">
                      Alert sent to registered phone: <strong>{selectedDetailOrder.restaurantPhone || 'Kitchen Staff'}</strong>. Waiting for kitchen staff to confirm order. Acceptance status and estimated arrival time will appear once accepted.
                    </p>
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-200 p-2 rounded-xl text-[10px] text-emerald-900 flex items-center justify-between">
                    <span className="flex items-center gap-1 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Order Accepted by Kitchen</span>
                    </span>
                    <span className="font-mono font-bold">
                      {selectedDetailOrder.statusTimestamps.confirmed || 'Confirmed'}
                    </span>
                  </div>
                )}
              </div>

              {/* Estimated Delivery / Arrival Time Box */}
              {selectedDetailOrder.status !== 'placed' && (
                <div className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white p-3.5 rounded-2xl shadow-xs space-y-1">
                  <div className="flex items-center justify-between text-[10px] uppercase font-bold text-emerald-100">
                    <span>Estimated Arrival / Delivery Time</span>
                    <Clock className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div className="text-base font-black tracking-wide">
                    {selectedDetailOrder.estimatedDeliveryTime ||
                      (selectedDetailOrder.departureTime
                        ? `${selectedDetailOrder.departureTime} (+${selectedDetailOrder.estimatedMinutes || 10}m Stop 1 Handover)`
                        : '15-20 mins')}
                  </div>
                  <p className="text-[10px] text-emerald-100 leading-snug">
                    {selectedDetailOrder.deliveryType === 'BUS_DELIVERY'
                      ? 'Handover happens at Stop 1 right after boarding your evening bus.'
                      : 'Delivered directly to your workplace before lunch break.'}
                  </p>
                </div>
              )}

              {/* 2. Handover Verification Code (PIN) */}
              <div className="bg-amber-500 text-white p-3.5 rounded-2xl shadow-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-100">
                    Handover Verification PIN
                  </span>
                  <button
                    onClick={() => copyToClipboard(selectedDetailOrder.handoverCode)}
                    className="flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white text-[10px] font-bold px-2 py-0.5 rounded-md transition-colors"
                  >
                    {copiedHandoverCode ? (
                      <>
                        <Check className="w-3 h-3 text-white" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-white" />
                        <span>Copy PIN</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="font-mono text-2xl font-black tracking-wider">
                  {selectedDetailOrder.handoverCode}
                </div>
                <p className="text-[10px] text-amber-100 leading-snug">
                  Show this PIN to the kitchen handover staff at <strong>Stop 1</strong> when boarding your bus.
                </p>
              </div>

              {/* 3. Delivery & Commute Transit Information */}
              <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-2xs space-y-2">
                <div className="flex items-center gap-1.5 text-stone-900 font-bold pb-1 border-b border-stone-100">
                  <Bus className="w-4 h-4 text-amber-600" />
                  <span>Customer's Saved Bus, Route, Stop &amp; Pickup Details</span>
                </div>

                <div className="space-y-1.5 text-stone-600 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-stone-400">Method:</span>
                    <span className="font-bold text-stone-900">
                      {selectedDetailOrder.deliveryType === 'BUS_DELIVERY'
                        ? 'Bus Delivery (Stop 1 Handover)'
                        : 'Company Delivery (Lunch Break)'}
                    </span>
                  </div>

                  {selectedDetailOrder.deliveryType === 'BUS_DELIVERY' ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-stone-400">Saved Bus:</span>
                        <span className="font-bold text-stone-900 text-right">
                          {selectedDetailOrder.busNumber || 'Bus 1 (CP-01)'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone-400">Saved Route:</span>
                        <span className="font-bold text-stone-900 text-right">
                          {selectedDetailOrder.routeName || selectedDetailOrder.routeNumber || 'Route 1'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone-400">Handover Stop:</span>
                        <span className="font-black text-amber-800 text-right">
                          {selectedDetailOrder.stopName || 'Stop 1: Primary Handover Point'}
                        </span>
                      </div>
                      {selectedDetailOrder.stopLandmark && (
                        <div className="flex justify-between">
                          <span className="text-stone-400">Landmark:</span>
                          <span className="font-medium text-stone-700 text-right">
                            {selectedDetailOrder.stopLandmark}
                          </span>
                        </div>
                      )}
                      {selectedDetailOrder.departurePoint && (
                        <div className="flex justify-between">
                          <span className="text-stone-400">Boarding Bay:</span>
                          <span className="font-medium text-stone-800 text-right">
                            {selectedDetailOrder.departurePoint}
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span className="text-stone-400">Lunch Target:</span>
                        <span className="font-bold text-stone-900">
                          {selectedDetailOrder.lunchBreakTarget || 'Shift Lunch Break'}
                        </span>
                      </div>
                    </>
                  )}

                  {selectedDetailOrder.deliveryLocationNote && (
                    <div className="pt-1 border-t border-stone-100 text-stone-600">
                      <span className="text-stone-400 block text-[10px]">Special Instructions:</span>
                      <span className="font-medium text-stone-800">
                        {selectedDetailOrder.deliveryLocationNote}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. Restaurant / Kitchen Master Info */}
              <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-2xs space-y-2">
                <div className="flex items-center gap-1.5 text-stone-900 font-bold pb-1 border-b border-stone-100">
                  <Store className="w-4 h-4 text-amber-600" />
                  <span>Kitchen / Partner Info</span>
                </div>
                <div className="space-y-1 text-stone-600 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-stone-400">Kitchen Name:</span>
                    <span className="font-bold text-stone-900">
                      {selectedDetailOrder.restaurantName}
                    </span>
                  </div>
                  {selectedDetailOrder.restaurantPhone && (
                    <div className="flex justify-between">
                      <span className="text-stone-400">Helpline:</span>
                      <span className="font-medium text-stone-800">
                        {selectedDetailOrder.restaurantPhone}
                      </span>
                    </div>
                  )}
                  {selectedDetailOrder.restaurantTagline && (
                    <div className="flex justify-between">
                      <span className="text-stone-400">Cuisine / Tag:</span>
                      <span className="font-medium text-stone-700">
                        {selectedDetailOrder.restaurantTagline}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* 5. Food Items & Quantity Breakdown */}
              <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-2xs space-y-2">
                <div className="flex items-center gap-1.5 text-stone-900 font-bold pb-1 border-b border-stone-100">
                  <Utensils className="w-4 h-4 text-amber-600" />
                  <span>Ordered Food Items</span>
                </div>

                <div className="space-y-2">
                  {selectedDetailOrder.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-[11px] py-0.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            item.isVeg ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                        />
                        <span className="font-medium text-stone-900">
                          {item.name}
                        </span>
                        <span className="text-stone-400 font-bold">
                          × {item.quantity}
                        </span>
                      </div>
                      <span className="font-bold text-stone-900">
                        ₹{item.price * item.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6. Payment & Billing Breakdown */}
              <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-2xs space-y-2">
                <div className="flex items-center gap-1.5 text-stone-900 font-bold pb-1 border-b border-stone-100">
                  <Receipt className="w-4 h-4 text-amber-600" />
                  <span>Bill &amp; Payment Summary</span>
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between text-stone-600">
                    <span>Items Subtotal</span>
                    <span>₹{selectedDetailOrder.subtotal}</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Delivery &amp; Packaging Fee</span>
                    <span>₹{selectedDetailOrder.deliveryFee}</span>
                  </div>
                  <div className="flex justify-between text-xs font-black text-stone-900 pt-1 border-t border-stone-100">
                    <span>Total Amount Paid</span>
                    <span className="text-amber-700">₹{selectedDetailOrder.totalAmount}</span>
                  </div>

                  <div className="pt-2 border-t border-stone-100 grid grid-cols-2 gap-2 text-[10px] text-stone-600 bg-stone-50 p-2 rounded-xl">
                    <div>
                      <span className="text-stone-400 block">Payment Mode:</span>
                      <span className="font-bold text-stone-900">
                        {selectedDetailOrder.paymentMethod || 'UPI / Instant Pay'}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-400 block">Payment Status:</span>
                      <span className="font-bold text-emerald-700">
                        ✓ {selectedDetailOrder.paymentStatus || 'PAID (Verified)'}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-stone-400 block">Transaction ID:</span>
                      <span className="font-mono font-bold text-stone-800">
                        {selectedDetailOrder.transactionId || `TXN-${selectedDetailOrder.id.replace('QB-', '')}01`}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 7. Workplace & Employee Recipient Card */}
              <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200/80 text-[11px] space-y-1 text-stone-600">
                <div className="font-bold text-stone-900">Employee &amp; Workplace Details</div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Recipient:</span>
                  <span className="font-medium text-stone-900">
                    {selectedDetailOrder.customerName} ({selectedDetailOrder.customerEmpId})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Company:</span>
                  <span className="font-medium text-stone-900">
                    {selectedDetailOrder.companyName}
                  </span>
                </div>
                {selectedDetailOrder.customerPhone && (
                  <div className="flex justify-between">
                    <span className="text-stone-400">Contact:</span>
                    <span className="font-medium text-stone-800">
                      {selectedDetailOrder.customerPhone}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Bottom Close CTA */}
            <div className="p-3 bg-stone-50 border-t border-stone-200 shrink-0">
              <button
                onClick={() => setSelectedDetailOrder(null)}
                className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
              >
                Close Order Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== DRAWER: CART & FAST CHECKOUT ===================== */}
      {showCartDrawer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-sm h-full shadow-2xl flex flex-col justify-between p-4 overflow-y-auto">
            {/* Cart Header */}
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-amber-600" />
                  <h3 className="text-sm font-bold text-stone-900">
                    Your Meal Bag ({cartTotalItems})
                  </h3>
                </div>
                <button
                  onClick={() => setShowCartDrawer(false)}
                  className="text-stone-400 hover:text-stone-700 p-1 rounded-lg hover:bg-stone-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {cart.items.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <ShoppingBag className="w-12 h-12 text-stone-300 mx-auto" />
                  <h4 className="text-xs font-bold text-stone-700">Your bag is empty</h4>
                  <p className="text-[11px] text-stone-400 max-w-[200px] mx-auto">
                    Add fresh meals or combo boxes from the menu.
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  {/* Delivery Mode Banner in Cart */}
                  <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200/80 text-[11px] text-amber-950">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold flex items-center gap-1">
                        {selectedDeliveryType === 'BUS_DELIVERY' ? (
                          <Bus className="w-3.5 h-3.5 text-amber-700" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-amber-700" />
                        )}
                        <span>
                          {selectedDeliveryType === 'BUS_DELIVERY' ? 'Bus Delivery' : 'Company Delivery'}
                        </span>
                      </span>
                      <span className="text-[10px] font-bold text-amber-800">
                        Fee: ₹{deliveryFee}
                      </span>
                    </div>

                    {selectedDeliveryType === 'BUS_DELIVERY' && (
                      <div className="mt-1">
                        <label className="text-[10px] font-bold text-amber-900 block mb-0.5">
                          Confirm Commute Bus Route:
                        </label>
                        <select
                          value={activeRouteObj?.id || selectedRouteForOrder}
                          onChange={(e) => setSelectedRouteForOrder(e.target.value)}
                          className="w-full bg-white text-stone-800 border border-amber-300 rounded-lg px-2 py-1 text-xs"
                        >
                          {companyRoutes.map((r, idx) => (
                            <option key={r.id} value={r.id}>
                              {r.busNumber || `Bus ${idx + 1}`} · {r.routeNumber} ({r.name})
                            </option>
                          ))}
                        </select>
                        <span className="text-[10px] text-amber-800 block mt-1">
                          Handover at <strong>Stop 1 ({firstStop?.name || 'Stop 1'})</strong>
                        </span>
                      </div>
                    )}

                    {selectedDeliveryType === 'COMPANY_DELIVERY' && (
                      <div className="mt-1.5 pt-1.5 border-t border-amber-200/60 text-[10px] text-amber-900 flex items-center justify-between gap-1">
                        <span>⚠️ In-Company service is on hold</span>
                        <button
                          onClick={() => setSelectedDeliveryType('BUS_DELIVERY')}
                          className="font-bold underline text-amber-950 shrink-0"
                        >
                          Switch to Bus Delivery
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Cart Items List */}
                  <div className="space-y-2">
                    {cart.items.map((item) => (
                      <div
                        key={item.menuItemId}
                        className="flex items-center justify-between text-xs py-1"
                      >
                        <span className="text-stone-800 font-medium truncate max-w-[150px]">
                          {item.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1.5 bg-stone-100 px-2 py-0.5 rounded-lg">
                            <button
                              onClick={() => updateCartQuantity(item.menuItemId, -1)}
                              className="text-stone-600 hover:text-stone-900"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-bold tabular-nums text-xs">{item.quantity}</span>
                            <button
                              onClick={() => updateCartQuantity(item.menuItemId, 1)}
                              className="text-stone-600 hover:text-stone-900"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-bold text-stone-900 min-w-10 text-right">
                            ₹{item.price * item.quantity}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Delivery Special Note */}
                  <div className="pt-2">
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      Handover Note / Seat Info (optional)
                    </label>
                    <input
                      type="text"
                      value={deliveryNote}
                      onChange={(e) => setDeliveryNote(e.target.value)}
                      placeholder={
                        selectedDeliveryType === 'BUS_DELIVERY'
                          ? 'e.g. Left window seat 12B'
                          : 'e.g. Desk #14 near Assembly Line'
                      }
                      className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Price Breakdown & Checkout Button */}
            {cart.items.length > 0 && (
              <div className="pt-3 border-t border-stone-100 space-y-2 text-xs">
                <div className="space-y-1">
                  <div className="flex justify-between text-stone-500">
                    <span>Items Subtotal</span>
                    <span>₹{cartSubtotal}</span>
                  </div>
                  <div className="flex justify-between text-stone-500">
                    <span>Delivery Fee</span>
                    <span>₹{deliveryFee}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-stone-900 pt-1 border-t border-stone-100">
                    <span>Total Amount</span>
                    <span>₹{cartGrandTotal}</span>
                  </div>
                </div>

                <button
                  onClick={handleStartCheckout}
                  className="w-full h-12 bg-amber-500 hover:bg-amber-600 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-sm shadow-amber-500/30 flex items-center justify-center gap-2 transition-all"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Proceed to Payment (₹{cartGrandTotal})</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== FAST PAYMENT GATEWAY MODAL ===================== */}
      {showPaymentGateway && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-sm rounded-3xl p-4 shadow-2xl border border-stone-200 space-y-3.5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-black uppercase text-stone-900">
                    Payment Gateway
                  </h3>
                  <p className="text-[10px] text-stone-500">Instant Workplace Checkout</p>
                </div>
              </div>
              <button
                onClick={() => setShowPaymentGateway(false)}
                className="text-stone-400 hover:text-stone-700 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Order Summary Recap */}
            <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200 text-xs space-y-1.5">
              <div className="flex justify-between font-bold text-stone-900">
                <span>Total Payable</span>
                <span className="text-amber-700 font-black">₹{cartGrandTotal}</span>
              </div>
              <div className="flex justify-between text-[11px] text-stone-500">
                <span>Delivery:</span>
                <span>
                  {selectedDeliveryType === 'BUS_DELIVERY'
                    ? `${activeRouteObj?.busNumber || 'Bus Route'} (Stop 1)`
                    : 'Company Workplace Lunch'}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-stone-500">
                <span>Recipient:</span>
                <span>{currentCustomer?.name}</span>
              </div>
            </div>

            {/* Simulated Fast Pay Selector */}
            <div className="space-y-1.5 text-xs">
              <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wide block">
                Select Payment Mode
              </span>
              <div className="p-2.5 rounded-xl border border-amber-500 bg-amber-50/70 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold text-[10px]">
                    UPI
                  </div>
                  <div>
                    <span className="font-bold text-xs text-stone-900 block">Instant Fast Pay / UPI</span>
                    <span className="text-[10px] text-stone-500 block">Zero transaction surcharge</span>
                  </div>
                </div>
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
              </div>
            </div>

            {/* Pay CTA */}
            <button
              onClick={handleExecutePayment}
              disabled={isProcessingPayment}
              className="w-full h-12 bg-amber-500 hover:bg-amber-600 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {isProcessingPayment ? (
                <span>Authorizing &amp; Placing Order...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm &amp; Pay ₹{cartGrandTotal}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ===================== MODAL: Select / Switch Workplace Company ===================== */}
      {showCompanySwitchModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-sm rounded-3xl p-4 shadow-2xl border border-stone-200 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                  <Building2 className="w-4 h-4 text-amber-700" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Select Workplace Company</h3>
                  <p className="text-[10px] text-stone-500">Isolates buses, routes &amp; stops to this company</p>
                </div>
              </div>
              <button
                onClick={() => setShowCompanySwitchModal(false)}
                className="text-stone-400 hover:text-stone-700 p-1 rounded-lg hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-[11px] text-amber-950 bg-amber-50 p-2.5 rounded-xl border border-amber-200/70">
              <span className="font-bold">Strict Isolation:</span> Selecting a company loads <strong>only</strong> the buses, routes, and 5 stops configured under that company by the admin.
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
              {companies.map((comp) => {
                const isSelected = comp.id === currentCustomer?.companyId;
                const compRouteList = routes.filter((r) => r.companyId === comp.id);
                return (
                  <button
                    key={comp.id}
                    onClick={() => handleSwitchCompany(comp.id)}
                    className={`w-full p-3 rounded-2xl border text-left transition-all flex items-start justify-between gap-2 active:scale-[0.99] ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50/80 ring-2 ring-amber-500/20 shadow-xs'
                        : 'border-stone-200 hover:border-amber-300 hover:bg-stone-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-xs text-stone-900">{comp.name}</span>
                        <span className="font-mono text-[10px] font-bold bg-stone-100 text-stone-700 px-1.5 py-0.2 rounded border border-stone-200">
                          {comp.code}
                        </span>
                      </div>
                      <p className="text-[10px] text-stone-500 mt-0.5 truncate">{comp.address}</p>
                      <div className="flex items-center gap-2 text-[10px] text-amber-800 font-semibold mt-1">
                        <span className="flex items-center gap-1">
                          <Bus className="w-3 h-3 text-amber-600" />
                          {compRouteList.length} {compRouteList.length === 1 ? 'Bus' : 'Buses'} ({compRouteList.length * 5} Defined Stops)
                        </span>
                        <span>·</span>
                        <span>Departs: {comp.shiftEndTime}</span>
                      </div>
                    </div>

                    {isSelected && (
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-200 px-2 py-0.5 rounded-full shrink-0">
                        Current
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowCompanySwitchModal(false)}
                className="w-full py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-xl transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== MODAL: Product Details Popup ===================== */}
      {selectedProductDetail && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl border border-stone-200 flex flex-col max-h-[90vh]">
            {/* Product Image Header */}
            <div className="relative h-48 w-full overflow-hidden bg-stone-100 shrink-0">
              <img
                src={selectedProductDetail.image}
                alt={selectedProductDetail.name}
                className={`w-full h-full object-cover ${selectedProductDetail.available === false ? 'grayscale opacity-60' : ''}`}
                referrerPolicy="no-referrer"
              />
              <button
                onClick={() => setSelectedProductDetail(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors shadow-md"
                aria-label="Close details"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-xl shadow-xs flex items-center gap-1.5 border border-stone-200">
                <span
                  className={`w-2 h-2 rounded-full ${
                    selectedProductDetail.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                  }`}
                />
                <span className="text-xs font-bold text-stone-900">
                  {selectedProductDetail.isVeg ? 'Pure Veg' : 'Non-Veg'}
                </span>
              </div>
            </div>

            {/* Product Information Body */}
            <div className="p-4 space-y-3 overflow-y-auto flex-1">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-stone-900 leading-snug">
                    {selectedProductDetail.name}
                  </h3>
                  <span className="font-mono text-base font-black text-amber-950 shrink-0">
                    ₹{selectedProductDetail.price}
                  </span>
                </div>
                <span className="text-xs text-amber-800 font-semibold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/60 inline-block mt-1">
                  {selectedProductDetail.category}
                </span>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed bg-stone-50 p-3 rounded-2xl border border-stone-100">
                {selectedProductDetail.description || 'Freshly cooked specialty meal prepared for workplace delivery.'}
              </p>

              <div className="grid grid-cols-2 gap-2 text-xs text-stone-600">
                <div className="bg-stone-50 p-2 rounded-xl border border-stone-100 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-stone-400" />
                  <span>Prep: <strong>{selectedProductDetail.prepTimeMinutes || 10} mins</strong></span>
                </div>
                <div className="bg-stone-50 p-2 rounded-xl border border-stone-100 flex items-center gap-1.5 truncate">
                  <Store className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span className="truncate">Kitchen: <strong>{selectedProductDetail.restaurantName || selectedProductDetail.restaurantId}</strong></span>
                </div>
              </div>
            </div>

            {/* Footer Add Button */}
            <div className="p-3.5 bg-stone-50 border-t border-stone-200 flex items-center justify-between gap-3 shrink-0">
              <div>
                <span className="text-[10px] text-stone-400 uppercase font-semibold block">Total Price</span>
                <span className="font-mono text-base font-black text-stone-900">₹{selectedProductDetail.price}</span>
              </div>

              {selectedProductDetail.available !== false ? (
                (() => {
                  const inCart = cart.items.find((i) => i.menuItemId === selectedProductDetail.id);
                  return inCart ? (
                    <div className="flex items-center gap-2 bg-amber-500 text-stone-950 font-bold rounded-xl px-3 py-2 shadow-xs border border-amber-600/30">
                      <button
                        onClick={() => updateCartQuantity(selectedProductDetail.id, -1)}
                        className="p-1 hover:bg-amber-600 text-white rounded-lg transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-sm font-black min-w-5 text-center text-white">
                        {inCart.quantity}
                      </span>
                      <button
                        onClick={() => updateCartQuantity(selectedProductDetail.id, 1)}
                        className="p-1 hover:bg-amber-600 text-white rounded-lg transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        addToCart(selectedProductDetail.restaurantId, selectedProductDetail);
                        setSelectedProductDetail(null);
                      }}
                      className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 active:scale-95 text-stone-950 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add to Cart</span>
                    </button>
                  );
                })()
              ) : (
                <button
                  disabled
                  className="px-4 py-2 bg-stone-200 text-stone-500 font-bold text-xs rounded-xl cursor-not-allowed"
                >
                  Currently Sold Out
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================== MODAL: ORDER PLACED & LOUD ALERT NOTIFICATION CONFIRMATION ===================== */}
      {paymentSuccessOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-sm rounded-3xl p-4 shadow-2xl border border-stone-200 space-y-3 animate-in zoom-in-95 duration-150 text-center">
            {/* Animated Bell & Check icon */}
            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center mx-auto shadow-md">
              <BellRing className="w-6 h-6 animate-bounce" />
            </div>

            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md">
                Order Dispatched
              </span>
              <h3 className="text-sm font-black text-stone-900 mt-1">
                Order Placed Successfully!
              </h3>
              <p className="text-xs text-stone-500 font-mono mt-0.5">
                {paymentSuccessOrder.id} · Total ₹{paymentSuccessOrder.totalAmount}
              </p>
            </div>

            {/* Instant notification & loud alert sound banner */}
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3 text-left space-y-2 text-xs">
              <div className="flex items-start gap-2">
                <PhoneCall className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-bold text-amber-950 block">
                    Instant Notification &amp; Loud Alert Sent!
                  </span>
                  <p className="text-[11px] text-amber-800 leading-snug">
                    Alert sound transmitted to <strong>{paymentSuccessOrder.restaurantName}</strong>'s registered phone:
                  </p>
                  <p className="font-mono font-bold text-xs text-stone-900 bg-white px-2 py-0.5 rounded border border-amber-300 inline-block mt-0.5">
                    {paymentSuccessOrder.restaurantPhone || '+91 98400 11223'}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-amber-200/70 text-[11px] text-amber-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <Clock className="w-3.5 h-3.5 text-amber-700" />
                  <span>Awaiting Restaurant Confirmation</span>
                </div>
                <p className="text-[10px] text-amber-800 leading-snug">
                  The restaurant staff has been alerted with sound. Your status will update to <strong>“Order Accepted”</strong> with your estimated arrival time and saved Stop 1 pickup details as soon as the kitchen confirms.
                </p>
              </div>
            </div>

            {/* Handover PIN reminder */}
            <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-200 text-left flex items-center justify-between">
              <div>
                <span className="text-[9px] uppercase font-bold text-stone-400 block">Handover PIN</span>
                <span className="text-[10px] text-stone-500">Show to staff at Stop 1</span>
              </div>
              <span className="font-mono text-sm font-black text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-md">
                {paymentSuccessOrder.handoverCode}
              </span>
            </div>

            {/* CTA Buttons */}
            <div className="space-y-1.5 pt-1">
              <button
                onClick={() => {
                  setPaymentSuccessOrder(null);
                  navigateToTab('orders');
                }}
                className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5"
              >
                <span>Track Order in My Orders</span>
              </button>

              <button
                onClick={() => {
                  const restId = paymentSuccessOrder.restaurantId;
                  setPaymentSuccessOrder(null);
                  loginRestaurant(restId);
                }}
                className="w-full py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5"
              >
                <span>Switch to Kitchen Portal to Accept Order (Demo)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Tab Bar (Navigation Anchor) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200/90 max-w-[420px] mx-auto grid grid-cols-4 items-center h-14">
        <button
          onClick={() => navigateToTab('order')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            customerActiveTab === 'order' ? 'text-amber-600 font-bold' : 'text-stone-500'
          }`}
        >
          <Utensils className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">Order</span>
        </button>

        <button
          onClick={() => navigateToTab('routes')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            customerActiveTab === 'routes' ? 'text-amber-600 font-bold' : 'text-stone-500'
          }`}
        >
          <Bus className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">Bus Stops</span>
        </button>

        <button
          onClick={() => navigateToTab('orders')}
          className={`flex flex-col items-center justify-center h-full transition-colors relative ${
            customerActiveTab === 'orders' ? 'text-amber-600 font-bold' : 'text-stone-500'
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">My Orders</span>
          {ongoingOrders.length > 0 && (
            <span className="absolute top-2 right-6 w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          )}
        </button>

        <button
          onClick={() => navigateToTab('profile')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            customerActiveTab === 'profile' ? 'text-amber-600 font-bold' : 'text-stone-500'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">Profile</span>
        </button>
      </nav>
    </div>
  );
};
