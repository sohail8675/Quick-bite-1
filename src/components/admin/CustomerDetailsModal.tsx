import React, { useState } from 'react';
import {
  X,
  User,
  Phone,
  Mail,
  Building2,
  Bus,
  MapPin,
  Clock,
  ShoppingBag,
  CheckCircle2,
  Calendar,
  AlertCircle,
  Copy,
  Check,
  Trash2,
  Pencil,
  ChevronRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { EmployeeCustomer, Company, BusRoute, Order } from '../../types';

interface CustomerDetailsModalProps {
  customer: EmployeeCustomer;
  company?: Company;
  route?: BusRoute;
  orders: Order[];
  onClose: () => void;
  onDelete: (empId: string) => void;
  onUpdate?: (empId: string, updates: Partial<EmployeeCustomer>) => void;
}

export const CustomerDetailsModal: React.FC<CustomerDetailsModalProps> = ({
  customer,
  company,
  route,
  orders,
  onClose,
  onDelete,
  onUpdate,
}) => {
  const [copied, setCopied] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(customer.name);
  const [editPhone, setEditPhone] = useState(customer.phone);
  const [editDept, setEditDept] = useState(customer.department);
  const [editEmail, setEditEmail] = useState(customer.email || '');

  // Calculate customer orders
  const customerOrders = orders.filter((o) => o.customerId === customer.id || o.customerEmpId === customer.id);
  const totalSpent = customerOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const activeOrders = customerOrders.filter((o) => !['delivered', 'cancelled'].includes(o.status));

  // Find stop 1 of assigned route if any
  const firstStop = route?.stops?.[0];

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdate) {
      onUpdate(customer.id, {
        name: editName.trim(),
        phone: editPhone.trim(),
        department: editDept.trim(),
        email: editEmail.trim() || undefined,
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
            <div className="w-13 h-13 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center font-bold text-lg shrink-0 shadow-inner">
              {customer.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  {customer.name}
                </h2>
                <span className="font-mono text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-lg">
                  {customer.id}
                </span>
                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-md uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  {customer.status || 'Active'}
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-1 flex items-center gap-1.5 flex-wrap">
                <span>{customer.department}</span>
                <span className="text-stone-600">·</span>
                <span className="text-amber-300/90 font-medium">{company?.name || 'Company Assigned'}</span>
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
              <span className="text-sm font-extrabold text-stone-900">{customerOrders.length}</span>
            </div>
            <div className="bg-white p-2.5 rounded-2xl border border-stone-200 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                Total Spent
              </span>
              <span className="text-sm font-extrabold text-amber-700">₹{totalSpent}</span>
            </div>
            <div className="bg-white p-2.5 rounded-2xl border border-stone-200 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                Active Orders
              </span>
              <span className="text-sm font-extrabold text-emerald-700">{activeOrders.length}</span>
            </div>
          </div>

          {/* Edit Form Mode */}
          {isEditing ? (
            <form onSubmit={handleSaveEdit} className="bg-white p-4 rounded-2xl border border-amber-300 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                <span className="font-bold text-stone-900 text-xs flex items-center gap-1.5">
                  <Pencil className="w-3.5 h-3.5 text-amber-600" />
                  Edit Customer Profile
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
                <label className="block text-[11px] font-bold text-stone-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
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
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">Department</label>
                  <input
                    type="text"
                    value={editDept}
                    onChange={(e) => setEditDept(e.target.value)}
                    className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="employee@company.com"
                  className="w-full h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                />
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
                  className="flex-1 py-1.5 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold rounded-xl text-xs shadow-xs"
                >
                  Save Profile Changes
                </button>
              </div>
            </form>
          ) : null}

          {/* CARD 1: Personal & Account Information */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <div className="flex items-center gap-1.5 text-stone-900 font-bold text-xs">
                <User className="w-3.5 h-3.5 text-amber-600" />
                <span>Personal &amp; Account Details</span>
              </div>
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="text-[11px] font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded-lg transition-colors"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                  Employee ID
                </span>
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-stone-900 text-xs">{customer.id}</span>
                  <button
                    onClick={() => handleCopy(customer.id, 'empid')}
                    className="text-stone-400 hover:text-stone-700 p-1"
                    title="Copy Employee ID"
                  >
                    {copied === 'empid' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                  Contact Phone
                </span>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900 text-xs flex items-center gap-1">
                    <Phone className="w-3 h-3 text-stone-400" />
                    {customer.phone}
                  </span>
                  <button
                    onClick={() => handleCopy(customer.phone, 'phone')}
                    className="text-stone-400 hover:text-stone-700 p-1"
                    title="Copy Phone"
                  >
                    {copied === 'phone' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                  Email Address
                </span>
                <span className="font-medium text-stone-800 text-xs truncate block">
                  {customer.email || `${customer.id.toLowerCase()}@workplace.internal`}
                </span>
              </div>

              <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                <span className="text-[10px] uppercase font-bold text-stone-400 block mb-0.5">
                  Registration Date
                </span>
                <span className="font-medium text-stone-800 text-xs flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-stone-400" />
                  {customer.registeredDate || 'March 2026'}
                </span>
              </div>
            </div>
          </div>

          {/* CARD 2: Workplace & Facility Details */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs space-y-3">
            <div className="flex items-center gap-1.5 text-stone-900 font-bold text-xs pb-2 border-b border-stone-100">
              <Building2 className="w-3.5 h-3.5 text-amber-600" />
              <span>Assigned Workplace &amp; Shift Schedule</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2 bg-stone-50 p-3 rounded-xl border border-stone-100">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-stone-900 text-xs">
                      {company?.name || 'Company Not Mapped'}
                    </span>
                    {company?.code && (
                      <span className="font-mono text-[10px] font-bold bg-amber-100 text-amber-900 px-1.5 py-0.2 rounded border border-amber-300">
                        {company.code}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-amber-600 shrink-0" />
                    <span>{company?.address || 'Main Campus Facility'}</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                  <span className="text-[10px] uppercase font-bold text-stone-400 flex items-center gap-1 mb-0.5">
                    <Clock className="w-3 h-3 text-amber-600" />
                    Lunch Break Window
                  </span>
                  <span className="font-bold text-stone-800 text-xs">
                    {company?.lunchBreakStart || '12:30 PM'} - {company?.lunchBreakEnd || '01:15 PM'}
                  </span>
                </div>

                <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                  <span className="text-[10px] uppercase font-bold text-stone-400 flex items-center gap-1 mb-0.5">
                    <Bus className="w-3 h-3 text-orange-600" />
                    Shift End &amp; Bus Bay
                  </span>
                  <span className="font-bold text-stone-800 text-xs block">
                    {company?.shiftEndTime || '04:30 PM'}
                  </span>
                  <span className="text-[10px] text-stone-500 truncate block">
                    {company?.busBayLocation || 'Gate 3 Bay'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* CARD 3: Commute Bus & Handover Setup */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <div className="flex items-center gap-1.5 text-stone-900 font-bold text-xs">
                <Bus className="w-3.5 h-3.5 text-orange-600" />
                <span>Commute Bus &amp; Food Receiving Setup</span>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase ${
                  customer.preferredDeliveryType === 'BUS_DELIVERY'
                    ? 'bg-orange-100 text-orange-800 border border-orange-200'
                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                }`}
              >
                {customer.preferredDeliveryType === 'BUS_DELIVERY' ? 'Bus Handover' : 'Company Lunch'}
              </span>
            </div>

            {route ? (
              <div className="space-y-2">
                <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/80">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-amber-950 text-xs">
                        {route.busNumber ? `${route.busNumber} · ` : ''}{route.routeNumber}
                      </span>
                      <span className="text-amber-800 text-xs font-semibold">({route.name})</span>
                    </div>
                    <span className="text-[10px] font-bold bg-amber-200/80 text-amber-900 px-1.5 py-0.5 rounded">
                      Departure {route.departureTime}
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-900/80 mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-amber-700 shrink-0" />
                    <span>Departure Bay: <strong>{route.departurePoint}</strong></span>
                  </p>
                </div>

                {firstStop && (
                  <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200/70 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-stone-900 text-xs">
                          {firstStop.name}
                        </span>
                        <span className="text-[9px] font-bold bg-emerald-100 text-emerald-900 px-1.5 py-0.2 rounded">
                          Stop 1 Handover
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        Landmark: <strong>{firstStop.landmark}</strong> (ETA: +{firstStop.estimatedMinutesFromDeparture} min from departure)
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-center text-xs text-stone-500">
                No specific commute bus assigned yet. Employee selects route dynamically during checkout.
              </div>
            )}
          </div>

          {/* CARD 4: Order History & Activity Log */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <div className="flex items-center gap-1.5 text-stone-900 font-bold text-xs">
                <ShoppingBag className="w-3.5 h-3.5 text-amber-600" />
                <span>Customer Order History ({customerOrders.length})</span>
              </div>
            </div>

            {customerOrders.length === 0 ? (
              <div className="p-4 bg-stone-50 rounded-xl border border-stone-100 text-center text-xs text-stone-400">
                No meal orders placed yet by this customer.
              </div>
            ) : (
              <div className="space-y-2">
                {customerOrders.slice(0, 5).map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3 bg-stone-50 hover:bg-amber-50/40 rounded-xl border border-stone-200 transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-stone-900 text-xs">{ord.id}</span>
                        <span className="text-stone-400">·</span>
                        <span className="font-bold text-stone-800 text-xs">₹{ord.totalAmount}</span>
                      </div>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                          ord.status === 'delivered'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ord.status === 'cancelled'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {ord.status}
                      </span>
                    </div>

                    <div className="text-[11px] text-stone-600 flex items-center justify-between">
                      <span className="truncate">🍽️ {ord.restaurantName} ({ord.items.length} items)</span>
                      <span className="font-mono font-bold text-stone-500 text-[10px] bg-white px-1.5 py-0.5 rounded border border-stone-200">
                        {ord.handoverCode}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Modal Action Footer */}
        <div className="bg-white p-3.5 sm:p-4 border-t border-stone-200 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Are you sure you want to delete customer ${customer.name} (${customer.id})?`)) {
                onDelete(customer.id);
                onClose();
              }
            }}
            className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 active:scale-95"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Record</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors active:scale-95"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
