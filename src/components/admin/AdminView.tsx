import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShieldCheck,
  Building2,
  Bus,
  Store,
  Plus,
  Users,
  MapPin,
  KeyRound,
  Check,
  Copy,
  Clock,
  ArrowRight,
  ArrowLeft,
  X,
  Sparkles,
  ShoppingBag,
  Trash2,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Search,
  Filter,
  ChevronRight,
  Route as RouteIcon,
  Layers,
  Phone,
  Eye,
  EyeOff,
} from 'lucide-react';
import { BusRoute, Company } from '../../types';
import { CustomerManagement } from './CustomerManagement';
import { RestaurantManagement } from './RestaurantManagement';

export const AdminView: React.FC = () => {
  const {
    companies,
    routes,
    restaurants,
    customers,
    orders,
    addCompany,
    deleteCompany,
    addRoute,
    addBusWithRouteAndStops,
    updateRoute,
    deleteRoute,
    addStop,
    deleteStop,
    assignStaffToRoute,
    onboardRestaurant,
    deleteRestaurant,
    deleteOrder,
    loginRestaurant,
    logout,
  } = useApp();

  // Navigation tabs
  const [adminTab, setAdminTab] = useState<'companies' | 'customers' | 'restaurants' | 'orders'>('companies');

  // Drill-down navigation state
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  // Search and filter state for top filter bar
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState<string>('ALL');

  // Success messages
  const [wizardSuccessMessage, setWizardSuccessMessage] = useState<string | null>(null);
  const [routeSuccessMessage, setRouteSuccessMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modals state
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
  const [newCompName, setNewCompName] = useState('');
  const [newCompCode, setNewCompCode] = useState('');
  const [newCompBusCount, setNewCompBusCount] = useState<number>(2);
  const [newCompIndustry, setNewCompIndustry] = useState('Manufacturing & Engineering');
  const [newCompAddress, setNewCompAddress] = useState('');
  const [newCompLunch, setNewCompLunch] = useState('12:30 PM');
  const [newCompLunchEnd, setNewCompLunchEnd] = useState('01:15 PM');
  const [newCompShiftEnd, setNewCompShiftEnd] = useState('04:30 PM');
  const [newCompBusBay, setNewCompBusBay] = useState('Gate 3 Transport Bay');

  // Guided Bus & Route & 5 Stops Wizard State
  const [showBusWizardModal, setShowBusWizardModal] = useState(false);
  const [busWizardCompanyId, setBusWizardCompanyId] = useState('');
  const [busWizardTotalBuses, setBusWizardTotalBuses] = useState(2);
  const [busWizardCurrentBusIndex, setBusWizardCurrentBusIndex] = useState(1);
  const [busWizardBusNumber, setBusWizardBusNumber] = useState('');
  const [busWizardRouteNumber, setBusWizardRouteNumber] = useState('');
  const [busWizardRouteName, setBusWizardRouteName] = useState('');
  const [busWizardDeparturePoint, setBusWizardDeparturePoint] = useState('');
  const [busWizardDepartureTime, setBusWizardDepartureTime] = useState('');
  const [busWizardStops, setBusWizardStops] = useState<{
    name: string;
    landmark: string;
    estimatedMinutesFromDeparture: number;
  }[]>([
    { name: 'Stop 1: Primary Handover Point', landmark: 'Toll Plaza Handover Kiosk', estimatedMinutesFromDeparture: 6 },
    { name: 'Stop 2: Tech Park Crossway', landmark: 'Opposite North Overbridge', estimatedMinutesFromDeparture: 17 },
    { name: 'Stop 3: Central City Mall Circle', landmark: 'Main Passenger Shelter', estimatedMinutesFromDeparture: 29 },
    { name: 'Stop 4: Metro Link Interchange', landmark: 'Metro Pillar #84 Handover Gate', estimatedMinutesFromDeparture: 42 },
    { name: 'Stop 5: East Suburban Depot', landmark: 'Main Terminal Bay 3', estimatedMinutesFromDeparture: 54 },
  ]);

  // Edit Bus Route Name Modal State
  const [showEditRouteModal, setShowEditRouteModal] = useState(false);
  const [editingRouteId, setEditingRouteId] = useState<string | null>(null);
  const [editRouteName, setEditRouteName] = useState('');
  const [editRouteNumber, setEditRouteNumber] = useState('');
  const [editRouteBusNumber, setEditRouteBusNumber] = useState('');
  const [editRouteDeparturePoint, setEditRouteDeparturePoint] = useState('');
  const [editRouteDepartureTime, setEditRouteDepartureTime] = useState('');

  // Add Stop Modal State
  const [showAddStopModal, setShowAddStopModal] = useState(false);
  const [newStopName, setNewStopName] = useState('');
  const [newStopLandmark, setNewStopLandmark] = useState('');
  const [newStopETA, setNewStopETA] = useState(10);

  // Add Route Modal State
  const [showAddRouteModal, setShowAddRouteModal] = useState(false);
  const [newRouteBusNum, setNewRouteBusNum] = useState('Bus 3');
  const [newRouteNum, setNewRouteNum] = useState('Route 3');
  const [newRouteName, setNewRouteName] = useState('');
  const [newRouteDeparture, setNewRouteDeparture] = useState('Gate 3 Bay #4');
  const [newRouteTime, setNewRouteTime] = useState('04:35 PM');

  // Assign Staff Modal State
  const [showAssignStaffModal, setShowAssignStaffModal] = useState(false);
  const [selectedStaffEmpIds, setSelectedStaffEmpIds] = useState<string[]>([]);

  // Deletion confirmation dialog state
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: 'company' | 'route' | 'stop' | 'restaurant' | 'order';
    id: string;
    name: string;
    routeId?: string;
  } | null>(null);

  // Onboard Restaurant Form State
  const [restName, setRestName] = useState('');
  const [restTagline, setRestTagline] = useState('');
  const [restCuisine, setRestCuisine] = useState('');
  const [restPhone, setRestPhone] = useState('');
  const [restHours, setRestHours] = useState('08:00 AM - 08:00 PM');
  const [restCompanyId, setRestCompanyId] = useState(companies[0]?.id || '');
  const [restRouteId, setRestRouteId] = useState(routes[0]?.id || '');
  const [restStopId, setRestStopId] = useState('');
  const [restCustomId, setRestCustomId] = useState('');
  const [restPassword, setRestPassword] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [locationStep, setLocationStep] = useState<1 | 2 | 3>(1);
  const [generatedSuccessRest, setGeneratedSuccessRest] = useState<{ id: string; pass: string; name: string } | null>(null);

  // Computed Entities for drill-down
  const activeCompany = useMemo(() => {
    if (!selectedCompanyId) return null;
    return companies.find((c) => c.id === selectedCompanyId) || null;
  }, [companies, selectedCompanyId]);

  const activeCompanyRoutes = useMemo(() => {
    if (!activeCompany) return [];
    return routes.filter((r) => r.companyId === activeCompany.id);
  }, [routes, activeCompany]);

  const activeRoute = useMemo(() => {
    if (!selectedRouteId) return null;
    return routes.find((r) => r.id === selectedRouteId) || null;
  }, [routes, selectedRouteId]);

  // Unique list of industries for filtering
  const industriesList = useMemo(() => {
    const set = new Set<string>();
    companies.forEach((c) => {
      if (c.industry) set.add(c.industry);
    });
    return Array.from(set);
  }, [companies]);

  // Filtered companies based on search and industry filter
  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      const matchesIndustry = selectedIndustry === 'ALL' || c.industry === selectedIndustry;
      if (!matchesIndustry) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();

      // Check company name, code, industry, address
      if (
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
      ) {
        return true;
      }

      // Also check if any attached routes match search query
      const attachedRoutes = routes.filter((r) => r.companyId === c.id);
      return attachedRoutes.some(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.routeNumber.toLowerCase().includes(q) ||
          r.busNumber?.toLowerCase().includes(q)
      );
    });
  }, [companies, routes, searchQuery, selectedIndustry]);

  // Handle top Back Button
  const handleTopBack = () => {
    if (showBusWizardModal) {
      setShowBusWizardModal(false);
      return;
    }
    if (showAddCompanyModal) {
      setShowAddCompanyModal(false);
      return;
    }
    if (showAddRouteModal) {
      setShowAddRouteModal(false);
      return;
    }
    if (showAddStopModal) {
      setShowAddStopModal(false);
      return;
    }
    if (showAssignStaffModal) {
      setShowAssignStaffModal(false);
      return;
    }
    if (showEditRouteModal) {
      setShowEditRouteModal(false);
      return;
    }
    if (deleteConfirm) {
      setDeleteConfirm(null);
      return;
    }

    if (adminTab !== 'companies') {
      setAdminTab('companies');
      return;
    }

    if (selectedRouteId) {
      // Step back from Route Details -> Company Routes
      setSelectedRouteId(null);
      return;
    }

    if (selectedCompanyId) {
      // Step back from Company Routes -> All Companies list
      setSelectedCompanyId(null);
      return;
    }

    logout();
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Helper to generate sample 5 stops
  const generateSample5Stops = (busNum: number, compName: string) => {
    const short = compName.split(' ')[0] || 'Workplace';
    if (busNum === 1) {
      return [
        {
          name: 'Stop 1: Outer Ring Toll Handover Plaza',
          landmark: 'Express Food Delivery Kiosk at Toll Island #3',
          estimatedMinutesFromDeparture: 6,
        },
        {
          name: 'Stop 2: Shanti Park Crossroad',
          landmark: 'Opposite Community Market Gate',
          estimatedMinutesFromDeparture: 16,
        },
        {
          name: 'Stop 3: Central City Metro Station',
          landmark: 'Metro Pillar #124 Bus Bay',
          estimatedMinutesFromDeparture: 28,
        },
        {
          name: 'Stop 4: Sunrise Township Gate 2',
          landmark: 'Commercial Plaza Bus Stand',
          estimatedMinutesFromDeparture: 40,
        },
        {
          name: 'Stop 5: West Suburb Bus Depot',
          landmark: 'Main Highway Depot Platform 1',
          estimatedMinutesFromDeparture: 52,
        },
      ];
    } else if (busNum === 2) {
      return [
        {
          name: 'Stop 1: North Flyover Toll Handover Point',
          landmark: 'Service Lane Food Handover Bay',
          estimatedMinutesFromDeparture: 8,
        },
        {
          name: 'Stop 2: Lakeview Residency Circle',
          landmark: 'North Market Roundabout',
          estimatedMinutesFromDeparture: 19,
        },
        {
          name: 'Stop 3: South Station Interchange',
          landmark: 'Platform #4 Entry Way',
          estimatedMinutesFromDeparture: 32,
        },
        {
          name: 'Stop 4: Industrial Checkpost Gate',
          landmark: 'Service Gate Security Kiosk',
          estimatedMinutesFromDeparture: 44,
        },
        {
          name: 'Stop 5: East Terminal Depot',
          landmark: 'Main Station Square',
          estimatedMinutesFromDeparture: 55,
        },
      ];
    } else {
      return [
        {
          name: `Stop 1: Highway Toll Handover #${busNum}`,
          landmark: 'Fast Handover Bay adjacent to Toll Gate',
          estimatedMinutesFromDeparture: 7,
        },
        {
          name: `Stop 2: ${short} Valley View Cross`,
          landmark: 'Commercial Complex Crossroad',
          estimatedMinutesFromDeparture: 18,
        },
        {
          name: `Stop 3: Civic Centre Square`,
          landmark: 'City Hall Transit Point',
          estimatedMinutesFromDeparture: 30,
        },
        {
          name: `Stop 4: Sector ${busNum * 3} Junction`,
          landmark: 'Shopping Area Bus Shelter',
          estimatedMinutesFromDeparture: 42,
        },
        {
          name: `Stop 5: Southern Transit Terminal`,
          landmark: 'Platform #2 Interchange',
          estimatedMinutesFromDeparture: 54,
        },
      ];
    }
  };

  const initiateBusWizard = (
    companyId: string,
    totalBuses: number,
    busIndex: number = 1
  ) => {
    const comp = companies.find((c) => c.id === companyId);
    const codePrefix = comp?.code ? comp.code.split('-')[0] : 'BUS';
    const cName = comp?.name || 'Company';

    setBusWizardCompanyId(companyId);
    setBusWizardTotalBuses(totalBuses);
    setBusWizardCurrentBusIndex(busIndex);
    setBusWizardBusNumber(`Bus ${busIndex} (${codePrefix}-0${busIndex})`);
    setBusWizardRouteNumber(`Route ${busIndex}`);
    setBusWizardRouteName(
      busIndex === 1
        ? `${cName.split(' ')[0]} Central City Express`
        : busIndex === 2
        ? `${cName.split(' ')[0]} Outer Ring Line`
        : `Route Line ${busIndex}`
    );
    setBusWizardDeparturePoint(`${comp?.busBayLocation || 'Main Transport Bay'} - Bay #${busIndex}`);
    setBusWizardDepartureTime(comp?.shiftEndTime || '05:30 PM');
    setBusWizardStops(generateSample5Stops(busIndex, cName));
    setShowBusWizardModal(true);
  };

  const handleCreateCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompName.trim()) return;
    const fallbackCode = newCompName.trim().slice(0, 4).toUpperCase().replace(/\s+/g, '') + '-01';
    const totalBuses = Math.max(1, Number(newCompBusCount) || 1);

    const comp = addCompany({
      name: newCompName.trim(),
      code: newCompCode.trim().toUpperCase() || fallbackCode,
      address: newCompAddress.trim() || 'Workplace Industrial Campus',
      industry: newCompIndustry.trim() || 'Manufacturing & Engineering',
      lunchBreakStart: newCompLunch.trim() || '12:30 PM',
      lunchBreakEnd: newCompLunchEnd.trim() || '01:15 PM',
      shiftEndTime: newCompShiftEnd.trim() || '05:30 PM',
      busBayLocation: newCompBusBay.trim() || 'Main Gate Bus Terminal',
      busCount: totalBuses,
    });

    setSelectedCompanyId(comp.id);
    setSelectedRouteId(null);
    setShowAddCompanyModal(false);
    setNewCompName('');
    setNewCompCode('');
    setNewCompAddress('');
    setNewCompIndustry('Manufacturing & Engineering');
    setNewCompBusCount(2);

    // Launch guided bus wizard
    initiateBusWizard(comp.id, totalBuses, 1);
  };

  const handleSaveBusWizard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!busWizardCompanyId) return;

    const comp = companies.find((c) => c.id === busWizardCompanyId);
    const cName = comp?.name || 'Company';

    const finalStops = busWizardStops.map((stop, idx) => ({
      name: stop.name.trim() || `Stop ${idx + 1}: Transit Point ${idx + 1}`,
      landmark: stop.landmark.trim() || 'Designated Handover Landmark',
      estimatedMinutesFromDeparture: Number(stop.estimatedMinutesFromDeparture) || (idx + 1) * 10,
    }));

    const createdRoute = addBusWithRouteAndStops(busWizardCompanyId, {
      busNumber: busWizardBusNumber.trim() || `Bus ${busWizardCurrentBusIndex}`,
      routeNumber: busWizardRouteNumber.trim() || `Route ${busWizardCurrentBusIndex}`,
      name: busWizardRouteName.trim() || `Route ${busWizardCurrentBusIndex}`,
      departurePoint: busWizardDeparturePoint.trim() || 'Main Gate Bus Terminal',
      departureTime: busWizardDepartureTime.trim() || '05:30 PM',
      stops: finalStops,
    });

    setSelectedCompanyId(busWizardCompanyId);
    setSelectedRouteId(createdRoute.id);

    if (busWizardCurrentBusIndex < busWizardTotalBuses) {
      const nextIdx = busWizardCurrentBusIndex + 1;
      const codePrefix = comp?.code ? comp.code.split('-')[0] : 'BUS';

      setBusWizardCurrentBusIndex(nextIdx);
      setBusWizardBusNumber(`Bus ${nextIdx} (${codePrefix}-0${nextIdx})`);
      setBusWizardRouteNumber(`Route ${nextIdx}`);
      setBusWizardRouteName(
        nextIdx === 2
          ? `${cName.split(' ')[0]} Outer Ring Line`
          : `${cName.split(' ')[0]} Highway Corridor ${nextIdx}`
      );
      setBusWizardDeparturePoint(`${comp?.busBayLocation || 'Main Transport Bay'} - Bay #${nextIdx}`);
      setBusWizardDepartureTime(comp?.shiftEndTime || '05:35 PM');
      setBusWizardStops(generateSample5Stops(nextIdx, cName));
    } else {
      setShowBusWizardModal(false);
      setWizardSuccessMessage(
        `All ${busWizardTotalBuses} buses with 5 stops each created successfully for ${cName}!`
      );
      setTimeout(() => setWizardSuccessMessage(null), 8000);
    }
  };

  const handleCreateRoute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRouteName.trim() || !selectedCompanyId) return;
    const r = addRoute({
      companyId: selectedCompanyId,
      busNumber: newRouteBusNum.trim() || `Bus ${activeCompanyRoutes.length + 1}`,
      routeNumber: newRouteNum,
      name: newRouteName.trim(),
      departurePoint: newRouteDeparture,
      departureTime: newRouteTime,
      assignedStaffIds: [],
      stops: [
        {
          id: `stop-${Date.now()}-1`,
          routeId: `route-${Date.now()}`,
          stopOrder: 1,
          name: 'Stop 1: Primary Handover Point',
          landmark: 'Junction Toll Gate Kiosk',
          isFirstStop: true,
          estimatedMinutesFromDeparture: 7,
        },
      ],
    });
    setSelectedRouteId(r.id);
    setShowAddRouteModal(false);
    setNewRouteName('');
  };

  const openChangeRouteNameModal = (route: BusRoute) => {
    setEditingRouteId(route.id);
    setEditRouteName(route.name);
    setEditRouteNumber(route.routeNumber);
    setEditRouteBusNumber(route.busNumber || '');
    setEditRouteDeparturePoint(route.departurePoint);
    setEditRouteDepartureTime(route.departureTime);
    setShowEditRouteModal(true);
  };

  const handleSaveRouteName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRouteId || !editRouteName.trim()) return;

    updateRoute(editingRouteId, {
      name: editRouteName.trim(),
      routeNumber: editRouteNumber.trim() || undefined,
      busNumber: editRouteBusNumber.trim() || undefined,
      departurePoint: editRouteDeparturePoint.trim() || undefined,
      departureTime: editRouteDepartureTime.trim() || undefined,
    });

    setRouteSuccessMessage(`Bus route updated to "${editRouteName.trim()}" successfully!`);
    setTimeout(() => setRouteSuccessMessage(null), 4000);
    setShowEditRouteModal(false);
  };

  const handleAddStop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStopName.trim() || !activeRoute) return;
    const nextOrder = activeRoute.stops.length + 1;
    addStop(activeRoute.id, {
      stopOrder: nextOrder,
      name: newStopName.trim(),
      landmark: newStopLandmark.trim() || 'Transit Landmark',
      isFirstStop: nextOrder === 1,
      estimatedMinutesFromDeparture: Number(newStopETA) || 15,
    });
    setShowAddStopModal(false);
    setNewStopName('');
    setNewStopLandmark('');
  };

  const handleAssignStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoute) return;
    assignStaffToRoute(activeRoute.id, selectedStaffEmpIds);
    setShowAssignStaffModal(false);
  };

  const handleOnboardRestaurant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restName.trim() || !restCompanyId || !restRouteId) return;

    const routeObj = routes.find((r) => r.id === restRouteId);
    const chosenStopId = restStopId || routeObj?.stops[0]?.id || '';
    const newRest = onboardRestaurant({
      id: restCustomId.trim() || undefined,
      password: restPassword.trim() || undefined,
      name: restName.trim(),
      tagline: restTagline.trim() || 'Authentic workplace kitchen',
      cuisine: restCuisine.trim() || 'Meals & Snacks',
      phone: restPhone.trim() || '+91 98000 00000',
      companyId: restCompanyId,
      routeId: restRouteId,
      stopId: chosenStopId,
      operatingHours: restHours.trim() || '08:00 AM - 08:00 PM',
    });

    setGeneratedSuccessRest({
      id: newRest.id,
      pass: newRest.password,
      name: newRest.name,
    });

    setRestName('');
    setRestTagline('');
    setRestCuisine('');
    setRestPhone('');
    setRestCustomId('');
    setRestPassword('');
    setLocationStep(1);
  };

  // Staff belonging to active company
  const activeCompanyStaff = useMemo(() => {
    if (!activeCompany) return [];
    return customers.filter((c) => c.companyId === activeCompany.id);
  }, [customers, activeCompany]);

  return (
    <div className="flex-1 flex flex-col justify-between bg-stone-100 min-h-full pb-16">
      {/* ======================= ADMIN TOP HEADER ======================= */}
      <header className="sticky top-0 z-30 bg-stone-900 text-white px-3.5 py-2.5 shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={handleTopBack}
              className="p-1.5 -ml-1 text-stone-300 hover:text-white hover:bg-stone-800 rounded-xl transition-colors flex items-center gap-1 active:scale-95 shrink-0"
              title={
                selectedRouteId
                  ? 'Back to Company Routes'
                  : selectedCompanyId
                  ? 'Back to All Companies'
                  : 'Exit Portal'
              }
              aria-label="Go Back"
            >
              <ArrowLeft className="w-5 h-5 text-stone-200" />
            </button>
            <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center text-stone-950 font-bold shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-sm tracking-tight truncate">
                Quick Bite Control Center
              </h1>
              <p className="text-[10px] text-stone-400 font-medium truncate">
                {adminTab === 'companies'
                  ? 'Workplaces & Bus Routes'
                  : adminTab === 'customers'
                  ? 'Customer Management'
                  : adminTab === 'restaurants'
                  ? 'Restaurant Kitchens'
                  : 'Platform Live Orders'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {adminTab === 'companies' && (
              <button
                onClick={() => setShowAddCompanyModal(true)}
                className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs rounded-xl flex items-center gap-1 shadow-xs transition-all active:scale-95"
                title="Add New Workplace Company"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Company</span>
              </button>
            )}
            <button
              onClick={logout}
              className="flex items-center gap-1 text-[11px] text-stone-400 hover:text-rose-300 p-1.5 rounded-lg bg-stone-800/80 hover:bg-stone-800 transition-colors"
              title="Logout from Admin Panel"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ===================== BREADCRUMBS BAR ===================== */}
        {adminTab === 'companies' && (
          <div className="mt-2.5 pt-2 border-t border-stone-800 flex items-center gap-1.5 text-xs text-stone-400 overflow-x-auto no-scrollbar">
            <button
              onClick={() => {
                setSelectedCompanyId(null);
                setSelectedRouteId(null);
              }}
              className={`hover:text-amber-400 transition-colors whitespace-nowrap font-semibold ${
                !selectedCompanyId ? 'text-amber-400 font-bold' : ''
              }`}
            >
              All Companies ({companies.length})
            </button>

            {activeCompany && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-stone-600 shrink-0" />
                <button
                  onClick={() => setSelectedRouteId(null)}
                  className={`hover:text-amber-400 transition-colors truncate max-w-[140px] font-semibold ${
                    selectedCompanyId && !selectedRouteId ? 'text-amber-400 font-bold' : ''
                  }`}
                  title={activeCompany.name}
                >
                  {activeCompany.name}
                </button>
              </>
            )}

            {activeRoute && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-stone-600 shrink-0" />
                <span className="text-amber-400 font-bold truncate max-w-[140px]">
                  {activeRoute.busNumber || activeRoute.routeNumber}
                </span>
              </>
            )}
          </div>
        )}
      </header>

      {/* Main Content Body */}
      <main className="flex-1 p-3.5 space-y-4">
        {/* =================== TAB 1: COMPANIES, ROUTES & STOPS HIERARCHY =================== */}
        {adminTab === 'companies' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* Global Alerts */}
            {wizardSuccessMessage && (
              <div className="bg-emerald-50 border border-emerald-300 p-3.5 rounded-2xl shadow-xs flex items-start gap-2.5 animate-in fade-in duration-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="text-xs font-bold text-emerald-950">Buses Configured Successfully!</div>
                  <div className="text-[11px] text-emerald-800 mt-0.5">{wizardSuccessMessage}</div>
                </div>
                <button
                  onClick={() => setWizardSuccessMessage(null)}
                  className="text-emerald-700 hover:text-emerald-900 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {routeSuccessMessage && (
              <div className="bg-emerald-50 border border-emerald-300 p-3 rounded-2xl shadow-xs flex items-start gap-2.5 animate-in fade-in duration-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="text-xs font-bold text-emerald-950">Route Updated Successfully</div>
                  <div className="text-[11px] text-emerald-800 mt-0.5">{routeSuccessMessage}</div>
                </div>
                <button
                  onClick={() => setRouteSuccessMessage(null)}
                  className="text-emerald-700 hover:text-emerald-900 p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* ================= LEVEL 1: ALL COMPANIES DIRECTORY VIEW ================= */}
            {!selectedCompanyId && (
              <div className="space-y-3.5">
                {/* Search & Filter Options Header */}
                <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                        Search &amp; Filter Companies
                      </h2>
                      <p className="text-[10px] text-stone-400">
                        Filter by company name, code, industry, shift timings, or route name
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                      {filteredCompanies.length} of {companies.length} Companies
                    </span>
                  </div>

                  {/* Search Input */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search company name, code (e.g. APEX), industry, or route..."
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

                  {/* Industry Filter Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                    <button
                      onClick={() => setSelectedIndustry('ALL')}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-colors flex items-center gap-1 ${
                        selectedIndustry === 'ALL'
                          ? 'bg-stone-900 text-white shadow-xs'
                          : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      <Filter className="w-3 h-3" />
                      <span>All Industries ({companies.length})</span>
                    </button>

                    {industriesList.map((ind) => {
                      const count = companies.filter((c) => c.industry === ind).length;
                      return (
                        <button
                          key={ind}
                          onClick={() => setSelectedIndustry(ind)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-colors ${
                            selectedIndustry === ind
                              ? 'bg-amber-500 text-stone-950 font-bold shadow-xs'
                              : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                          }`}
                        >
                          {ind} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Companies Card Grid / List */}
                {filteredCompanies.length === 0 ? (
                  <div className="text-center py-10 bg-white rounded-2xl border border-stone-200 text-xs text-stone-400 space-y-2">
                    <Building2 className="w-8 h-8 text-stone-300 mx-auto" />
                    <p className="font-semibold text-stone-600">No companies found matching your filter.</p>
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedIndustry('ALL');
                      }}
                      className="text-amber-700 underline text-[11px] font-medium"
                    >
                      Clear search and filter
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredCompanies.map((comp) => {
                      const compRoutes = routes.filter((r) => r.companyId === comp.id);
                      const compRestaurants = restaurants.filter((r) => r.companyId === comp.id);
                      const compStaffCount = customers.filter((c) => c.companyId === comp.id).length;

                      return (
                        <div
                          key={comp.id}
                          className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs hover:shadow-md hover:border-amber-400 transition-all duration-150 space-y-3 group"
                        >
                          {/* Card Header */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center shrink-0 font-bold group-hover:bg-amber-500 group-hover:text-white transition-colors">
                                <Building2 className="w-5 h-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="text-sm font-bold text-stone-900 group-hover:text-amber-900 transition-colors">
                                    {comp.name}
                                  </h3>
                                  <span className="font-mono text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.5 rounded">
                                    {comp.code}
                                  </span>
                                </div>
                                <p className="text-[11px] text-stone-500 mt-0.5">{comp.industry}</p>
                              </div>
                            </div>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteConfirm({
                                  type: 'company',
                                  id: comp.id,
                                  name: `${comp.name} (${comp.code})`,
                                });
                              }}
                              className="text-stone-300 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition-colors shrink-0"
                              title="Delete Company"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Campus Address */}
                          <div className="flex items-start gap-1.5 text-xs text-stone-600 bg-stone-50 p-2 rounded-xl border border-stone-100">
                            <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <span className="truncate">{comp.address}</span>
                          </div>

                          {/* Shift Timings & Bay Grid */}
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="bg-stone-50/80 p-2.5 rounded-xl border border-stone-200/60">
                              <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-stone-400 mb-0.5">
                                <Clock className="w-3 h-3 text-amber-600" />
                                <span>Lunch Break</span>
                              </div>
                              <span className="font-bold text-stone-800 text-[11px]">
                                {comp.lunchBreakStart} - {comp.lunchBreakEnd}
                              </span>
                            </div>

                            <div className="bg-stone-50/80 p-2.5 rounded-xl border border-stone-200/60">
                              <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-stone-400 mb-0.5">
                                <Bus className="w-3 h-3 text-orange-600" />
                                <span>Shift End &amp; Bay</span>
                              </div>
                              <span className="font-bold text-stone-800 text-[11px] block">
                                {comp.shiftEndTime}
                              </span>
                              <span className="text-[10px] text-stone-500 truncate block">
                                {comp.busBayLocation}
                              </span>
                            </div>
                          </div>

                          {/* Operating Fleet & Kitchens Pills */}
                          <div className="flex items-center justify-between text-[11px] text-stone-600 pt-1 border-t border-stone-100 flex-wrap gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-lg text-[10px] font-bold flex items-center gap-1">
                                <Bus className="w-3 h-3 text-orange-600" />
                                <span>{compRoutes.length} Buses / Routes</span>
                              </span>
                              <span className="bg-orange-50 text-orange-900 border border-orange-200 px-2 py-0.5 rounded-lg text-[10px] font-semibold flex items-center gap-1">
                                <Store className="w-3 h-3 text-orange-600" />
                                <span>{compRestaurants.length} Kitchens</span>
                              </span>
                              <span className="bg-stone-100 text-stone-700 px-2 py-0.5 rounded-lg text-[10px] font-semibold flex items-center gap-1">
                                <Users className="w-3 h-3 text-stone-500" />
                                <span>{compStaffCount} Staff</span>
                              </span>
                            </div>
                          </div>

                          {/* Primary Card Action Button to Drill-Down */}
                          <button
                            onClick={() => {
                              setSelectedCompanyId(comp.id);
                              setSelectedRouteId(null);
                            }}
                            className="w-full py-2.5 px-3 bg-stone-900 hover:bg-amber-500 hover:text-stone-950 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs transition-all active:scale-[0.99] group/btn"
                          >
                            <span>View Company Details &amp; Routes ({compRoutes.length})</span>
                            <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ================= LEVEL 2: COMPANY DETAILS & ASSOCIATED ROUTE CARDS ================= */}
            {activeCompany && !selectedRouteId && (
              <div className="space-y-4 animate-in fade-in duration-150">
                {/* Back to All Companies Button */}
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setSelectedCompanyId(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-stone-900 bg-white hover:bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-xl shadow-xs transition-colors active:scale-95"
                  >
                    <ArrowLeft className="w-4 h-4 text-stone-600" />
                    <span>Back to All Companies</span>
                  </button>
                  <span className="text-[11px] text-stone-500 font-medium">
                    Company View &amp; Fleet
                  </span>
                </div>

                {/* Company Details Master Card (including Shift Timings) */}
                <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center shrink-0 font-bold">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base font-bold text-stone-900 leading-tight">
                            {activeCompany.name}
                          </h2>
                          <span className="font-mono text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-md">
                            {activeCompany.code}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5">{activeCompany.industry}</p>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        setDeleteConfirm({
                          type: 'company',
                          id: activeCompany.id,
                          name: `${activeCompany.name} (${activeCompany.code})`,
                        })
                      }
                      className="text-stone-400 hover:text-rose-600 hover:bg-rose-50 p-2 rounded-xl transition-colors shrink-0"
                      title="Delete Company"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Campus Address */}
                  <div className="flex items-start gap-1.5 text-xs text-stone-600 bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                    <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-stone-800">Campus Address: </span>
                      <span>{activeCompany.address}</span>
                    </div>
                  </div>

                  {/* Shift Timings Section */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] uppercase font-bold tracking-wider text-stone-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-600" />
                      <span>Company Shift Timings &amp; Transport Bay</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-amber-50/60 p-2.5 rounded-xl border border-amber-200/60">
                        <span className="text-stone-500 text-[10px] block font-medium">Lunch Break Window</span>
                        <strong className="text-stone-900 text-xs font-bold block mt-0.5">
                          {activeCompany.lunchBreakStart} - {activeCompany.lunchBreakEnd}
                        </strong>
                        <span className="text-[10px] text-amber-800">Canteen &amp; Workplace delivery</span>
                      </div>

                      <div className="bg-orange-50/60 p-2.5 rounded-xl border border-orange-200/60">
                        <span className="text-stone-500 text-[10px] block font-medium">Shift End &amp; Bus Departure</span>
                        <strong className="text-stone-900 text-xs font-bold block mt-0.5">
                          {activeCompany.shiftEndTime}
                        </strong>
                        <span className="text-[10px] text-orange-800 truncate block">
                          {activeCompany.busBayLocation}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Operational Fleet summary & action buttons */}
                  <div className="flex items-center justify-between pt-2 border-t border-stone-100 flex-wrap gap-2">
                    <div className="text-xs text-stone-600">
                      <span className="font-bold text-stone-900">{activeCompanyRoutes.length}</span> of{' '}
                      <span className="font-bold text-stone-900">{activeCompany.busCount || activeCompanyRoutes.length}</span>{' '}
                      Buses Configured · <span className="font-semibold">{activeCompanyStaff.length} Employees</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          initiateBusWizard(
                            activeCompany.id,
                            Math.max(activeCompany.busCount || 1, activeCompanyRoutes.length + 1),
                            activeCompanyRoutes.length + 1
                          )
                        }
                        className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs rounded-xl flex items-center gap-1 shadow-xs transition-colors active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Bus (5 Stops)</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Section: Associated Routes Displayed in Separate Route Cards */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
                        <RouteIcon className="w-3.5 h-3.5 text-amber-600" />
                        <span>Operating Routes for {activeCompany.name} ({activeCompanyRoutes.length})</span>
                      </h3>
                      <p className="text-[10px] text-stone-400">
                        Click on any route card below to inspect its stops, assigned riders, and mapped kitchens
                      </p>
                    </div>
                  </div>

                  {activeCompanyRoutes.length === 0 ? (
                    <div className="text-center py-8 bg-white rounded-2xl border border-stone-200 text-xs text-stone-400 space-y-2">
                      <Bus className="w-8 h-8 text-stone-300 mx-auto" />
                      <p className="font-semibold text-stone-600">No routes configured for {activeCompany.name} yet.</p>
                      <button
                        onClick={() =>
                          initiateBusWizard(
                            activeCompany.id,
                            activeCompany.busCount || 2,
                            1
                          )
                        }
                        className="px-3 py-1.5 bg-amber-500 text-stone-950 text-xs font-bold rounded-xl shadow-xs"
                      >
                        + Configure Bus 1 with 5 Stops
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {activeCompanyRoutes.map((route, idx) => {
                        const firstStop = route.stops.find((s) => s.stopOrder === 1) || route.stops[0];
                        const routeStaff = customers.filter((c) =>
                          (route.assignedStaffIds || []).includes(c.id) || c.assignedRouteId === route.id
                        );
                        const routeKitchens = restaurants.filter((r) => r.routeId === route.id);

                        return (
                          <div
                            key={route.id}
                            className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs hover:border-amber-400 hover:shadow-md transition-all duration-150 space-y-3 group"
                          >
                            {/* Route Card Header */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center shrink-0 font-bold group-hover:bg-amber-500 group-hover:text-white transition-colors">
                                  <Bus className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-orange-800 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-md">
                                      {route.busNumber ? `${route.busNumber} · ` : ''}{route.routeNumber}
                                    </span>
                                  </div>
                                  <h4 className="text-sm font-bold text-stone-900 group-hover:text-amber-900 transition-colors mt-0.5 truncate">
                                    {route.name}
                                  </h4>
                                </div>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openChangeRouteNameModal(route);
                                  }}
                                  className="p-1.5 text-stone-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors"
                                  title="Edit Route"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteConfirm({
                                      type: 'route',
                                      id: route.id,
                                      name: `${route.routeNumber}: ${route.name}`,
                                    });
                                  }}
                                  className="p-1.5 text-stone-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                  title="Delete Route"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Departure & Stop Preview */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                              <div className="flex items-center gap-1.5 text-stone-700">
                                <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                                <span className="truncate">
                                  Departs: <strong>{route.departurePoint}</strong> at <strong>{route.departureTime}</strong>
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-stone-700">
                                <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span className="truncate">
                                  {route.stops.length} Stops (Handover: <strong>{firstStop ? firstStop.name.split(':')[0] : 'Stop 1'}</strong>)
                                </span>
                              </div>
                            </div>

                            {/* Badges strip */}
                            <div className="flex items-center justify-between text-[11px] text-stone-600 pt-1 border-t border-stone-100">
                              <div className="flex items-center gap-2">
                                <span className="bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-md text-[10px] font-semibold">
                                  {route.stops.length} Configured Stops
                                </span>
                                <span className="bg-stone-100 text-stone-700 px-2 py-0.5 rounded-md text-[10px] font-semibold">
                                  {routeStaff.length} Assigned Staff
                                </span>
                                {routeKitchens.length > 0 && (
                                  <span className="bg-orange-50 text-orange-800 border border-orange-200 px-2 py-0.5 rounded-md text-[10px] font-semibold">
                                    {routeKitchens.length} Kitchens
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Primary Button to View Detailed Route Details */}
                            <button
                              onClick={() => setSelectedRouteId(route.id)}
                              className="w-full py-2 px-3 bg-stone-900 hover:bg-amber-500 hover:text-stone-950 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-2xs transition-all active:scale-[0.99] group/btn"
                            >
                              <span>View Route Details, Stops &amp; Staff →</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================= LEVEL 3: SPECIFIC ROUTE DETAILS VIEW ================= */}
            {activeCompany && activeRoute && (
              <div className="space-y-4 animate-in fade-in duration-150">
                {/* Back to Company Routes Button */}
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setSelectedRouteId(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-stone-900 bg-white hover:bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-xl shadow-xs transition-colors active:scale-95"
                  >
                    <ArrowLeft className="w-4 h-4 text-stone-600" />
                    <span>Back to {activeCompany.name} Routes</span>
                  </button>
                  <span className="text-[11px] text-stone-500 font-medium">
                    Route Detail Inspector
                  </span>
                </div>

                {/* Specific Route Master Card */}
                <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-orange-800 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-md">
                          {activeRoute.busNumber ? `${activeRoute.busNumber} · ` : ''}{activeRoute.routeNumber}
                        </span>
                        <span className="text-[10px] text-stone-500 font-semibold truncate">
                          for {activeCompany.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1">
                        <h2 className="text-base font-bold text-stone-900">
                          {activeRoute.name}
                        </h2>
                        <button
                          type="button"
                          onClick={() => openChangeRouteNameModal(activeRoute)}
                          className="p-1 text-stone-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors shrink-0"
                          title="Change Bus Route Name"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 pt-2 border-t border-stone-100 text-xs">
                        <div className="text-stone-600">
                          <span className="text-stone-400 block text-[10px]">Departure Terminal &amp; Bay</span>
                          <strong className="text-stone-800 font-semibold">{activeRoute.departurePoint}</strong>
                        </div>
                        <div className="text-stone-600">
                          <span className="text-stone-400 block text-[10px]">Departure Time</span>
                          <strong className="text-stone-800 font-semibold">{activeRoute.departureTime}</strong>
                          <span className="text-[10px] text-amber-700 block">(Shift ends: {activeCompany.shiftEndTime})</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setDeleteConfirm({
                          type: 'route',
                          id: activeRoute.id,
                          name: `${activeRoute.routeNumber}: ${activeRoute.name}`,
                        })
                      }
                      className="p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors shrink-0"
                      title="Delete Route"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Quick Action Button to Edit Name */}
                  <div className="flex gap-2 pt-2 border-t border-stone-100">
                    <button
                      type="button"
                      onClick={() => openChangeRouteNameModal(activeRoute)}
                      className="flex-1 py-2 px-3 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-2xs transition-all"
                    >
                      <Pencil className="w-3.5 h-3.5 text-amber-700" />
                      <span>Change Route Name / Schedule</span>
                    </button>
                  </div>
                </div>

                {/* Assigned Staff on this Route */}
                <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-amber-600" />
                        <span>Assigned Commuting Staff ({activeRoute.assignedStaffIds?.length || 0})</span>
                      </h3>
                      <p className="text-[10px] text-stone-500">
                        Employees registered to commute on this bus route
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedStaffEmpIds(activeRoute.assignedStaffIds || []);
                        setShowAssignStaffModal(true);
                      }}
                      className="px-2.5 py-1 bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs rounded-xl flex items-center gap-1 shadow-xs"
                    >
                      <Users className="w-3 h-3 text-amber-400" />
                      <span>Manage Staff</span>
                    </button>
                  </div>

                  {(!activeRoute.assignedStaffIds || activeRoute.assignedStaffIds.length === 0) ? (
                    <div className="text-center py-3 bg-stone-50 rounded-xl text-xs text-stone-400">
                      No staff assigned yet. Click &quot;Manage Staff&quot; to assign riders.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {activeRoute.assignedStaffIds.map((empId) => {
                        const emp = customers.find((c) => c.id === empId);
                        return (
                          <div
                            key={empId}
                            className="bg-stone-50 border border-stone-200 px-2.5 py-1 rounded-xl text-xs flex items-center gap-1.5"
                          >
                            <span className="font-bold text-stone-800">{emp?.name || empId}</span>
                            <span className="text-[10px] text-stone-500 font-mono">({empId})</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* All Delivery Stops Along this Route */}
                <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-stone-900">
                        Delivery Stops along {activeRoute.routeNumber} ({activeRoute.stops.length})
                      </h3>
                      <p className="text-[10px] text-stone-500">
                        Stop 1 is the dedicated Bus Delivery Primary Handover Point
                      </p>
                    </div>
                    <button
                      onClick={() => setShowAddStopModal(true)}
                      className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs rounded-xl flex items-center gap-1 shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Stop</span>
                    </button>
                  </div>

                  {/* Stops List */}
                  <div className="space-y-2.5">
                    {activeRoute.stops.map((stop) => {
                      const isFirst = stop.stopOrder === 1;
                      const stopRestaurants = restaurants.filter((r) => r.stopId === stop.id);

                      return (
                        <div
                          key={stop.id}
                          className={`p-3 rounded-xl border transition-all ${
                            isFirst
                              ? 'bg-amber-50/60 border-amber-300 shadow-2xs'
                              : 'bg-stone-50 border-stone-200'
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-2">
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 ${
                                  isFirst ? 'bg-amber-500 text-white' : 'bg-stone-300 text-stone-700'
                                }`}
                              >
                                {stop.stopOrder}
                              </span>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-bold text-stone-900">
                                    {stop.name}
                                  </span>
                                  {isFirst && (
                                    <span className="bg-amber-500 text-white text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded">
                                      Primary Bus Handover Point
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-stone-500 mt-0.5">
                                  Landmark: {stop.landmark} · ETA: +{stop.estimatedMinutesFromDeparture} min from departure
                                </p>
                              </div>
                            </div>

                            <button
                              onClick={() =>
                                setDeleteConfirm({
                                  type: 'stop',
                                  id: stop.id,
                                  name: `${stop.name} (${activeRoute.routeNumber})`,
                                  routeId: activeRoute.id,
                                })
                              }
                              className="text-stone-400 hover:text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg transition-colors shrink-0"
                              title="Delete stop"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Mapped Kitchens */}
                          <div className="mt-2 pt-2 border-t border-stone-200/60 flex items-center justify-between text-[11px]">
                            <div className="flex items-center gap-1.5 text-stone-600">
                              <Store className="w-3.5 h-3.5 text-orange-600" />
                              <span className="font-semibold">Mapped Restaurants:</span>
                              <span className="text-stone-800">
                                {stopRestaurants.length > 0
                                  ? stopRestaurants.map((r) => r.name).join(', ')
                                  : 'None mapped yet'}
                              </span>
                            </div>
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

        {/* =================== TAB 2: CUSTOMER MANAGEMENT =================== */}
        {adminTab === 'customers' && (
          <CustomerManagement />
        )}

        {/* =================== TAB 3: RESTAURANT MANAGEMENT =================== */}
        {adminTab === 'restaurants' && (
          <RestaurantManagement />
        )}

        {/* =================== TAB 4: SYSTEM ORDERS =================== */}
        {adminTab === 'orders' && (
          <div className="space-y-3 animate-in fade-in duration-150">
            {/* Header & Back */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => setAdminTab('companies')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-stone-900 bg-white hover:bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-xl shadow-xs transition-colors active:scale-95"
              >
                <ArrowLeft className="w-4 h-4 text-stone-600" />
                <span>Back to Companies</span>
              </button>
              <span className="text-[11px] text-stone-500 font-medium">All Live Orders</span>
            </div>

            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Global Platform Orders ({orders.length})
              </h3>
            </div>

            {orders.length === 0 ? (
              <div className="text-center py-8 bg-white rounded-2xl border border-stone-200 text-xs text-stone-400">
                No orders placed yet.
              </div>
            ) : (
              orders.map((o) => (
                <div
                  key={o.id}
                  className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs text-xs space-y-2.5"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-stone-900">{o.id}</span>
                        <span className="font-semibold text-stone-700">· {o.customerName}</span>
                      </div>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        <strong className="text-stone-800">{o.companyName}</strong> → {o.restaurantName}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          o.deliveryType === 'BUS_DELIVERY'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {o.deliveryType.replace('_', ' ')}
                      </span>

                      <button
                        onClick={() =>
                          setDeleteConfirm({
                            type: 'order',
                            id: o.id,
                            name: `Order ${o.id} (${o.customerName})`,
                          })
                        }
                        className="text-stone-400 hover:text-rose-600 hover:bg-rose-50 p-1 rounded-lg transition-colors"
                        title="Delete Order Record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="text-[11px] text-stone-600 bg-stone-50 p-2 rounded-lg border border-stone-100">
                    <span className="font-medium text-stone-700">Delivery Target: </span>
                    {o.deliveryLocationNote}
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-stone-100">
                    <div className="space-x-1.5">
                      <span className="text-stone-500">Items: {o.items.length}</span>
                      <span>·</span>
                      <span>Total: <strong>₹{o.totalAmount}</strong></span>
                    </div>
                    <span className="font-semibold uppercase text-amber-700 bg-amber-50 px-2 py-0.5 rounded text-[10px]">
                      {o.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      {/* ===================== ADMIN BOTTOM NAVIGATION ===================== */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-stone-900 text-stone-400 border-t border-stone-800 max-w-[420px] mx-auto grid grid-cols-4 items-center h-14">
        <button
          onClick={() => setAdminTab('companies')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            adminTab === 'companies' ? 'text-amber-400 font-bold' : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span className="text-[10px] mt-0.5">Workplaces</span>
        </button>

        <button
          onClick={() => setAdminTab('customers')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            adminTab === 'customers' ? 'text-amber-400 font-bold' : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span className="text-[10px] mt-0.5">Customers</span>
        </button>

        <button
          onClick={() => setAdminTab('restaurants')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            adminTab === 'restaurants' ? 'text-amber-400 font-bold' : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          <Store className="w-4 h-4" />
          <span className="text-[10px] mt-0.5">Kitchens</span>
        </button>

        <button
          onClick={() => setAdminTab('orders')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            adminTab === 'orders' ? 'text-amber-400 font-bold' : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span className="text-[10px] mt-0.5">Orders</span>
        </button>
      </nav>

      {/* ===================== MODAL: Add Company ===================== */}
      {showAddCompanyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-4 shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100 mb-3">
              <button
                type="button"
                onClick={() => setShowAddCompanyModal(false)}
                className="p-1 -ml-1 text-stone-700 hover:text-stone-900 rounded-lg hover:bg-stone-100 flex items-center gap-1 text-xs font-bold transition-colors active:scale-95"
              >
                <ArrowLeft className="w-4 h-4 text-stone-800" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddCompanyModal(false)}
                className="text-stone-400 hover:text-stone-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">Add Company / Facility</h3>
                <p className="text-[10px] text-stone-500">Configure workplace details, shift timings, and fleet</p>
              </div>
            </div>

            <form onSubmit={handleCreateCompany} className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">Company / Facility Name *</label>
                <input
                  type="text"
                  required
                  value={newCompName}
                  onChange={(e) => {
                    setNewCompName(e.target.value);
                    if (!newCompCode && e.target.value.length >= 3) {
                      setNewCompCode(e.target.value.slice(0, 4).toUpperCase().replace(/\s+/g, '') + '-01');
                    }
                  }}
                  placeholder="e.g. Phoenix Robotics Plant"
                  className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">Company Code</label>
                  <input
                    type="text"
                    value={newCompCode}
                    onChange={(e) => setNewCompCode(e.target.value)}
                    placeholder="e.g. PHX-01"
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs uppercase focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">Industry</label>
                  <select
                    value={newCompIndustry}
                    onChange={(e) => setNewCompIndustry(e.target.value)}
                    className="w-full h-8 px-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  >
                    <option value="Manufacturing & Engineering">Manufacturing &amp; Eng</option>
                    <option value="Automotive & Machinery">Automotive &amp; Machinery</option>
                    <option value="IT & Technology Park">IT &amp; Technology Park</option>
                    <option value="Pharmaceuticals & Biotech">Pharma &amp; Biotech</option>
                    <option value="Electronics & Hardware">Electronics &amp; Hardware</option>
                    <option value="Logistics & Warehousing">Logistics &amp; Warehouse</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">Campus / Plant Address</label>
                <input
                  type="text"
                  value={newCompAddress}
                  onChange={(e) => setNewCompAddress(e.target.value)}
                  placeholder="e.g. Plot 42, Sector 8, Industrial Corridor"
                  className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">Lunch Break Start</label>
                  <input
                    type="text"
                    value={newCompLunch}
                    onChange={(e) => setNewCompLunch(e.target.value)}
                    placeholder="12:30 PM"
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">Lunch Break End</label>
                  <input
                    type="text"
                    value={newCompLunchEnd}
                    onChange={(e) => setNewCompLunchEnd(e.target.value)}
                    placeholder="01:15 PM"
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">Shift End Time</label>
                  <input
                    type="text"
                    value={newCompShiftEnd}
                    onChange={(e) => setNewCompShiftEnd(e.target.value)}
                    placeholder="05:30 PM"
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">Bus Bay Location</label>
                  <input
                    type="text"
                    value={newCompBusBay}
                    onChange={(e) => setNewCompBusBay(e.target.value)}
                    placeholder="Gate 1 Transport Terminal"
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Operating Buses Count */}
              <div className="bg-amber-50/80 border border-amber-200 p-2.5 rounded-xl">
                <label className="block text-[11px] font-bold text-amber-950 mb-1">
                  How many buses operate under this company? *
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={newCompBusCount}
                    onChange={(e) => setNewCompBusCount(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-20 h-8 px-2.5 bg-white border border-amber-300 rounded-lg text-xs font-bold text-stone-900 focus:ring-1 focus:ring-amber-500"
                  />
                  <div className="text-[11px] text-amber-900 leading-snug">
                    <span className="font-bold">{newCompBusCount} Buses</span>
                    <span className="block text-[10px] text-amber-700">
                      Guided setup will configure all {newCompBusCount} buses with 5 stops
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCompanyModal(false)}
                  className="flex-1 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs rounded-xl font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs rounded-xl font-bold transition-colors shadow-xs flex items-center justify-center gap-1.5"
                >
                  <span>Create &amp; Configure Buses</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: Step-by-Step Bus Wizard ===================== */}
      {showBusWizardModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-lg rounded-2xl p-4 sm:p-5 shadow-2xl border border-stone-200 my-auto max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                  <Bus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    Configure Bus {busWizardCurrentBusIndex} of {busWizardTotalBuses}
                  </h3>
                  <p className="text-[10px] text-stone-500">
                    For {companies.find((c) => c.id === busWizardCompanyId)?.name || 'Selected Company'}
                  </p>
                </div>
              </div>

              <span className="text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full">
                Bus {busWizardCurrentBusIndex} / {busWizardTotalBuses}
              </span>
            </div>

            <form onSubmit={handleSaveBusWizard} className="overflow-y-auto space-y-3.5 pr-1 text-xs mt-3">
              <div className="bg-stone-50 p-3 rounded-xl border border-stone-200/80 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                      Bus Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={busWizardBusNumber}
                      onChange={(e) => setBusWizardBusNumber(e.target.value)}
                      placeholder="e.g. Bus 1"
                      className="w-full h-8 px-2.5 bg-white border border-stone-300 rounded-lg text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                      Route Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={busWizardRouteNumber}
                      onChange={(e) => setBusWizardRouteNumber(e.target.value)}
                      placeholder="e.g. Route 1"
                      className="w-full h-8 px-2.5 bg-white border border-stone-300 rounded-lg text-xs font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Route Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={busWizardRouteName}
                    onChange={(e) => setBusWizardRouteName(e.target.value)}
                    placeholder="e.g. Central Express Line"
                    className="w-full h-8 px-2.5 bg-white border border-stone-300 rounded-lg text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                      Departure Bay
                    </label>
                    <input
                      type="text"
                      value={busWizardDeparturePoint}
                      onChange={(e) => setBusWizardDeparturePoint(e.target.value)}
                      className="w-full h-8 px-2.5 bg-white border border-stone-300 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                      Departure Time
                    </label>
                    <input
                      type="text"
                      value={busWizardDepartureTime}
                      onChange={(e) => setBusWizardDepartureTime(e.target.value)}
                      className="w-full h-8 px-2.5 bg-white border border-stone-300 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* 5 Stops configuration */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-600 block">
                  5 Configured Stops along this Route
                </span>

                {busWizardStops.map((stop, idx) => (
                  <div key={idx} className="p-2.5 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-stone-900">Stop {idx + 1}</span>
                      {idx === 0 && (
                        <span className="text-[9px] bg-amber-500 text-white font-bold px-1.5 py-0.5 rounded">
                          Primary Handover Point
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="text"
                        required
                        value={stop.name}
                        onChange={(e) => {
                          const u = [...busWizardStops];
                          u[idx].name = e.target.value;
                          setBusWizardStops(u);
                        }}
                        className="col-span-2 h-7 px-2 bg-white border border-stone-300 rounded-lg text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        value={stop.estimatedMinutesFromDeparture}
                        onChange={(e) => {
                          const u = [...busWizardStops];
                          u[idx].estimatedMinutesFromDeparture = parseInt(e.target.value) || (idx + 1) * 10;
                          setBusWizardStops(u);
                        }}
                        placeholder="ETA"
                        className="h-7 px-2 bg-white border border-stone-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-2 border-t border-stone-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowBusWizardModal(false)}
                  className="flex-1 py-2.5 bg-stone-100 text-stone-700 text-xs rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-2 py-2.5 bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs rounded-xl font-bold shadow-xs flex items-center justify-center gap-1.5"
                >
                  {busWizardCurrentBusIndex < busWizardTotalBuses ? (
                    <>
                      <span>Save Bus {busWizardCurrentBusIndex} &amp; Next</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 text-emerald-950" />
                      <span>Save Bus {busWizardCurrentBusIndex} &amp; Finish</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: Change Bus Route Name ===================== */}
      {showEditRouteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-2xl p-4 sm:p-5 shadow-2xl border border-stone-200 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                  <Pencil className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Change Bus Route Name</h3>
                  <p className="text-[10px] text-stone-500">Edit route details and schedule</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEditRouteModal(false)}
                className="text-stone-400 hover:text-stone-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRouteName} className="mt-3.5 space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-stone-800 mb-1">
                  Bus Route Name *
                </label>
                <input
                  type="text"
                  required
                  value={editRouteName}
                  onChange={(e) => setEditRouteName(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-amber-300 rounded-xl text-xs font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-2xs"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Bus Number
                  </label>
                  <input
                    type="text"
                    value={editRouteBusNumber}
                    onChange={(e) => setEditRouteBusNumber(e.target.value)}
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Route Number
                  </label>
                  <input
                    type="text"
                    value={editRouteNumber}
                    onChange={(e) => setEditRouteNumber(e.target.value)}
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Departure Point
                  </label>
                  <input
                    type="text"
                    value={editRouteDeparturePoint}
                    onChange={(e) => setEditRouteDeparturePoint(e.target.value)}
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Departure Time
                  </label>
                  <input
                    type="text"
                    value={editRouteDepartureTime}
                    onChange={(e) => setEditRouteDepartureTime(e.target.value)}
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowEditRouteModal(false)}
                  className="flex-1 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs rounded-xl font-bold transition-colors shadow-xs flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: Add Stop ===================== */}
      {showAddStopModal && activeRoute && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-4 shadow-xl border border-stone-200">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100 mb-2">
              <h3 className="text-sm font-bold text-stone-900">
                Add Stop to {activeRoute.routeNumber}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddStopModal(false)}
                className="text-stone-400 hover:text-stone-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddStop} className="space-y-2">
              <div>
                <label className="block text-[11px] font-semibold text-stone-600">Stop Name</label>
                <input
                  type="text"
                  required
                  value={newStopName}
                  onChange={(e) => setNewStopName(e.target.value)}
                  placeholder="e.g. Stop 6: City Circle"
                  className="w-full h-8 px-2 bg-stone-50 border rounded-lg text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600">Landmark</label>
                  <input
                    type="text"
                    value={newStopLandmark}
                    onChange={(e) => setNewStopLandmark(e.target.value)}
                    placeholder="e.g. Near Transit Hub"
                    className="w-full h-8 px-2 bg-stone-50 border rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600">ETA (+mins)</label>
                  <input
                    type="number"
                    value={newStopETA}
                    onChange={(e) => setNewStopETA(Number(e.target.value))}
                    className="w-full h-8 px-2 bg-stone-50 border rounded-lg text-xs"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddStopModal(false)}
                  className="flex-1 py-1.5 bg-stone-100 text-stone-700 text-xs rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-stone-900 text-white text-xs rounded-lg font-bold"
                >
                  Add Stop
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: Assign Staff ===================== */}
      {showAssignStaffModal && activeRoute && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-4 shadow-xl border border-stone-200 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100 mb-2">
              <h3 className="text-sm font-bold text-stone-900">
                Assign Staff to {activeRoute.routeNumber}
              </h3>
              <button
                type="button"
                onClick={() => setShowAssignStaffModal(false)}
                className="text-stone-400 hover:text-stone-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-stone-500 mb-2">
              Check employees who travel on this bus:
            </p>

            <form onSubmit={handleAssignStaff} className="flex-1 overflow-y-auto space-y-2 pr-1">
              {activeCompanyStaff.map((emp) => {
                const isChecked = selectedStaffEmpIds.includes(emp.id);
                return (
                  <label
                    key={emp.id}
                    className="flex items-center gap-2 p-2 rounded-lg bg-stone-50 border border-stone-200 text-xs cursor-pointer hover:bg-amber-50"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedStaffEmpIds((prev) => [...prev, emp.id]);
                        } else {
                          setSelectedStaffEmpIds((prev) => prev.filter((id) => id !== emp.id));
                        }
                      }}
                      className="rounded text-amber-600 focus:ring-amber-500"
                    />
                    <div>
                      <span className="font-bold text-stone-900">{emp.name}</span>
                      <span className="text-stone-500 ml-1">({emp.id})</span>
                      <p className="text-[10px] text-stone-400">{emp.department}</p>
                    </div>
                  </label>
                );
              })}

              <div className="flex gap-2 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowAssignStaffModal(false)}
                  className="flex-1 py-1.5 bg-stone-100 text-stone-700 text-xs rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-stone-900 text-white text-xs rounded-lg font-bold"
                >
                  Save Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: Delete Record Confirmation ===================== */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-4 shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2.5 text-rose-600 mb-2.5">
              <div className="w-8 h-8 rounded-full bg-rose-50 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4.5 h-4.5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">Confirm Deletion</h3>
                <p className="text-[10px] text-stone-400 capitalize">
                  Delete {deleteConfirm.type} record
                </p>
              </div>
            </div>

            <p className="text-xs text-stone-600 mb-3 leading-relaxed">
              Are you sure you want to permanently delete this {deleteConfirm.type}:{' '}
              <strong className="text-stone-900">{deleteConfirm.name}</strong>?
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs rounded-xl font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (deleteConfirm.type === 'company') {
                    deleteCompany(deleteConfirm.id);
                    if (selectedCompanyId === deleteConfirm.id) {
                      setSelectedCompanyId(null);
                      setSelectedRouteId(null);
                    }
                  } else if (deleteConfirm.type === 'route') {
                    deleteRoute(deleteConfirm.id);
                    if (selectedRouteId === deleteConfirm.id) {
                      setSelectedRouteId(null);
                    }
                  } else if (deleteConfirm.type === 'stop') {
                    if (deleteConfirm.routeId) {
                      deleteStop(deleteConfirm.routeId, deleteConfirm.id);
                    }
                  } else if (deleteConfirm.type === 'restaurant') {
                    deleteRestaurant(deleteConfirm.id);
                  } else if (deleteConfirm.type === 'order') {
                    deleteOrder(deleteConfirm.id);
                  }
                  setDeleteConfirm(null);
                }}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs rounded-xl font-bold flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Yes, Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
