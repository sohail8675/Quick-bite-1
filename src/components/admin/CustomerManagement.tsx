import React, { useState, useMemo } from 'react';
import {
  Users,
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
  Sparkles,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { EmployeeCustomer, Company, BusRoute, DeliveryType } from '../../types';
import { CustomerDetailsModal } from './CustomerDetailsModal';
import { ExcelImportModal } from './ExcelImportModal';
import { exportCustomersToExcel } from '../../utils/excelUtils';

export const CustomerManagement: React.FC = () => {
  const {
    customers,
    companies,
    routes,
    orders,
    addCustomerAdmin,
    updateCustomer,
    deleteCustomer,
    bulkAddCustomers,
    bulkAddRestaurants,
  } = useApp();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState<string>('ALL');
  const [selectedDeliveryFilter, setSelectedDeliveryFilter] = useState<string>('ALL');

  // Modals state
  const [selectedCustomerForView, setSelectedCustomerForView] = useState<EmployeeCustomer | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);

  // Add customer form state
  const [newCustName, setNewCustName] = useState('');
  const [newCustId, setNewCustId] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustCompId, setNewCustCompId] = useState(companies[0]?.id || '');
  const [newCustDept, setNewCustDept] = useState('Assembly Unit A');
  const [newCustDeliveryPref, setNewCustDeliveryPref] = useState<DeliveryType>('BUS_DELIVERY');
  const [newCustRouteId, setNewCustRouteId] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');

  // Notification banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Filtered customer list
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      // Company filter
      if (selectedCompanyFilter !== 'ALL' && c.companyId !== selectedCompanyFilter) {
        return false;
      }

      // Delivery type filter
      if (selectedDeliveryFilter !== 'ALL' && c.preferredDeliveryType !== selectedDeliveryFilter) {
        return false;
      }

      // Search query
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const comp = companies.find((co) => co.id === c.companyId);
      const rt = routes.find((r) => r.id === c.assignedRouteId);

      return (
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.department.toLowerCase().includes(q) ||
        (comp && (comp.name.toLowerCase().includes(q) || comp.code.toLowerCase().includes(q))) ||
        (rt && (rt.name.toLowerCase().includes(q) || rt.routeNumber.toLowerCase().includes(q)))
      );
    });
  }, [customers, companies, routes, searchQuery, selectedCompanyFilter, selectedDeliveryFilter]);

  // Handle Add Customer Form
  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim() || !newCustPhone.trim() || !newCustCompId) return;

    const created = addCustomerAdmin({
      id: newCustId.trim() ? newCustId.trim().toUpperCase() : undefined,
      name: newCustName.trim(),
      phone: newCustPhone.trim(),
      companyId: newCustCompId,
      department: newCustDept.trim(),
      preferredDeliveryType: newCustDeliveryPref,
      assignedRouteId: newCustRouteId || undefined,
      email: newCustEmail.trim() || undefined,
      status: 'ACTIVE',
    });

    setShowAddCustomerModal(false);
    setNewCustName('');
    setNewCustId('');
    setNewCustPhone('');
    setNewCustEmail('');
    setToastMessage(`Customer ${created.name} (${created.id}) registered successfully!`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleExport = () => {
    exportCustomersToExcel(customers, companies, routes);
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
              <Users className="w-4 h-4 text-amber-600" />
              <span>Customer Management</span>
            </h2>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Manage workplace commuters, route assignments, preferences, and bulk onboarding
            </p>
          </div>

          {/* Action Buttons: Excel Import, Export, Add Manual */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowImportModal(true)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs active:scale-95"
              title="Bulk import customers from Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel Import</span>
            </button>

            <button
              onClick={handleExport}
              className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs rounded-xl flex items-center gap-1 transition-colors"
              title="Export all customers to Excel spreadsheet"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>

            <button
              onClick={() => setShowAddCustomerModal(true)}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Customer</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Pills */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1 border-t border-stone-100">
          <div className="bg-stone-50 p-2 rounded-xl border border-stone-100">
            <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
              Registered Customers
            </span>
            <span className="text-sm font-extrabold text-stone-900">{customers.length}</span>
          </div>
          <div className="bg-orange-50/70 p-2 rounded-xl border border-orange-200/60">
            <span className="text-[10px] uppercase font-bold text-orange-800 block mb-0.5">
              Bus Commuters
            </span>
            <span className="text-sm font-extrabold text-orange-950">
              {customers.filter((c) => c.preferredDeliveryType === 'BUS_DELIVERY').length}
            </span>
          </div>
          <div className="bg-amber-50/70 p-2 rounded-xl border border-amber-200/60">
            <span className="text-[10px] uppercase font-bold text-amber-800 block mb-0.5">
              Workplaces Mapped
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
            placeholder="Search by customer name, Employee ID (e.g. EMP-9021), phone, or department..."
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

        {/* Filters Bar: Company & Delivery Preference */}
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
            <span>All Companies ({customers.length})</span>
          </button>

          {companies.map((comp) => {
            const count = customers.filter((c) => c.companyId === comp.id).length;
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

      {/* Customer Cards List */}
      {filteredCustomers.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-2xl border border-stone-200 text-xs text-stone-400 space-y-2">
          <Users className="w-8 h-8 text-stone-300 mx-auto" />
          <p className="font-semibold text-stone-600">No customers found matching your filter.</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCompanyFilter('ALL');
              setSelectedDeliveryFilter('ALL');
            }}
            className="text-amber-700 underline text-[11px] font-medium"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCustomers.map((cust) => {
            const comp = companies.find((co) => co.id === cust.companyId);
            const rt = routes.find((r) => r.id === cust.assignedRouteId);
            const custOrders = orders.filter((o) => o.customerId === cust.id || o.customerEmpId === cust.id);
            const totalSpent = custOrders.reduce((sum, o) => sum + o.totalAmount, 0);

            return (
              <div
                key={cust.id}
                className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs hover:shadow-md hover:border-amber-400 transition-all duration-150 space-y-3 group"
              >
                {/* Top Row: Avatar, Name, Employee ID, Status, Delete */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-amber-500 group-hover:text-stone-950 transition-colors">
                      {cust.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-stone-900 group-hover:text-amber-900 transition-colors">
                          {cust.name}
                        </h3>
                        <span className="font-mono text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.5 rounded">
                          {cust.id}
                        </span>
                        <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 px-1.5 py-0.2 rounded uppercase">
                          {cust.status || 'Active'}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>{cust.department}</span>
                        <span className="text-stone-300">·</span>
                        <span className="text-stone-700 font-medium">📞 {cust.phone}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (window.confirm(`Delete customer ${cust.name} (${cust.id})?`)) {
                        deleteCustomer(cust.id);
                      }
                    }}
                    className="text-stone-300 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition-colors shrink-0"
                    title="Delete Customer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Company & Transit Assignment Box */}
                <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-stone-700 truncate">
                      <Building2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <strong className="text-stone-900">{comp?.name || 'Company Mapped'}</strong>
                    </div>
                    {comp?.code && (
                      <span className="font-mono text-[9px] font-bold text-stone-500 bg-white px-1.5 py-0.2 rounded border border-stone-200">
                        {comp.code}
                      </span>
                    )}
                  </div>

                  {rt ? (
                    <div className="flex items-center gap-1 text-[11px] text-orange-900 bg-orange-50/70 p-1.5 rounded-lg border border-orange-200/60 truncate">
                      <Bus className="w-3 h-3 text-orange-600 shrink-0" />
                      <span className="truncate">
                        {rt.busNumber ? `${rt.busNumber} · ` : ''}{rt.routeNumber} ({rt.name}) - Bay: {rt.departurePoint}
                      </span>
                    </div>
                  ) : (
                    <div className="text-[10px] text-stone-400 pl-4.5">
                      Delivery Preference: <strong>{cust.preferredDeliveryType === 'BUS_DELIVERY' ? 'Bus Handover' : 'Company Lunch'}</strong>
                    </div>
                  )}
                </div>

                {/* Order Stats & View Details Action */}
                <div className="flex items-center justify-between pt-1 border-t border-stone-100 text-xs gap-2">
                  <div className="flex items-center gap-2 text-[11px] text-stone-500">
                    <span className="flex items-center gap-1">
                      <ShoppingBag className="w-3 h-3 text-amber-600" />
                      <strong>{custOrders.length}</strong> orders
                    </span>
                    <span>·</span>
                    <span>₹{totalSpent} spent</span>
                  </div>

                  <button
                    onClick={() => setSelectedCustomerForView(cust)}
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

      {/* Customer Details Modal */}
      {selectedCustomerForView && (
        <CustomerDetailsModal
          customer={selectedCustomerForView}
          company={companies.find((co) => co.id === selectedCustomerForView.companyId)}
          route={routes.find((r) => r.id === selectedCustomerForView.assignedRouteId)}
          orders={orders}
          onClose={() => setSelectedCustomerForView(null)}
          onDelete={(id) => {
            deleteCustomer(id);
            setSelectedCustomerForView(null);
          }}
          onUpdate={(id, updates) => {
            updateCustomer(id, updates);
            setSelectedCustomerForView((prev) => (prev ? { ...prev, ...updates } : null));
          }}
        />
      )}

      {/* Excel Import Modal */}
      {showImportModal && (
        <ExcelImportModal
          type="customer"
          companies={companies}
          routes={routes}
          existingCustomers={customers}
          existingRestaurants={[]}
          onClose={() => setShowImportModal(false)}
          onImportCustomers={bulkAddCustomers}
          onImportRestaurants={bulkAddRestaurants}
        />
      )}

      {/* Manual Add Customer Modal */}
      {showAddCustomerModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-4 shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Add Customer</h3>
                  <p className="text-[10px] text-stone-500">Register employee commuter profile</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCustomerModal(false)}
                className="text-stone-400 hover:text-stone-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="space-y-2.5 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                  Employee Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => {
                    setNewCustName(e.target.value);
                    if (!newCustId && e.target.value.length >= 3) {
                      setNewCustId(`EMP-${Math.floor(1000 + Math.random() * 9000)}`);
                    }
                  }}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Employee ID
                  </label>
                  <input
                    type="text"
                    value={newCustId}
                    onChange={(e) => setNewCustId(e.target.value)}
                    placeholder="EMP-4102"
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                  Assigned Workplace / Company *
                </label>
                <select
                  value={newCustCompId}
                  onChange={(e) => setNewCustCompId(e.target.value)}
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
                    Department
                  </label>
                  <input
                    type="text"
                    value={newCustDept}
                    onChange={(e) => setNewCustDept(e.target.value)}
                    placeholder="Assembly Line"
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Delivery Preference
                  </label>
                  <select
                    value={newCustDeliveryPref}
                    onChange={(e) => setNewCustDeliveryPref(e.target.value as DeliveryType)}
                    className="w-full h-8 px-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  >
                    <option value="BUS_DELIVERY">Bus Delivery</option>
                    <option value="COMPANY_DELIVERY">Company Lunch</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                  Assigned Commute Bus Route (Optional)
                </label>
                <select
                  value={newCustRouteId}
                  onChange={(e) => setNewCustRouteId(e.target.value)}
                  className="w-full h-8 px-2 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                >
                  <option value="">-- Dynamic Route Selection by User --</option>
                  {routes
                    .filter((r) => r.companyId === newCustCompId)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.busNumber ? `${r.busNumber} · ` : ''}{r.routeNumber} ({r.name})
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex gap-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowAddCustomerModal(false)}
                  className="flex-1 py-2 bg-stone-100 text-stone-700 text-xs rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs rounded-xl font-bold shadow-xs"
                >
                  Register Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
