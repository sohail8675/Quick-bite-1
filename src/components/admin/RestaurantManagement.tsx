import React, { useState, useMemo } from 'react';
import {
  Store,
  Search,
  Filter,
  FileSpreadsheet,
  Download,
  Plus,
  Eye,
  Trash2,
  Phone,
  Building2,
  Bus,
  ShoppingBag,
  CheckCircle2,
  X,
  Clock,
  KeyRound,
  Copy,
  Check,
  Star,
  Utensils,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Restaurant, Company, BusRoute } from '../../types';
import { RestaurantDetailsModal } from './RestaurantDetailsModal';
import { ExcelImportModal } from './ExcelImportModal';
import { exportRestaurantsToExcel } from '../../utils/excelUtils';

export const RestaurantManagement: React.FC = () => {
  const {
    restaurants,
    companies,
    routes,
    orders,
    onboardRestaurant,
    updateRestaurant,
    deleteRestaurant,
    bulkAddCustomers,
    bulkAddRestaurants,
    loginRestaurant,
    toggleMenuItemAvailability,
  } = useApp();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState<string>('ALL');
  const [selectedCuisineFilter, setSelectedCuisineFilter] = useState<string>('ALL');

  // Modals state
  const [selectedRestaurantForView, setSelectedRestaurantForView] = useState<Restaurant | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Manual onboard form state
  const [restName, setRestName] = useState('');
  const [restTagline, setRestTagline] = useState('');
  const [restCuisine, setRestCuisine] = useState('North Indian & Thali');
  const [restPhone, setRestPhone] = useState('');
  const [restHours, setRestHours] = useState('08:00 AM - 08:00 PM');
  const [restCompanyId, setRestCompanyId] = useState(companies[0]?.id || '');
  const [restRouteId, setRestRouteId] = useState(routes[0]?.id || '');
  const [restStopId, setRestStopId] = useState('');
  const [restCustomId, setRestCustomId] = useState('');
  const [restPassword, setRestPassword] = useState('');

  // Notification banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Available routes for selected company in onboard modal
  const formCompanyRoutes = useMemo(() => {
    return routes.filter((r) => r.companyId === restCompanyId);
  }, [routes, restCompanyId]);

  const formRouteStops = useMemo(() => {
    const r = routes.find((ro) => ro.id === restRouteId);
    return r?.stops || [];
  }, [routes, restRouteId]);

  // Unique list of cuisines for filtering
  const cuisinesList = useMemo(() => {
    const set = new Set<string>();
    restaurants.forEach((r) => {
      if (r.cuisine) set.add(r.cuisine);
    });
    return Array.from(set);
  }, [restaurants]);

  // Filtered restaurant list
  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((r) => {
      // Company filter
      if (selectedCompanyFilter !== 'ALL' && r.companyId !== selectedCompanyFilter) {
        return false;
      }

      // Cuisine filter
      if (selectedCuisineFilter !== 'ALL' && r.cuisine !== selectedCuisineFilter) {
        return false;
      }

      // Search query
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const comp = companies.find((co) => co.id === r.companyId);
      const rt = routes.find((ro) => ro.id === r.routeId);
      const st = rt?.stops.find((s) => s.id === r.stopId);

      return (
        r.name.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.phone.includes(q) ||
        (comp && (comp.name.toLowerCase().includes(q) || comp.code.toLowerCase().includes(q))) ||
        (rt && (rt.name.toLowerCase().includes(q) || rt.routeNumber.toLowerCase().includes(q))) ||
        (st && st.name.toLowerCase().includes(q))
      );
    });
  }, [restaurants, companies, routes, searchQuery, selectedCompanyFilter, selectedCuisineFilter]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Handle Manual Onboard Form
  const handleOnboardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restName.trim() || !restCompanyId || !restRouteId) return;

    const routeObj = routes.find((r) => r.id === restRouteId);
    const finalStopId = restStopId || routeObj?.stops[0]?.id || `stop-${Date.now()}-1`;

    const created = onboardRestaurant({
      id: restCustomId.trim() ? restCustomId.trim().toUpperCase() : undefined,
      password: restPassword.trim() || undefined,
      name: restName.trim(),
      tagline: restTagline.trim() || `${restCuisine} freshly prepared for commuters`,
      cuisine: restCuisine.trim(),
      phone: restPhone.trim() || '9876500000',
      companyId: restCompanyId,
      routeId: restRouteId,
      stopId: finalStopId,
      operatingHours: restHours.trim() || '08:00 AM - 08:00 PM',
    });

    setShowOnboardModal(false);
    setRestName('');
    setRestTagline('');
    setRestCustomId('');
    setRestPassword('');
    setToastMessage(`Kitchen "${created.name}" (${created.id}) onboarded successfully!`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleExport = () => {
    exportRestaurantsToExcel(restaurants, companies, routes);
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* Toast Banner */}
      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-300 p-3.5 rounded-2xl shadow-xs flex items-start gap-2.5 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="text-xs font-bold text-emerald-950">Success</div>
            <div className="text-[11px] text-emerald-800 mt-0.5">{toastMessage}</div>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-emerald-700 hover:text-emerald-900 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Bar with Counters & Main Actions */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Store className="w-4 h-4 text-orange-600" />
              <span>Restaurant &amp; Kitchen Management</span>
            </h2>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Manage food partner onboardings, route stops, login credentials, and bulk catalog sync
            </p>
          </div>

          {/* Action Buttons: Excel Import, Export, Onboard Manual */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowImportModal(true)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs active:scale-95"
              title="Bulk import kitchens from Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel Import</span>
            </button>

            <button
              onClick={handleExport}
              className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs rounded-xl flex items-center gap-1 transition-colors"
              title="Export all restaurants to Excel spreadsheet"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>

            <button
              onClick={() => setShowOnboardModal(true)}
              className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Onboard Kitchen</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Pills */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1 border-t border-stone-100">
          <div className="bg-stone-50 p-2 rounded-xl border border-stone-100">
            <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
              Total Kitchens
            </span>
            <span className="text-sm font-extrabold text-stone-900">{restaurants.length}</span>
          </div>
          <div className="bg-orange-50/70 p-2 rounded-xl border border-orange-200/60">
            <span className="text-[10px] uppercase font-bold text-orange-800 block mb-0.5">
              Menu Items Active
            </span>
            <span className="text-sm font-extrabold text-orange-950">
              {restaurants.reduce((acc, r) => acc + r.menu.length, 0)}
            </span>
          </div>
          <div className="bg-amber-50/70 p-2 rounded-xl border border-amber-200/60">
            <span className="text-[10px] uppercase font-bold text-amber-800 block mb-0.5">
              Workplaces Served
            </span>
            <span className="text-sm font-extrabold text-amber-950">{companies.length}</span>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by kitchen name, Restaurant ID (e.g. REST-CHPLAY-01), cuisine, or route..."
            className="w-full h-9 pl-9 pr-8 bg-stone-50 border border-stone-300 rounded-xl text-xs font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition-all shadow-2xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filters Bar: Company & Cuisine */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          <button
            onClick={() => setSelectedCompanyFilter('ALL')}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-colors flex items-center gap-1 ${
              selectedCompanyFilter === 'ALL'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <Filter className="w-3 h-3" />
            <span>All Companies ({restaurants.length})</span>
          </button>

          {companies.map((comp) => {
            const count = restaurants.filter((r) => r.companyId === comp.id).length;
            return (
              <button
                key={comp.id}
                onClick={() => setSelectedCompanyFilter(comp.id)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  selectedCompanyFilter === comp.id
                    ? 'bg-amber-500 text-stone-950 font-bold shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {comp.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Restaurant Cards List */}
      {filteredRestaurants.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-2xl border border-stone-200 text-xs text-stone-400 space-y-2">
          <Store className="w-8 h-8 text-stone-300 mx-auto" />
          <p className="font-semibold text-stone-600">No restaurants found matching your filter.</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCompanyFilter('ALL');
              setSelectedCuisineFilter('ALL');
            }}
            className="text-amber-700 underline text-[11px] font-medium"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRestaurants.map((rest) => {
            const comp = companies.find((co) => co.id === rest.companyId);
            const rt = routes.find((ro) => ro.id === rest.routeId);
            const st = rt?.stops.find((s) => s.id === rest.stopId) || rt?.stops[0];
            const kitchenOrders = orders.filter((o) => o.restaurantId === rest.id);

            return (
              <div
                key={rest.id}
                className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs hover:shadow-md hover:border-orange-400 transition-all duration-150 space-y-3 group"
              >
                {/* Top Row: Icon, Name, ID, Cuisine, Delete */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                      <Store className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-stone-900 group-hover:text-orange-900 transition-colors">
                          {rest.name}
                        </h3>
                        <span className="font-mono text-[10px] font-bold bg-orange-100 text-orange-900 border border-orange-300 px-1.5 py-0.5 rounded">
                          {rest.id}
                        </span>
                        <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 px-1.5 py-0.2 rounded uppercase">
                          {rest.status || 'Active'}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>{rest.cuisine}</span>
                        <span className="text-stone-300">·</span>
                        <span className="text-stone-700 font-medium">📞 {rest.phone}</span>
                        <span className="text-stone-300">·</span>
                        <span className="flex items-center gap-0.5 text-amber-500 font-bold">
                          <Star className="w-3 h-3 fill-amber-400" />
                          {rest.rating}
                        </span>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (window.confirm(`Delete kitchen record ${rest.name} (${rest.id})?`)) {
                        deleteRestaurant(rest.id);
                      }
                    }}
                    className="text-stone-300 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition-colors shrink-0"
                    title="Delete Kitchen"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Workplace & Bus Stop Assignment Box */}
                <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-stone-700 truncate">
                      <Building2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <strong className="text-stone-900">{comp?.name || 'Assigned Company'}</strong>
                    </div>
                    {comp?.code && (
                      <span className="font-mono text-[9px] font-bold text-stone-500 bg-white px-1.5 py-0.2 rounded border border-stone-200">
                        {comp.code}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-orange-950 bg-orange-50/70 p-2 rounded-lg border border-orange-200/60 flex-wrap">
                    <div className="flex items-center gap-1">
                      <Bus className="w-3 h-3 text-orange-600 shrink-0" />
                      <span className="font-semibold">{rt?.routeNumber || 'Route 1'} ({rt?.name || 'Bus Line'})</span>
                    </div>
                    <span className="text-orange-400">→</span>
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                      <strong className="text-amber-900">{st?.name || 'Stop 1 Handover'}</strong>
                    </div>
                  </div>
                </div>

                {/* Credentials & Direct Portal Button Bar */}
                <div className="flex items-center justify-between bg-stone-50/80 px-2.5 py-1.5 rounded-xl border border-stone-200/60 text-[11px] text-stone-600 flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>
                      Pass: <strong className="font-mono text-stone-900">{rest.password}</strong>
                    </span>
                    <button
                      onClick={() => copyToClipboard(`ID: ${rest.id} | Pass: ${rest.password}`, rest.id)}
                      className="text-[10px] text-stone-500 hover:text-stone-900 p-0.5"
                      title="Copy credentials"
                    >
                      {copiedId === rest.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>

                  <button
                    onClick={() => loginRestaurant(rest.id, rest.password)}
                    className="text-[10px] font-bold text-orange-900 hover:text-orange-950 bg-orange-100 hover:bg-orange-200 px-2 py-0.5 rounded-lg flex items-center gap-1 transition-colors"
                  >
                    <ExternalLink className="w-3 h-3 text-orange-600" />
                    <span>Open Kitchen</span>
                  </button>
                </div>

                {/* Menu Stats & View Details Action */}
                <div className="flex items-center justify-between pt-1 border-t border-stone-100 text-xs gap-2">
                  <div className="flex items-center gap-2 text-[11px] text-stone-500">
                    <span className="flex items-center gap-1 font-semibold text-stone-700">
                      <Utensils className="w-3 h-3 text-orange-600" />
                      {rest.menu.length} Items
                    </span>
                    <span>·</span>
                    <span>{kitchenOrders.length} orders placed</span>
                  </div>

                  <button
                    onClick={() => setSelectedRestaurantForView(rest)}
                    className="px-3.5 py-1.5 bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-2xs transition-all active:scale-95 shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5 text-amber-400" />
                    <span>View</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Restaurant Details Modal */}
      {selectedRestaurantForView && (
        <RestaurantDetailsModal
          restaurant={selectedRestaurantForView}
          company={companies.find((co) => co.id === selectedRestaurantForView.companyId)}
          route={routes.find((ro) => ro.id === selectedRestaurantForView.routeId)}
          orders={orders}
          onClose={() => setSelectedRestaurantForView(null)}
          onDelete={(id) => {
            deleteRestaurant(id);
            setSelectedRestaurantForView(null);
          }}
          onOpenKitchen={(id, pass) => {
            loginRestaurant(id, pass);
          }}
          onUpdate={(id, updates) => {
            updateRestaurant(id, updates);
            setSelectedRestaurantForView((prev) => (prev ? { ...prev, ...updates } : null));
          }}
          onToggleMenuItem={toggleMenuItemAvailability}
        />
      )}

      {/* Excel Import Modal */}
      {showImportModal && (
        <ExcelImportModal
          type="restaurant"
          companies={companies}
          routes={routes}
          existingCustomers={[]}
          existingRestaurants={restaurants}
          onClose={() => setShowImportModal(false)}
          onImportCustomers={bulkAddCustomers}
          onImportRestaurants={bulkAddRestaurants}
        />
      )}

      {/* Manual Onboard Kitchen Modal */}
      {showOnboardModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-4 shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-800 flex items-center justify-center font-bold">
                  <Store className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Onboard Restaurant</h3>
                  <p className="text-[10px] text-stone-500">Configure kitchen partner and route stop</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowOnboardModal(false)}
                className="text-stone-400 hover:text-stone-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleOnboardSubmit} className="space-y-2.5 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                  Kitchen / Restaurant Name *
                </label>
                <input
                  type="text"
                  required
                  value={restName}
                  onChange={(e) => {
                    setRestName(e.target.value);
                    if (!restCustomId && e.target.value.length >= 3) {
                      const comp = companies.find((c) => c.id === restCompanyId);
                      const prefix = (comp?.code || 'QB').split('-')[0];
                      setRestCustomId(`REST-${prefix}-${Math.floor(10 + Math.random() * 90)}`);
                    }
                  }}
                  placeholder="e.g. Royal Kitchen Express"
                  className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                  Tagline / Subtitle
                </label>
                <input
                  type="text"
                  value={restTagline}
                  onChange={(e) => setRestTagline(e.target.value)}
                  placeholder="Authentic North Indian Meals & Parathas"
                  className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Cuisine Specialty
                  </label>
                  <input
                    type="text"
                    value={restCuisine}
                    onChange={(e) => setRestCuisine(e.target.value)}
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={restPhone}
                    onChange={(e) => setRestPhone(e.target.value)}
                    placeholder="9876500112"
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                  Assigned Workplace / Company *
                </label>
                <select
                  value={restCompanyId}
                  onChange={(e) => {
                    setRestCompanyId(e.target.value);
                    const matchingRoutes = routes.filter((r) => r.companyId === e.target.value);
                    if (matchingRoutes.length > 0) {
                      setRestRouteId(matchingRoutes[0].id);
                      setRestStopId(matchingRoutes[0].stops[0]?.id || '');
                    }
                  }}
                  className="w-full h-8 px-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Assigned Bus Route *
                  </label>
                  <select
                    value={restRouteId}
                    onChange={(e) => {
                      setRestRouteId(e.target.value);
                      const r = routes.find((ro) => ro.id === e.target.value);
                      if (r && r.stops.length > 0) {
                        setRestStopId(r.stops[0].id);
                      }
                    }}
                    className="w-full h-8 px-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  >
                    {formCompanyRoutes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.busNumber ? `${r.busNumber} · ` : ''}{r.routeNumber} ({r.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Handover Stop
                  </label>
                  <select
                    value={restStopId}
                    onChange={(e) => setRestStopId(e.target.value)}
                    className="w-full h-8 px-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  >
                    {formRouteStops.map((s) => (
                      <option key={s.id} value={s.id}>
                        Stop {s.stopOrder}: {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Restaurant ID
                  </label>
                  <input
                    type="text"
                    value={restCustomId}
                    onChange={(e) => setRestCustomId(e.target.value)}
                    placeholder="REST-CP-01"
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Password PIN
                  </label>
                  <input
                    type="text"
                    value={restPassword}
                    onChange={(e) => setRestPassword(e.target.value)}
                    placeholder="Chef@CP99"
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowOnboardModal(false)}
                  className="flex-1 py-2 bg-stone-100 text-stone-700 text-xs rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs rounded-xl font-bold shadow-xs"
                >
                  Onboard Kitchen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
