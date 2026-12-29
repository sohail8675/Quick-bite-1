import React, { useState } from 'react';
import {
  X,
  Store,
  Phone,
  Building2,
  Bus,
  MapPin,
  Clock,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Trash2,
  Pencil,
  ShoppingBag,
  Star,
  Utensils,
  CheckCircle2,
  ExternalLink,
  Calendar,
  Layers,
  Search,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Restaurant, Company, BusRoute, Order, MenuItem } from '../../types';

interface RestaurantDetailsModalProps {
  restaurant: Restaurant;
  company?: Company;
  route?: BusRoute;
  orders: Order[];
  onClose: () => void;
  onDelete: (id: string) => void;
  onOpenKitchen: (id: string, pass: string) => void;
  onUpdate?: (id: string, updates: Partial<Restaurant>) => void;
  onToggleMenuItem?: (restaurantId: string, menuItemId: string) => void;
}

export const RestaurantDetailsModal: React.FC<RestaurantDetailsModalProps> = ({
  restaurant,
  company,
  route,
  orders,
  onClose,
  onDelete,
  onOpenKitchen,
  onUpdate,
  onToggleMenuItem,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(restaurant.name);
  const [editTagline, setEditTagline] = useState(restaurant.tagline);
  const [editCuisine, setEditCuisine] = useState(restaurant.cuisine);
  const [editPhone, setEditPhone] = useState(restaurant.phone);
  const [editHours, setEditHours] = useState(restaurant.operatingHours);
  const [editPassword, setEditPassword] = useState(restaurant.password);

  const [isOutOfStockOpen, setIsOutOfStockOpen] = useState(false);
  const [outOfStockSearch, setOutOfStockSearch] = useState('');
  const [activeMenuSearch, setActiveMenuSearch] = useState('');

  // Stop assigned to restaurant
  const assignedStop = route?.stops.find((s) => s.id === restaurant.stopId) || route?.stops?.[0];

  // Kitchen orders
  const kitchenOrders = orders.filter((o) => o.restaurantId === restaurant.id);
  const totalRevenue = kitchenOrders.reduce((sum, o) => sum + o.subtotal, 0);
  const activeOrders = kitchenOrders.filter((o) => !['delivered', 'cancelled'].includes(o.status));

  // Menu calculations
  const menuItems = restaurant.menu || [];
  const vegCount = menuItems.filter((m) => m.isVeg).length;
  const nonVegCount = menuItems.length - vegCount;
  const outOfStockItems = menuItems.filter((m) => !m.available);
  const activeItems = menuItems.filter((m) => m.available);

  const filteredActiveItems = activeItems.filter((item) => {
    if (!activeMenuSearch.trim()) return true;
    const q = activeMenuSearch.toLowerCase().trim();
    return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
  });

  const filteredOutOfStockItems = outOfStockItems.filter((item) => {
    if (!outOfStockSearch.trim()) return true;
    const q = outOfStockSearch.toLowerCase().trim();
    return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
  });

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdate) {
      onUpdate(restaurant.id, {
        name: editName.trim(),
        tagline: editTagline.trim(),
        cuisine: editCuisine.trim(),
        phone: editPhone.trim(),
        operatingHours: editHours.trim(),
        password: editPassword.trim(),
      });
    }
    setIsEditing(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-stone-50 w-full max-w-lg rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh] my-auto">
        {/* Modal Header */}
        <div className="bg-stone-900 text-white p-4.5 sm:p-5 flex items-start justify-between relative">
          <div className="flex items-start gap-3.5">
            <div className="w-13 h-13 rounded-2xl bg-orange-500/20 border border-orange-500/30 text-orange-400 flex items-center justify-center font-bold text-lg shrink-0 shadow-inner">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  {restaurant.name}
                </h2>
                <span className="font-mono text-xs font-bold bg-orange-500/20 text-orange-300 border border-orange-500/40 px-2 py-0.5 rounded-lg">
                  {restaurant.id}
                </span>
                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-md uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  {restaurant.status || 'Active'}
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-1 flex items-center gap-1.5 flex-wrap">
                <span>{restaurant.cuisine}</span>
                <span className="text-stone-600">·</span>
                <span className="text-amber-300/90 font-medium">{company?.name || 'Company Assigned'}</span>
                <span className="text-stone-600">·</span>
                <span className="flex items-center gap-0.5 text-amber-400 font-bold">
                  <Star className="w-3 h-3 fill-amber-400" />
                  {restaurant.rating}
                </span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-stone-400 hover:text-white bg-stone-800 hover:bg-stone-700 p-2 rounded-xl transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-white p-2.5 rounded-2xl border border-stone-200 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                Total Orders
              </span>
              <span className="text-sm font-extrabold text-stone-900">{kitchenOrders.length}</span>
            </div>
            <div className="bg-white p-2.5 rounded-2xl border border-stone-200 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                Revenue Generated
              </span>
              <span className="text-sm font-extrabold text-orange-700">₹{totalRevenue}</span>
            </div>
            <div className="bg-white p-2.5 rounded-2xl border border-stone-200 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                Active Orders
              </span>
              <span className="text-sm font-extrabold text-emerald-700">{activeOrders.length}</span>
            </div>
          </div>

          {/* Quick Action: Open Kitchen Portal */}
          <div className="bg-gradient-to-r from-orange-500 to-amber-500 p-3.5 rounded-2xl text-white shadow-sm flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-xs">Direct Kitchen Management Portal</div>
              <p className="text-[11px] text-white/80 mt-0.5">
                Access live order queue, cooking states, and menu toggles directly.
              </p>
            </div>
            <button
              onClick={() => onOpenKitchen(restaurant.id, restaurant.password)}
              className="px-3 py-1.5 bg-stone-950 hover:bg-black text-amber-400 font-bold text-xs rounded-xl flex items-center gap-1.5 shrink-0 shadow-xs transition-transform active:scale-95"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Portal</span>
            </button>
          </div>

          {/* Edit Form Mode */}
          {isEditing && (
            <form onSubmit={handleSaveEdit} className="bg-white p-4 rounded-2xl border border-orange-300 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                <span className="font-bold text-stone-900 text-xs flex items-center gap-1.5">
                  <Pencil className="w-3.5 h-3.5 text-orange-600" />
                  Edit Kitchen Information
                </span>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="text-stone-400 hover:text-stone-600 text-[11px]"
                >
                  Cancel
                </button>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">Kitchen Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">Tagline</label>
                <input
                  type="text"
                  value={editTagline}
                  onChange={(e) => setEditTagline(e.target.value)}
                  className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">Cuisine Style</label>
                  <input
                    type="text"
                    required
                    value={editCuisine}
                    onChange={(e) => setEditCuisine(e.target.value)}
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">Operating Hours</label>
                  <input
                    type="text"
                    value={editHours}
                    onChange={(e) => setEditHours(e.target.value)}
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">Login Password</label>
                  <input
                    type="text"
                    required
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-1.5 bg-stone-100 text-stone-700 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl text-xs shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}

          {/* CARD 1: Kitchen Profile & Contact */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <div className="flex items-center gap-1.5 text-stone-900 font-bold text-xs">
                <Store className="w-3.5 h-3.5 text-orange-600" />
                <span>Kitchen Profile &amp; Contact</span>
              </div>
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="text-[11px] font-semibold text-orange-700 hover:text-orange-800 flex items-center gap-1 bg-orange-50 hover:bg-orange-100 px-2 py-0.5 rounded-lg transition-colors"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}
            </div>

            <p className="text-[11px] text-stone-600 bg-stone-50 p-2 rounded-xl border border-stone-100 italic">
              &quot;{restaurant.tagline}&quot;
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                  Cuisine Specialty
                </span>
                <span className="font-bold text-stone-900 text-xs">{restaurant.cuisine}</span>
              </div>

              <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                  Direct Kitchen Phone
                </span>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900 text-xs flex items-center gap-1">
                    <Phone className="w-3 h-3 text-stone-400" />
                    {restaurant.phone}
                  </span>
                  <button
                    onClick={() => handleCopy(restaurant.phone, 'phone')}
                    className="text-stone-400 hover:text-stone-700 p-1"
                    title="Copy Phone"
                  >
                    {copied === 'phone' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                  Operating Hours
                </span>
                <span className="font-medium text-stone-800 text-xs flex items-center gap-1">
                  <Clock className="w-3 h-3 text-stone-400" />
                  {restaurant.operatingHours}
                </span>
              </div>

              <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                  Onboarding Date
                </span>
                <span className="font-medium text-stone-800 text-xs flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-stone-400" />
                  {restaurant.createdAt || 'March 2026'}
                </span>
              </div>
            </div>
          </div>

          {/* CARD 2: Credentials & Access Control */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs space-y-3">
            <div className="flex items-center gap-1.5 text-stone-900 font-bold text-xs pb-2 border-b border-stone-100">
              <KeyRound className="w-3.5 h-3.5 text-amber-600" />
              <span>Kitchen Credentials &amp; Portal Login</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="bg-amber-50/70 p-2.5 rounded-xl border border-amber-200/80">
                <span className="text-[10px] uppercase font-bold text-amber-800 block mb-0.5">
                  Login ID (Restaurant ID)
                </span>
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-stone-900 text-xs">{restaurant.id}</span>
                  <button
                    onClick={() => handleCopy(restaurant.id, 'restid')}
                    className="text-amber-800 hover:text-amber-950 p-1"
                    title="Copy ID"
                  >
                    {copied === 'restid' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="bg-amber-50/70 p-2.5 rounded-xl border border-amber-200/80">
                <span className="text-[10px] uppercase font-bold text-amber-800 block mb-0.5">
                  Login Password
                </span>
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-stone-900 text-xs">
                    {showPassword ? restaurant.password : '••••••••'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-amber-800 hover:text-amber-950 p-1"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => handleCopy(restaurant.password, 'pass')}
                      className="text-amber-800 hover:text-amber-950 p-1"
                      title="Copy Password"
                    >
                      {copied === 'pass' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* CARD 3: Company & Transit Assignment */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs space-y-3">
            <div className="flex items-center gap-1.5 text-stone-900 font-bold text-xs pb-2 border-b border-stone-100">
              <Building2 className="w-3.5 h-3.5 text-amber-600" />
              <span>Assigned Company &amp; Transit Route</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2 bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                <div>
                  <span className="font-bold text-stone-900 text-xs">
                    {company?.name || 'Company Not Mapped'}
                  </span>
                  <p className="text-[11px] text-stone-500 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-amber-600 shrink-0" />
                    <span>{company?.address || 'Campus Location'}</span>
                  </p>
                </div>
                {company?.code && (
                  <span className="font-mono text-[10px] font-bold bg-amber-100 text-amber-900 px-1.5 py-0.2 rounded border border-amber-300">
                    {company.code}
                  </span>
                )}
              </div>

              {route ? (
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900 text-xs flex items-center gap-1.5">
                      <Bus className="w-3.5 h-3.5 text-orange-600" />
                      {route.busNumber ? `${route.busNumber} · ` : ''}{route.routeNumber} ({route.name})
                    </span>
                    <span className="text-[10px] font-bold bg-stone-200 text-stone-800 px-1.5 py-0.5 rounded">
                      {route.departureTime}
                    </span>
                  </div>

                  {assignedStop && (
                    <div className="p-2 bg-amber-50/80 rounded-lg border border-amber-200 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="font-bold text-amber-950 text-xs block">
                          Handover Stop: {assignedStop.name}
                        </span>
                        <p className="text-[10px] text-amber-900/80 mt-0.5">
                          Landmark: {assignedStop.landmark} (ETA: +{assignedStop.estimatedMinutesFromDeparture} min from departure)
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-100 text-center text-xs text-stone-400">
                  No bus route assigned to this kitchen.
                </div>
              )}
            </div>
          </div>

          {/* CARD 4: Live Menu Catalog */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <div className="flex items-center gap-1.5 text-stone-900 font-bold text-xs">
                <Utensils className="w-3.5 h-3.5 text-orange-600" />
                <span>Menu Catalog ({menuItems.length} items)</span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                  🌱 {vegCount} Veg
                </span>
                {nonVegCount > 0 && (
                  <span className="text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                    🍗 {nonVegCount} Non-Veg
                  </span>
                )}
              </div>
            </div>

            {/* Quick Out of Stock Section */}
            <div
              className={`rounded-xl border transition-all overflow-hidden ${
                outOfStockItems.length > 0
                  ? isOutOfStockOpen
                    ? 'bg-rose-50/80 border-rose-300 shadow-xs'
                    : 'bg-rose-50/50 border-rose-200 hover:border-rose-300'
                  : 'bg-emerald-50/50 border-emerald-200'
              }`}
            >
              <div
                onClick={() => setIsOutOfStockOpen((prev) => !prev)}
                className="p-3 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      outOfStockItems.length > 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {outOfStockItems.length > 0 ? (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-stone-900">Out of Stock Items</span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                          outOfStockItems.length > 0
                            ? 'bg-rose-200 text-rose-900 border border-rose-300'
                            : 'bg-emerald-200 text-emerald-900 border border-emerald-300'
                        }`}
                      >
                        {outOfStockItems.length > 0 ? `${outOfStockItems.length} Unavailable` : '0 Out of Stock'}
                      </span>
                    </div>
                    <p className="text-[10px] text-stone-500">
                      {outOfStockItems.length > 0
                        ? 'Click to view unavailable items hidden from active list.'
                        : 'All dishes are in stock.'}
                    </p>
                  </div>
                </div>

                <span className="text-[10px] font-bold text-stone-700 bg-white border border-stone-200 px-2 py-0.5 rounded-lg shadow-2xs flex items-center gap-1">
                  <span>{isOutOfStockOpen ? 'Hide' : 'Open'}</span>
                  {isOutOfStockOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </span>
              </div>

              {isOutOfStockOpen && (
                <div className="px-3 pb-3 pt-1 border-t border-rose-200/80 space-y-2">
                  {/* Small Search Bar inside Out of Stock Section */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={outOfStockSearch}
                      onChange={(e) => setOutOfStockSearch(e.target.value)}
                      placeholder="Search unavailable items..."
                      className="w-full h-7 pl-7 pr-6 bg-white border border-rose-200 rounded-lg text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-rose-400"
                    />
                    {outOfStockSearch && (
                      <button
                        onClick={() => setOutOfStockSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {outOfStockItems.length === 0 ? (
                    <p className="text-xs text-stone-500 text-center py-2">No out of stock items.</p>
                  ) : filteredOutOfStockItems.length === 0 ? (
                    <p className="text-xs text-stone-500 text-center py-2">No matches for &quot;{outOfStockSearch}&quot;</p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {filteredOutOfStockItems.map((item) => (
                        <div
                          key={item.id}
                          className="p-2 bg-white rounded-lg border border-rose-200 shadow-2xs flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${item.isVeg ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                              <span className="font-bold text-stone-900 text-xs truncate">{item.name}</span>
                              <span className="font-mono text-xs font-bold text-stone-700">₹{item.price}</span>
                            </div>
                            <span className="text-[10px] text-stone-500">{item.category}</span>
                          </div>

                          {onToggleMenuItem && (
                            <button
                              type="button"
                              onClick={() => onToggleMenuItem(restaurant.id, item.id)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded-lg shadow-2xs flex items-center gap-1 shrink-0"
                            >
                              <Check className="w-3 h-3" />
                              <span>Restock</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Active Items Section */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-900">
                  Active Items ({activeItems.length})
                </span>
              </div>

              {/* Search active items */}
              {activeItems.length > 3 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={activeMenuSearch}
                    onChange={(e) => setActiveMenuSearch(e.target.value)}
                    placeholder="Search active menu items..."
                    className="w-full h-7 pl-7 pr-6 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                  {activeMenuSearch && (
                    <button
                      onClick={() => setActiveMenuSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}

              {filteredActiveItems.length === 0 ? (
                <p className="text-xs text-stone-400 text-center py-3">
                  {outOfStockItems.length > 0 && activeItems.length === 0
                    ? 'All items are currently marked Out of Stock.'
                    : 'No active menu items found.'}
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                  {filteredActiveItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-xl border border-stone-200 bg-stone-50 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${item.isVeg ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                          <span className="font-bold text-stone-900 text-xs truncate">{item.name}</span>
                          <span className="font-extrabold text-stone-900 text-xs">₹{item.price}</span>
                        </div>
                        <p className="text-[10px] text-stone-500 mt-0.5 line-clamp-1">{item.description}</p>
                        <div className="flex items-center gap-2 mt-1 text-[9px] text-stone-400">
                          <span>Category: {item.category}</span>
                          <span>·</span>
                          <span>Prep: {item.prepTimeMinutes}m</span>
                        </div>
                      </div>

                      {onToggleMenuItem && (
                        <button
                          type="button"
                          onClick={() => onToggleMenuItem(restaurant.id, item.id)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 transition-colors bg-emerald-100 text-emerald-800 hover:bg-rose-100 hover:text-rose-800"
                          title="Click to mark item out of stock"
                        >
                          In Stock
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Action Footer */}
        <div className="bg-white p-3.5 sm:p-4 border-t border-stone-200 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Are you sure you want to delete kitchen ${restaurant.name} (${restaurant.id})?`)) {
                onDelete(restaurant.id);
                onClose();
              }
            }}
            className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 active:scale-95"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Kitchen</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenKitchen(restaurant.id, restaurant.password)}
              className="px-3.5 py-2 bg-orange-100 hover:bg-orange-200 text-orange-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors active:scale-95"
            >
              <Store className="w-3.5 h-3.5 text-orange-600" />
              <span>Login as Kitchen</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors active:scale-95"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
