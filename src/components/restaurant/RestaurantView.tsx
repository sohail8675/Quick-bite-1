import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { OrderStatus, MenuItem } from '../../types';
import { playLoudAlertSound, startRepeatingAlert, stopRepeatingAlert } from '../../utils/alertUtils';
import {
  Store,
  Bus,
  Clock,
  CheckCircle2,
  ChefHat,
  MapPin,
  Utensils,
  LogOut,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Send,
  ArrowLeft,
  Plus,
  ShieldCheck,
  Camera,
  Image as ImageIcon,
  Pencil,
  Trash2,
  Search,
  Check,
  X,
  AlertTriangle,
  Copy,
  Eye,
  EyeOff,
  Building2,
  KeyRound,
  Phone,
  PhoneCall,
  BellRing,
  Volume2,
  VolumeX,
  Star,
  Info,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const PRESET_FOOD_IMAGES = [
  {
    name: 'Executive Thali Meal',
    url: '/src/assets/images/quickbite_thali_meal_1790144251745.jpg',
  },
  {
    name: 'Hot Samosa & Masala Chai',
    url: '/src/assets/images/quickbite_snacks_tea_1790144269844.jpg',
  },
  {
    name: 'Workplace Lunch Bowl',
    url: '/src/assets/images/quickbite_hero_snack_1790144235102.jpg',
  },
  {
    name: 'Bus Delivery Express Box',
    url: '/src/assets/images/quickbite_bus_delivery_1790144287329.jpg',
  },
];

export const RestaurantView: React.FC = () => {
  const {
    restaurants,
    currentRestaurant,
    companies,
    routes,
    orders,
    switchRestaurant,
    createDemoOrderForRestaurant,
    loginAdmin,
    updateOrderStatus,
    toggleMenuItemAvailability,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    logout,
  } = useApp();

  const [restaurantTab, setRestaurantTab] = useState<'orders' | 'menu' | 'about'>('orders');
  const [restaurantTabHistory, setRestaurantTabHistory] = useState<('orders' | 'menu' | 'about')[]>([]);

  // Menu Management State
  const [menuSearchQuery, setMenuSearchQuery] = useState('');
  const [selectedMenuCategory, setSelectedMenuCategory] = useState<string>('All');
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [isOutOfStockOpen, setIsOutOfStockOpen] = useState(false);
  const [outOfStockSearchQuery, setOutOfStockSearchQuery] = useState('');

  // Form State for Adding / Customising Item
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState<'Lunch Meals' | 'Quick Snacks' | 'Beverages' | 'Combos'>('Lunch Meals');
  const [itemPrice, setItemPrice] = useState<number>(120);
  const [itemDescription, setItemDescription] = useState('');
  const [itemIsVeg, setItemIsVeg] = useState<boolean>(true);
  const [itemPrepTime, setItemPrepTime] = useState<number>(10);
  const [itemAvailable, setItemAvailable] = useState<boolean>(true);
  const [itemImage, setItemImage] = useState<string>(PRESET_FOOD_IMAGES[0].url);
  const [imagePreview, setImagePreview] = useState<string>(PRESET_FOOD_IMAGES[0].url);

  // Credential Visibility in About Kitchen
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<'id' | 'pass' | null>(null);

  // Feedback Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Deletion state
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<{ id: string; name: string } | null>(null);

  // File input refs for Camera and Gallery
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // Resiliently resolve active restaurant
  const activeRestaurant =
    currentRestaurant ||
    (restaurants.length > 0 ? restaurants[0] : null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const copyToClipboard = (text: string, field: 'id' | 'pass') => {
    navigator.clipboard?.writeText(text);
    setCopiedField(field);
    showToast(`Copied ${field === 'id' ? 'Restaurant ID' : 'Password'} to clipboard!`);
    setTimeout(() => setCopiedField(null), 2500);
  };

  const navigateRestaurantTab = (tab: 'orders' | 'menu' | 'about') => {
    if (tab === restaurantTab) return;
    setRestaurantTabHistory((prev) => [...prev, restaurantTab]);
    setRestaurantTab(tab);
  };

  const handleRestaurantGoBack = () => {
    if (showItemModal) {
      setShowItemModal(false);
      return;
    }
    if (deleteConfirmItem) {
      setDeleteConfirmItem(null);
      return;
    }
    if (restaurantTabHistory.length > 0) {
      const prev = restaurantTabHistory[restaurantTabHistory.length - 1];
      setRestaurantTabHistory((old) => old.slice(0, -1));
      setRestaurantTab(prev);
    } else if (restaurantTab !== 'orders') {
      setRestaurantTab('orders');
    } else {
      logout();
    }
  };

  const [orderFilter, setOrderFilter] = useState<'all' | 'bus' | 'company'>('all');

  // If no restaurants exist in the system at all
  if (!activeRestaurant) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-stone-50 min-h-full">
        <div className="w-14 h-14 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mb-3">
          <Store className="w-7 h-7" />
        </div>
        <h2 className="text-base font-bold text-stone-900">No Kitchens Configured Yet</h2>
        <p className="text-xs text-stone-500 max-w-xs mt-1 mb-4 leading-relaxed">
          There are currently no partner kitchens onboarded. Use the Admin Control Center to onboard a kitchen and assign its company, route, and stop.
        </p>
        <button
          onClick={loginAdmin}
          className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-2 transition-all active:scale-95"
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Open Admin Control Center</span>
        </button>
      </div>
    );
  }

  // Orders for this restaurant
  const restaurantOrders = orders.filter((o) => o.restaurantId === activeRestaurant.id);
  const placedOrders = restaurantOrders.filter((o) => o.status === 'placed');

  const [isAlertMuted, setIsAlertMuted] = useState(false);
  const prevPlacedCountRef = useRef(placedOrders.length);

  // When a placed order arrives, ring loud audio alert repeatedly unless muted
  useEffect(() => {
    if (placedOrders.length > 0 && !isAlertMuted) {
      startRepeatingAlert(7000);
    } else {
      stopRepeatingAlert();
    }
    return () => {
      stopRepeatingAlert();
    };
  }, [placedOrders.length, isAlertMuted]);

  const filteredOrders = restaurantOrders.filter((o) => {
    if (orderFilter === 'bus') return o.deliveryType === 'BUS_DELIVERY';
    if (orderFilter === 'company') return o.deliveryType === 'COMPANY_DELIVERY';
    return true;
  });

  const getNextStatusAction = (currentStatus: OrderStatus) => {
    switch (currentStatus) {
      case 'placed':
        return { next: 'confirmed' as OrderStatus, label: 'Accept Order (Notify Customer)', icon: CheckCircle2, color: 'bg-emerald-600' };
      case 'confirmed':
        return { next: 'cooking' as OrderStatus, label: 'Start Cooking', icon: ChefHat, color: 'bg-orange-600' };
      case 'cooking':
        return { next: 'out_for_delivery' as OrderStatus, label: 'Ready for Handover', icon: Send, color: 'bg-blue-600' };
      case 'out_for_delivery':
        return { next: 'delivered' as OrderStatus, label: 'Mark Handed Over / Completed', icon: CheckCircle2, color: 'bg-emerald-600' };
      default:
        return null;
    }
  };

  // Handle Photo Upload (from Camera or Gallery)
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setItemImage(result);
        setImagePreview(result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Open Modal for New Dish
  const openAddDishModal = () => {
    setEditingItemId(null);
    setItemName('');
    setItemCategory('Lunch Meals');
    setItemPrice(120);
    setItemDescription('');
    setItemIsVeg(true);
    setItemPrepTime(10);
    setItemAvailable(true);
    setItemImage(PRESET_FOOD_IMAGES[0].url);
    setImagePreview(PRESET_FOOD_IMAGES[0].url);
    setShowItemModal(true);
  };

  // Open Modal for Editing Dish
  const openEditDishModal = (item: MenuItem) => {
    setEditingItemId(item.id);
    setItemName(item.name);
    setItemCategory(item.category);
    setItemPrice(item.price);
    setItemDescription(item.description);
    setItemIsVeg(item.isVeg);
    setItemPrepTime(item.prepTimeMinutes || 10);
    setItemAvailable(item.available);
    setItemImage(item.image);
    setImagePreview(item.image);
    setShowItemModal(true);
  };

  // Save Dish Form
  const handleSaveDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim() || !activeRestaurant) return;

    if (editingItemId) {
      updateMenuItem(activeRestaurant.id, editingItemId, {
        name: itemName.trim(),
        category: itemCategory,
        price: Number(itemPrice) || 50,
        description: itemDescription.trim() || 'Freshly prepared kitchen specialty.',
        isVeg: itemIsVeg,
        prepTimeMinutes: Number(itemPrepTime) || 10,
        available: itemAvailable,
        image: itemImage,
      });
      showToast(`Updated "${itemName.trim()}" successfully!`);
    } else {
      addMenuItem(activeRestaurant.id, {
        name: itemName.trim(),
        category: itemCategory,
        price: Number(itemPrice) || 50,
        description: itemDescription.trim() || 'Freshly prepared kitchen specialty.',
        isVeg: itemIsVeg,
        prepTimeMinutes: Number(itemPrepTime) || 10,
        available: itemAvailable,
        image: itemImage,
      });
      showToast(`Added "${itemName.trim()}" to menu! Customers can now order.`);
    }

    setShowItemModal(false);
  };

  // Menu items calculations
  const menuItems = activeRestaurant.menu || [];
  const totalInStock = menuItems.filter((i) => i.available).length;
  const totalVeg = menuItems.filter((i) => i.isVeg).length;
  const outOfStockItems = menuItems.filter((i) => !i.available);

  // Normal active menu items list ONLY includes available items
  const activeMenuItems = menuItems.filter((item) => item.available);
  const filteredMenuItems = activeMenuItems.filter((item) => {
    const matchesCategory = selectedMenuCategory === 'All' || item.category === selectedMenuCategory;
    if (!matchesCategory) return false;
    if (!menuSearchQuery.trim()) return true;
    const q = menuSearchQuery.toLowerCase().trim();
    return (
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  // Out of Stock filtered items
  const filteredOutOfStockItems = outOfStockItems.filter((item) => {
    if (!outOfStockSearchQuery.trim()) return true;
    const q = outOfStockSearchQuery.toLowerCase().trim();
    return (
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex-1 flex flex-col justify-between bg-stone-100 min-h-full pb-16">
      {/* Hidden File Inputs for Camera & Gallery */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleImageFileChange}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageFileChange}
        className="hidden"
      />

      {/* Compact & Professional Restaurant Header */}
      <header className="sticky top-0 z-30 bg-stone-900 text-white px-3.5 py-2.5 shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={handleRestaurantGoBack}
              className="p-1 -ml-1 text-stone-300 hover:text-white hover:bg-stone-800 rounded-lg transition-colors flex items-center gap-1 active:scale-95 shrink-0"
              title={restaurantTab !== 'orders' ? 'Back to Live Orders' : 'Exit to App'}
              aria-label="Go Back"
            >
              <ArrowLeft className="w-4 h-4 text-stone-200" />
            </button>
            <div className="w-7 h-7 rounded-lg bg-orange-500 text-white flex items-center justify-center font-bold shrink-0 shadow-2xs">
              <Store className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="font-display font-bold text-xs sm:text-sm tracking-tight text-white leading-tight">
                  Kitchen Portal
                </h1>
                <span className="font-mono text-[9px] font-bold bg-orange-950 text-orange-300 border border-orange-800/80 px-1.5 py-0.2 rounded shrink-0">
                  {activeRestaurant.id}
                </span>
              </div>
              <p className="text-[10px] text-stone-400 font-medium truncate">
                {restaurantTab === 'orders'
                  ? 'Live Orders & Preparation'
                  : restaurantTab === 'menu'
                  ? 'Menu & Item Management'
                  : 'Kitchen Account & Credentials'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {restaurants.length > 1 && (
              <select
                value={activeRestaurant.id}
                onChange={(e) => {
                  switchRestaurant(e.target.value);
                }}
                className="bg-stone-800 text-stone-200 text-[10px] rounded-lg border border-stone-700 px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-orange-500 max-w-[110px]"
                title="Switch active kitchen"
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={logout}
              className="flex items-center gap-1 text-[10px] text-stone-400 hover:text-white px-2 py-1 rounded-lg bg-stone-800 hover:bg-rose-900/60 transition-colors"
              title="Logout from Kitchen"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Tab Content */}
      <main className="flex-1 p-3.5 space-y-4">
        {/* Global Toast Alert */}
        {toastMessage && (
          <div className="bg-emerald-50 border border-emerald-300 p-3 rounded-2xl shadow-sm flex items-center justify-between text-xs text-emerald-950 animate-in fade-in duration-150">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{toastMessage}</span>
            </div>
            <button onClick={() => setToastMessage(null)} className="text-emerald-700 p-0.5">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ===================== TAB 1: LIVE ORDERS ===================== */}
        {restaurantTab === 'orders' && (
          <div className="space-y-3.5 animate-in fade-in duration-150">
            {/* Filter buttons & Test Order Simulation */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setOrderFilter('all')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                  orderFilter === 'all'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-white text-stone-600 border border-stone-200'
                }`}
              >
                All ({restaurantOrders.length})
              </button>
              <button
                onClick={() => setOrderFilter('bus')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1 ${
                  orderFilter === 'bus'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'bg-white text-stone-600 border border-stone-200'
                }`}
              >
                <Bus className="w-3 h-3" />
                <span>Bus Handover</span>
              </button>
              <button
                onClick={() => setOrderFilter('company')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1 ${
                  orderFilter === 'company'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-white text-stone-600 border border-stone-200'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>Lunch Break</span>
              </button>
            </div>

            {/* Quick Simulate Order Bar */}
            <div className="flex items-center justify-between bg-orange-50/70 border border-orange-200/80 rounded-xl px-3 py-1.5 text-[11px]">
              <span className="font-semibold text-orange-950 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-orange-600" />
                <span>Live Kitchen Testing:</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => createDemoOrderForRestaurant(activeRestaurant.id, 'BUS_DELIVERY')}
                  className="px-2 py-0.5 bg-orange-600 hover:bg-orange-700 text-white text-[10px] font-bold rounded-lg shadow-2xs transition-colors"
                  title="Generate incoming Bus Handover order"
                >
                  + Test Bus Order
                </button>
                <button
                  onClick={() => createDemoOrderForRestaurant(activeRestaurant.id, 'COMPANY_DELIVERY')}
                  className="px-2 py-0.5 bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold rounded-lg shadow-2xs transition-colors"
                  title="Generate incoming Company Lunch order"
                >
                  + Test Lunch Order
                </button>
              </div>
            </div>

            {/* Urgent Loud Alert Sound & Registered Phone Notification Banner */}
            {placedOrders.length > 0 && (
              <div className="bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white p-3.5 rounded-2xl shadow-lg border-2 border-red-400 space-y-2.5 animate-in fade-in duration-200">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0 border border-white/30 animate-bounce">
                      <BellRing className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="bg-white text-red-700 text-[10px] font-black uppercase px-2 py-0.5 rounded-md shadow-2xs">
                          Loud Alert Ringing
                        </span>
                        <span className="text-xs font-black tracking-wide">
                          {placedOrders.length} New Order{placedOrders.length > 1 ? 's' : ''} Received!
                        </span>
                      </div>
                      <div className="text-[11px] text-red-100 flex items-center gap-1 mt-0.5">
                        <PhoneCall className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                        <span>
                          Instant notification sent to registered phone: <strong>{activeRestaurant.phone}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        if (isAlertMuted) {
                          setIsAlertMuted(false);
                          playLoudAlertSound(1.0);
                          showToast('Loud alert sound unmuted & playing.');
                        } else {
                          setIsAlertMuted(true);
                          stopRepeatingAlert();
                          showToast('Alert sound muted.');
                        }
                      }}
                      className="px-2.5 py-1.5 bg-black/25 hover:bg-black/40 rounded-xl text-white text-[11px] font-bold flex items-center gap-1.5 border border-white/20 transition-all active:scale-95"
                      title="Toggle Loud Alert Audio"
                    >
                      {isAlertMuted ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5 text-amber-300" />
                          <span>Unmute Sound</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
                          <span>Mute Sound</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Quick Accept List in Alert Banner */}
                <div className="space-y-1.5 pt-1.5 border-t border-white/20">
                  {placedOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-black/20 backdrop-blur-xs p-2.5 rounded-xl border border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-black text-amber-200">{ord.id}</span>
                          <span className="font-bold text-white">{ord.customerName}</span>
                          <span className="text-red-100 text-[10px] font-mono">({ord.customerPhone})</span>
                        </div>
                        <div className="text-[10px] text-red-100 truncate mt-0.5">
                          {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')} · Total ₹{ord.totalAmount}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          updateOrderStatus(ord.id, 'confirmed');
                          showToast(`Order ${ord.id} Accepted! Customer status updated to 'Order Accepted' with arrival time.`);
                        }}
                        className="px-3.5 py-1.5 bg-white text-emerald-800 hover:bg-emerald-50 font-black text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 shrink-0"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Accept Order (Confirm to Customer)</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Orders Feed */}
            {filteredOrders.length === 0 ? (
              <div className="bg-white p-7 rounded-2xl border border-stone-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto">
                  <Store className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-stone-800">No active incoming orders right now</h4>
                  <p className="text-[11px] text-stone-500 mt-0.5 max-w-xs mx-auto">
                    Orders placed by employees for {activeRestaurant.name} will appear here live with handover countdowns.
                  </p>
                </div>
                <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2">
                  <button
                    onClick={() => createDemoOrderForRestaurant(activeRestaurant.id, 'BUS_DELIVERY')}
                    className="w-full sm:w-auto px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-all active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Simulate Bus Handover Order</span>
                  </button>
                  <button
                    onClick={() => createDemoOrderForRestaurant(activeRestaurant.id, 'COMPANY_DELIVERY')}
                    className="w-full sm:w-auto px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-all active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Simulate Lunch Break Order</span>
                  </button>
                </div>
              </div>
            ) : (
              filteredOrders.map((order) => {
                const isBus = order.deliveryType === 'BUS_DELIVERY';
                const isPlaced = order.status === 'placed';
                const isConfirmed = order.status === 'confirmed';
                const nextAction = getNextStatusAction(order.status);

                return (
                  <div
                    key={order.id}
                    className={`p-3.5 rounded-2xl border shadow-xs space-y-3 transition-all ${
                      isPlaced
                        ? 'bg-red-50/30 border-2 border-red-500 ring-2 ring-red-400/20'
                        : isConfirmed
                        ? 'bg-white border-emerald-300 ring-1 ring-emerald-500/10'
                        : 'bg-white border-stone-200'
                    }`}
                  >
                    {/* If Placed: Loud Alert Ringing Notice */}
                    {isPlaced && (
                      <div className="bg-red-500 text-white px-3 py-1.5 rounded-xl flex items-center justify-between text-[11px] animate-pulse">
                        <div className="flex items-center gap-1.5">
                          <BellRing className="w-3.5 h-3.5 text-white" />
                          <span className="font-extrabold uppercase tracking-wide">
                            Instant Alert Dispatched
                          </span>
                        </div>
                        <div className="flex items-center gap-1 font-mono text-[10px] bg-red-700/60 px-2 py-0.5 rounded">
                          <Phone className="w-3 h-3" />
                          <span>{activeRestaurant.phone}</span>
                        </div>
                      </div>
                    )}

                    {/* Top Row: Order ID, Type Badge & Handover Code */}
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-xs font-black text-stone-900">
                            {order.id}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              isBus
                                ? 'bg-orange-100 text-orange-900 border border-orange-200'
                                : 'bg-amber-100 text-amber-900 border border-amber-200'
                            }`}
                          >
                            {isBus ? 'Bus Delivery Handover' : 'Company Lunch Delivery'}
                          </span>
                          {isConfirmed && (
                            <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black px-2 py-0.5 rounded-md flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>ORDER ACCEPTED</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-stone-800 mt-1">
                          {order.customerName} ({order.customerEmpId})
                        </p>
                        <p className="text-[11px] text-stone-500">{order.customerPhone}</p>
                      </div>

                      <div className="text-right">
                        <span className="text-[9px] uppercase font-bold text-stone-400 block">
                          Handover Code
                        </span>
                        <span className="font-mono text-sm font-black text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 inline-block">
                          {order.handoverCode}
                        </span>
                      </div>
                    </div>

                    {/* Estimated Arrival / Handover Timing if Accepted */}
                    {order.estimatedDeliveryTime && (
                      <div className="bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl text-emerald-950 text-[11px] flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-semibold">Estimated Arrival / Delivery Time:</span>
                        </div>
                        <span className="font-black text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-300">
                          {order.estimatedDeliveryTime}
                        </span>
                      </div>
                    )}

                    {/* Operational Instruction Box */}
                    <div
                      className={`p-2.5 rounded-xl border text-[11px] ${
                        isBus
                          ? 'bg-orange-50/70 border-orange-200 text-orange-950'
                          : 'bg-amber-50/70 border-amber-200 text-amber-950'
                      }`}
                    >
                      {isBus ? (
                        <div className="space-y-1">
                          <div className="font-bold flex items-center gap-1">
                            <Bus className="w-3.5 h-3.5 text-orange-600" />
                            <span>Stop 1 Handover Instructions:</span>
                          </div>
                          <p className="leading-snug">
                            Hand package over at <strong>{order.stopName || 'Stop 1 Handover Point'}</strong> when {order.routeName} bus arrives after shift end!
                          </p>
                          {order.deliveryLocationNote && (
                            <p className="text-[10px] text-orange-800 italic">
                              Note: {order.deliveryLocationNote}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="font-bold flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                            <span>Workplace Lunch Delivery:</span>
                          </div>
                          <p className="leading-snug">
                            Target delivery: <strong>{order.lunchBreakTarget || 'Before Lunch Break'}</strong>.
                          </p>
                          {order.deliveryLocationNote && (
                            <p className="text-[10px] text-amber-800 italic">
                              Location: {order.deliveryLocationNote}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Items */}
                    <div className="text-[11px] text-stone-700 bg-stone-50 p-2 rounded-xl border border-stone-200/60 space-y-1">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span className="font-medium">
                            {item.quantity}x {item.name}
                          </span>
                          <span className="font-mono text-stone-900 font-semibold">
                            ₹{item.price * item.quantity}
                          </span>
                        </div>
                      ))}
                      <div className="pt-1 border-t border-stone-200 flex justify-between font-bold text-xs text-stone-900">
                        <span>Total Bill</span>
                        <span>₹{order.totalAmount}</span>
                      </div>
                    </div>

                    {/* Status Advance Action Button */}
                    <div className="pt-1 flex items-center justify-between gap-2">
                      <div className="text-[11px]">
                        <span className="text-stone-400 block text-[9px] uppercase font-bold">
                          Status
                        </span>
                        <span
                          className={`font-bold uppercase text-xs ${
                            order.status === 'confirmed'
                              ? 'text-emerald-700'
                              : order.status === 'placed'
                              ? 'text-red-600'
                              : order.status === 'delivered'
                              ? 'text-emerald-600'
                              : 'text-amber-700'
                          }`}
                        >
                          {order.status === 'confirmed'
                            ? 'Order Accepted'
                            : order.status === 'placed'
                            ? 'Awaiting Kitchen Acceptance'
                            : order.status.replace('_', ' ')}
                        </span>
                      </div>

                      {nextAction && (
                        <button
                          onClick={() => {
                            updateOrderStatus(order.id, nextAction.next);
                            if (order.status === 'placed') {
                              showToast(`Order #${order.id} Accepted! Customer status updated to 'Order Accepted'.`);
                            }
                          }}
                          className={`px-3.5 py-2 ${nextAction.color} hover:opacity-95 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all`}
                        >
                          <nextAction.icon className="w-3.5 h-3.5" />
                          <span>{nextAction.label}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ===================== TAB 2: MENU CUSTOMISATION / MENU MANAGEMENT ===================== */}
        {restaurantTab === 'menu' && (
          <div className="space-y-3.5 animate-in fade-in duration-150">
            {/* Header with Add Button */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-stone-900">Menu Customisation &amp; Management</h2>
                <p className="text-[10px] text-stone-500">
                  {activeRestaurant.name} · {menuItems.length} Dishes Published
                </p>
              </div>

              <button
                onClick={openAddDishModal}
                className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Item</span>
              </button>
            </div>

            {/* Quick Stats Bar */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-white p-2.5 rounded-xl border border-stone-200 shadow-2xs">
                <span className="text-[10px] text-stone-400 block font-medium uppercase">Total Items</span>
                <strong className="text-sm font-bold text-stone-900">{menuItems.length}</strong>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-stone-200 shadow-2xs">
                <span className="text-[10px] text-emerald-600 block font-medium uppercase">Active (In Stock)</span>
                <strong className="text-sm font-bold text-emerald-700">{totalInStock}</strong>
              </div>
              <button
                type="button"
                onClick={() => setIsOutOfStockOpen((prev) => !prev)}
                className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                  isOutOfStockOpen
                    ? 'bg-rose-100/90 border-rose-300 ring-2 ring-rose-400/40 shadow-xs'
                    : outOfStockItems.length > 0
                    ? 'bg-white hover:bg-rose-50/50 border-rose-200 shadow-2xs'
                    : 'bg-white border-stone-200 shadow-2xs'
                }`}
                title="Click to view/hide Out of Stock items"
              >
                <span className={`text-[10px] block font-medium uppercase ${outOfStockItems.length > 0 ? 'text-rose-600 font-bold' : 'text-stone-400'}`}>
                  Out of Stock
                </span>
                <strong className={`text-sm font-bold flex items-center justify-center gap-1 ${outOfStockItems.length > 0 ? 'text-rose-600' : 'text-stone-700'}`}>
                  <span>{outOfStockItems.length}</span>
                  {outOfStockItems.length > 0 && (
                    <span className="text-[9px] font-normal text-rose-500">
                      {isOutOfStockOpen ? '▲' : '▼'}
                    </span>
                  )}
                </strong>
              </button>
            </div>

            {/* Dedicated Out of Stock Card / Section */}
            <div
              className={`rounded-2xl border transition-all overflow-hidden ${
                outOfStockItems.length > 0
                  ? isOutOfStockOpen
                    ? 'bg-rose-50/80 border-rose-300 shadow-sm ring-1 ring-rose-300/60'
                    : 'bg-rose-50/50 border-rose-200 hover:border-rose-300 shadow-2xs'
                  : 'bg-emerald-50/50 border-emerald-200 shadow-2xs'
              }`}
            >
              {/* Card Header (Clickable) */}
              <div
                onClick={() => setIsOutOfStockOpen((prev) => !prev)}
                className="p-3.5 flex items-center justify-between cursor-pointer select-none transition-colors hover:bg-black/2"
                role="button"
                tabIndex={0}
                aria-expanded={isOutOfStockOpen}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      outOfStockItems.length > 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {outOfStockItems.length > 0 ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-stone-900">
                        Out of Stock Section
                      </h3>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded-md ${
                          outOfStockItems.length > 0
                            ? 'bg-rose-200 text-rose-900 border border-rose-300'
                            : 'bg-emerald-200 text-emerald-900 border border-emerald-300'
                        }`}
                      >
                        {outOfStockItems.length > 0 ? `${outOfStockItems.length} Unavailable` : '0 Out of Stock'}
                      </span>
                    </div>
                    <p className="text-[10px] text-stone-500 mt-0.5 truncate">
                      {outOfStockItems.length > 0
                        ? isOutOfStockOpen
                          ? 'Showing unavailable items. Click Restock to move back to active menu.'
                          : 'Click to view and restock unavailable items hidden from active menu.'
                        : 'All dishes are currently available for employee ordering.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 ml-2">
                  <span className="text-[11px] font-bold text-stone-700 bg-white border border-stone-200 px-2.5 py-1 rounded-xl shadow-2xs flex items-center gap-1 transition-transform">
                    <span>{isOutOfStockOpen ? 'Hide' : 'Open'}</span>
                    {isOutOfStockOpen ? (
                      <ChevronUp className="w-3.5 h-3.5 text-stone-600" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-stone-600" />
                    )}
                  </span>
                </div>
              </div>

              {/* Collapsible Out of Stock Content */}
              {isOutOfStockOpen && (
                <div className="px-3.5 pb-3.5 pt-1 border-t border-rose-200/80 space-y-2.5 animate-in fade-in duration-150">
                  {/* Small Search Bar inside Out of Stock Section */}
                  <div className="relative pt-1">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={outOfStockSearchQuery}
                      onChange={(e) => setOutOfStockSearchQuery(e.target.value)}
                      placeholder="Search unavailable items by name or category..."
                      className="w-full h-8 pl-8 pr-7 bg-white border border-rose-200 rounded-xl text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-rose-400 shadow-2xs"
                    />
                    {outOfStockSearchQuery && (
                      <button
                        onClick={() => setOutOfStockSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                        title="Clear search"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Unavailable Items List */}
                  {outOfStockItems.length === 0 ? (
                    <div className="p-4 bg-white rounded-xl border border-emerald-200 text-center space-y-1">
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
                      <p className="text-xs font-bold text-stone-800">No items out of stock</p>
                      <p className="text-[11px] text-stone-500">
                        All items are active and visible in the normal menu list below.
                      </p>
                    </div>
                  ) : filteredOutOfStockItems.length === 0 ? (
                    <div className="p-4 bg-white rounded-xl border border-rose-200 text-center space-y-1">
                      <Search className="w-5 h-5 text-stone-400 mx-auto" />
                      <p className="text-xs font-bold text-stone-700">No matching unavailable items</p>
                      <p className="text-[10px] text-stone-400">
                        No out of stock items found matching &quot;{outOfStockSearchQuery}&quot;
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
                      {filteredOutOfStockItems.map((item) => (
                        <div
                          key={item.id}
                          className="bg-white p-2.5 rounded-xl border border-rose-200 shadow-2xs flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            {/* Grayscale Food Image */}
                            <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-full h-full object-cover grayscale opacity-75"
                                referrerPolicy="no-referrer"
                              />
                              <span
                                className={`absolute top-1 left-1 w-2 h-2 rounded-full border border-white ${
                                  item.isVeg ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              <span className="absolute inset-x-0 bottom-0 bg-rose-950/80 text-[8px] font-bold text-rose-200 text-center py-0.2">
                                Paused
                              </span>
                            </div>

                            {/* Food Details */}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4 className="text-xs font-bold text-stone-900 truncate">
                                  {item.name}
                                </h4>
                                <span className="text-[9px] font-semibold bg-stone-100 text-stone-600 px-1.5 py-0.2 rounded border border-stone-200">
                                  {item.category}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[10px] text-stone-500 mt-0.5">
                                <span className="font-mono font-bold text-stone-800">₹{item.price}</span>
                                <span>·</span>
                                <span>⏱️ {item.prepTimeMinutes || 10}m</span>
                                <span>·</span>
                                <span>{item.isVeg ? '🌱 Veg' : '🍖 Non-Veg'}</span>
                              </div>
                            </div>
                          </div>

                          {/* Quick Restock Action */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                toggleMenuItemAvailability(activeRestaurant.id, item.id);
                                showToast(`Restocked "${item.name}"! Moved back to active menu list.`);
                              }}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-2xs flex items-center gap-1.5 transition-all"
                              title="Make item available again and move to active menu"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Restock</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditDishModal(item)}
                              className="p-1.5 text-stone-500 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-colors"
                              title="Edit item"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Active Menu Section Header */}
            <div className="flex items-center justify-between pt-1">
              <div>
                <h3 className="text-xs font-bold text-stone-900">
                  Active Menu Items ({filteredMenuItems.length})
                </h3>
                <p className="text-[10px] text-stone-500">
                  Items currently visible and available for employees to order.
                </p>
              </div>
            </div>

            {/* Search & Category Filter for Active Menu */}
            <div className="bg-white p-3 rounded-2xl border border-stone-200 shadow-xs space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={menuSearchQuery}
                  onChange={(e) => setMenuSearchQuery(e.target.value)}
                  placeholder="Search active dish name, ingredients or category..."
                  className="w-full h-8 pl-9 pr-7 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
                {menuSearchQuery && (
                  <button
                    onClick={() => setMenuSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                {['All', 'Lunch Meals', 'Quick Snacks', 'Beverages', 'Combos'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedMenuCategory(cat)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      selectedMenuCategory === cat
                        ? 'bg-stone-900 text-white shadow-2xs'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Menu Items List (Only In-Stock items) */}
            {filteredMenuItems.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-stone-200 text-center space-y-2">
                <Utensils className="w-8 h-8 text-stone-300 mx-auto" />
                <h4 className="text-xs font-bold text-stone-700">No active menu items</h4>
                <p className="text-[11px] text-stone-400 max-w-xs mx-auto">
                  {outOfStockItems.length > 0 && activeMenuItems.length === 0
                    ? `All ${outOfStockItems.length} items are marked Out of Stock. Open the Out of Stock section above to restock items.`
                    : 'Click "+ Add Item" to take a photo of your dish and add it to your kitchen menu.'}
                </p>
                {outOfStockItems.length > 0 && activeMenuItems.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => setIsOutOfStockOpen(true)}
                    className="mt-2 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-1.5"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>View Out of Stock Items ({outOfStockItems.length})</span>
                  </button>
                ) : (
                  <button
                    onClick={openAddDishModal}
                    className="mt-2 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add First Dish</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredMenuItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white p-3 rounded-2xl border border-stone-200 shadow-xs transition-all"
                  >
                    <div className="flex items-start gap-3">
                      {/* Dish Image */}
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <span
                          className={`absolute top-1 left-1 w-2.5 h-2.5 rounded-full border border-white ${
                            item.isVeg ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                          title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                        />
                      </div>

                      {/* Dish Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-1">
                          <div>
                            <h4 className="text-xs font-bold text-stone-900 leading-tight">
                              {item.name}
                            </h4>
                            <span className="text-[10px] text-amber-800 font-semibold bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200/60 inline-block mt-0.5">
                              {item.category}
                            </span>
                          </div>

                          <span className="text-xs font-bold text-stone-900 font-mono shrink-0">
                            ₹{item.price}
                          </span>
                        </div>

                        <p className="text-[10px] text-stone-500 line-clamp-1 mt-1">
                          {item.description}
                        </p>

                        <div className="text-[10px] text-stone-400 mt-0.5 flex items-center gap-2">
                          <span>⏱️ {item.prepTimeMinutes || 10} mins prep</span>
                          <span>·</span>
                          <span>{item.isVeg ? '🌱 Pure Veg' : '🍖 Non-Veg'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="mt-2.5 pt-2 border-t border-stone-100 flex items-center justify-between">
                      {/* Mark Out of Stock Button */}
                      <button
                        type="button"
                        onClick={() => {
                          toggleMenuItemAvailability(activeRestaurant.id, item.id);
                          showToast(`"${item.name}" moved to Out of Stock section.`);
                        }}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-colors bg-stone-100 hover:bg-rose-50 text-stone-700 hover:text-rose-700 border border-stone-200 hover:border-rose-200"
                        title="Click to mark this item Out of Stock (will move to Out of Stock section)"
                      >
                        <ToggleRight className="w-4 h-4 text-emerald-600" />
                        <span>In Stock (Mark Out of Stock)</span>
                      </button>

                      {/* Edit & Delete Buttons */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditDishModal(item)}
                          className="p-1.5 text-stone-600 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-colors text-xs font-semibold flex items-center gap-1"
                          title="Edit Dish"
                        >
                          <Pencil className="w-3.5 h-3.5 text-amber-700" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => setDeleteConfirmItem({ id: item.id, name: item.name })}
                          className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete Dish"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===================== TAB 3: ABOUT KITCHEN & CREDENTIALS ===================== */}
        {restaurantTab === 'about' && (
          <div className="space-y-3.5 animate-in fade-in duration-150">
            {/* Back Navigation Bar */}
            <div className="flex items-center justify-between">
              <button
                onClick={handleRestaurantGoBack}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-stone-900 bg-white hover:bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-xl shadow-xs transition-colors active:scale-95"
              >
                <ArrowLeft className="w-4 h-4 text-orange-600" />
                <span>Back to Live Orders</span>
              </button>
              <span className="text-[11px] text-stone-500 font-medium">About Kitchen</span>
            </div>

            {/* 1. Kitchen Master Profile Card */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="w-11 h-11 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center font-bold shrink-0 shadow-2xs">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h2 className="text-base font-bold text-stone-900 leading-tight">
                        {activeRestaurant.name}
                      </h2>
                      <span className="font-mono text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-md">
                        {activeRestaurant.id}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">{activeRestaurant.tagline || 'Verified Workplace Kitchen'}</p>
                  </div>
                </div>

                <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 shrink-0">
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span>Active</span>
                </span>
              </div>

              {/* Kitchen Operational Details Grid */}
              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-200/80">
                  <span className="text-[10px] text-stone-400 block font-medium">Cuisine Type</span>
                  <strong className="text-stone-800 text-xs font-semibold block mt-0.5">
                    {activeRestaurant.cuisine}
                  </strong>
                </div>
                <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-200/80">
                  <span className="text-[10px] text-stone-400 block font-medium">Contact Phone</span>
                  <strong className="text-stone-800 text-xs font-semibold block mt-0.5">
                    {activeRestaurant.phone || '+91 98000 00000'}
                  </strong>
                </div>
                <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-200/80">
                  <span className="text-[10px] text-stone-400 block font-medium">Operating Hours</span>
                  <strong className="text-stone-800 text-xs font-semibold block mt-0.5">
                    {activeRestaurant.operatingHours || '08:00 AM - 08:00 PM'}
                  </strong>
                </div>
                <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-200/80">
                  <span className="text-[10px] text-stone-400 block font-medium">Kitchen Rating</span>
                  <strong className="text-amber-700 text-xs font-bold block mt-0.5 flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    <span>{activeRestaurant.rating || 4.8} / 5.0 (Employee Rated)</span>
                  </strong>
                </div>
              </div>
            </div>

            {/* 2. Restaurant Login Credentials (Admin-Controlled) */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-stone-900 font-bold text-xs">
                  <KeyRound className="w-4 h-4 text-amber-600" />
                  <span>Kitchen Login Credentials</span>
                </div>
                <span className="text-[10px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md font-semibold">
                  Admin Managed
                </span>
              </div>

              <p className="text-[11px] text-stone-500">
                These credentials were created and assigned by the Administrator. Use them to access this kitchen dashboard:
              </p>

              <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-2 text-xs font-mono">
                {/* Unique Restaurant ID */}
                <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-stone-200">
                  <div>
                    <span className="text-[9px] text-stone-400 block uppercase font-sans font-bold">
                      Unique Restaurant ID
                    </span>
                    <strong className="text-stone-900 font-bold">{activeRestaurant.id}</strong>
                  </div>
                  <button
                    onClick={() => copyToClipboard(activeRestaurant.id, 'id')}
                    className="p-1.5 text-stone-500 hover:text-amber-800 hover:bg-amber-50 rounded-lg text-xs flex items-center gap-1 font-sans font-semibold transition-colors"
                    title="Copy ID"
                  >
                    {copiedField === 'id' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedField === 'id' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                {/* Password with Show/Hide */}
                <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-stone-200">
                  <div>
                    <span className="text-[9px] text-stone-400 block uppercase font-sans font-bold">
                      Assigned Password
                    </span>
                    <strong className="text-stone-900 font-bold">
                      {showPassword ? (activeRestaurant.password || 'Chef@QuickBite') : '••••••••••••'}
                    </strong>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1.5 text-stone-500 hover:text-stone-800 hover:bg-stone-100 rounded-lg transition-colors"
                      title={showPassword ? 'Hide Password' : 'Show Password'}
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => copyToClipboard(activeRestaurant.password || 'Chef@QuickBite', 'pass')}
                      className="p-1.5 text-stone-500 hover:text-amber-800 hover:bg-amber-50 rounded-lg text-xs flex items-center gap-1 font-sans font-semibold transition-colors"
                      title="Copy Password"
                    >
                      {copiedField === 'pass' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedField === 'pass' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200/80 text-[10px] text-stone-500 flex items-start gap-2">
                <Info className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                <p className="leading-snug">
                  If password reset or credential changes are required, contact your Platform Administrator.
                </p>
              </div>

              <button
                onClick={logout}
                className="w-full py-2.5 bg-stone-100 hover:bg-rose-50 hover:text-rose-600 text-stone-700 font-bold text-xs rounded-xl transition-colors border border-stone-200 flex items-center justify-center gap-1.5 mt-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout from Kitchen</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* ===================== MODAL: ADD / CUSTOMISE DISH ===================== */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-2xl p-4 sm:p-5 shadow-2xl border border-stone-200 my-auto max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between pb-2.5 border-b border-stone-100 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                  <Utensils className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    {editingItemId ? 'Edit Menu Item' : 'Add New Menu Item'}
                  </h3>
                  <p className="text-[10px] text-stone-500">
                    Visible immediately to ordering employees
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowItemModal(false)}
                className="text-stone-400 hover:text-stone-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDish} className="overflow-y-auto space-y-3 pt-3 text-xs pr-1 flex-1">
              {/* Image Upload Section: Camera or Gallery */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-stone-800">
                  Food Photo (Take photo or upload)
                </label>

                <div className="flex items-center gap-3">
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-stone-100 border border-stone-300 shrink-0 shadow-2xs">
                    <img
                      src={imagePreview}
                      alt="Food preview"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  <div className="flex-1 space-y-1.5">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="py-1.5 px-2 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 transition-colors active:scale-95 shadow-2xs"
                      >
                        <Camera className="w-3.5 h-3.5 text-amber-700" />
                        <span>Camera</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => galleryInputRef.current?.click()}
                        className="py-1.5 px-2 bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-800 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 transition-colors active:scale-95 shadow-2xs"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-stone-600" />
                        <span>Gallery</span>
                      </button>
                    </div>

                    {/* Quick Preset Selector */}
                    <div className="text-[10px] text-stone-500">
                      <span>Or pick preset:</span>
                      <div className="flex gap-1 mt-1 overflow-x-auto no-scrollbar">
                        {PRESET_FOOD_IMAGES.map((preset, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setItemImage(preset.url);
                              setImagePreview(preset.url);
                            }}
                            className="text-[9px] px-1.5 py-0.5 bg-stone-50 hover:bg-amber-50 border border-stone-200 rounded whitespace-nowrap"
                          >
                            {preset.name.split(' ')[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Item Name */}
              <div>
                <label className="block text-[11px] font-bold text-stone-800 mb-0.5">
                  Food / Dish Name *
                </label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Special Paneer Thali Bowl"
                  className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-semibold text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              {/* Category and Price */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-stone-800 mb-0.5">
                    Category *
                  </label>
                  <select
                    value={itemCategory}
                    onChange={(e) =>
                      setItemCategory(
                        e.target.value as 'Lunch Meals' | 'Quick Snacks' | 'Beverages' | 'Combos'
                      )
                    }
                    className="w-full h-8 px-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  >
                    <option value="Lunch Meals">Lunch Meals</option>
                    <option value="Quick Snacks">Quick Snacks</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Combos">Combos</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-800 mb-0.5">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    required
                    value={itemPrice}
                    onChange={(e) => setItemPrice(Number(e.target.value))}
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-bold text-stone-900"
                  />
                </div>
              </div>

              {/* Veg / Non-Veg & Prep Time */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-stone-800 mb-0.5">
                    Dietary Type
                  </label>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setItemIsVeg(true)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 border transition-all ${
                        itemIsVeg
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-400 shadow-2xs'
                          : 'bg-stone-50 text-stone-600 border-stone-200'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span>Veg</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemIsVeg(false)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 border transition-all ${
                        !itemIsVeg
                          ? 'bg-rose-50 text-rose-900 border-rose-400 shadow-2xs'
                          : 'bg-stone-50 text-stone-600 border-stone-200'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      <span>Non-Veg</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-800 mb-0.5">
                    Prep Time (Mins)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={itemPrepTime}
                    onChange={(e) => setItemPrepTime(Number(e.target.value))}
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-[11px] font-bold text-stone-800 mb-0.5">
                  Description / Ingredients
                </label>
                <textarea
                  rows={2}
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  placeholder="e.g. Served with 2 warm rotis, fragrant basmati rice, dal tadka, and salad."
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 resize-none"
                />
              </div>

              {/* Initial Availability */}
              <div className="flex items-center justify-between p-2.5 bg-stone-50 rounded-xl border border-stone-200">
                <div>
                  <span className="font-bold text-stone-900 block text-xs">Item Availability</span>
                  <span className="text-[10px] text-stone-500">Enable if ready to accept orders</span>
                </div>
                <button
                  type="button"
                  onClick={() => setItemAvailable(!itemAvailable)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                    itemAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {itemAvailable ? 'In Stock' : 'Sold Out'}
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2 border-t border-stone-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowItemModal(false)}
                  className="flex-1 py-2.5 bg-stone-100 text-stone-700 text-xs rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs rounded-xl font-bold shadow-xs flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{editingItemId ? 'Save Changes' : 'Publish Dish'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: DELETE DISH CONFIRM ===================== */}
      {deleteConfirmItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-4 shadow-xl border border-stone-200">
            <div className="flex items-center gap-2 text-rose-600 mb-2">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-bold text-stone-900">Delete Menu Item?</h3>
            </div>
            <p className="text-xs text-stone-600 mb-3">
              Are you sure you want to remove <strong>{deleteConfirmItem.name}</strong> from your menu?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmItem(null)}
                className="flex-1 py-2 bg-stone-100 text-stone-700 text-xs rounded-xl font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeRestaurant) {
                    deleteMenuItem(activeRestaurant.id, deleteConfirmItem.id);
                    showToast(`Removed "${deleteConfirmItem.name}" from menu.`);
                  }
                  setDeleteConfirmItem(null);
                }}
                className="flex-1 py-2 bg-rose-600 text-white text-xs rounded-xl font-bold flex items-center justify-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Restaurant Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-stone-900 text-stone-400 border-t border-stone-800 max-w-[420px] mx-auto grid grid-cols-3 items-center h-14">
        <button
          onClick={() => navigateRestaurantTab('orders')}
          className={`flex flex-col items-center justify-center h-full transition-colors relative ${
            restaurantTab === 'orders' ? 'text-orange-400 font-bold' : 'text-stone-400'
          }`}
        >
          <Store className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">Live Orders</span>
          {restaurantOrders.length > 0 && (
            <span className="absolute top-2 right-8 w-2 h-2 rounded-full bg-orange-500" />
          )}
        </button>

        <button
          onClick={() => navigateRestaurantTab('menu')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            restaurantTab === 'menu' ? 'text-orange-400 font-bold' : 'text-stone-400'
          }`}
        >
          <Utensils className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">Menu Management</span>
        </button>

        <button
          onClick={() => navigateRestaurantTab('about')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            restaurantTab === 'about' ? 'text-orange-400 font-bold' : 'text-stone-400'
          }`}
        >
          <Info className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">About Kitchen</span>
        </button>
      </nav>
    </div>
  );
};
