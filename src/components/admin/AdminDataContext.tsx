import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { buildDemoDataset } from './demoData';
import type { AdminDataset } from './adminTypes';
import { ToastStack, type ToastItem } from './ui';

const STORAGE_KEY = 'qb_admin_demo_dataset_v1';

interface AdminContextValue {
  data: AdminDataset;
  setData: React.Dispatch<React.SetStateAction<AdminDataset>>;
  notify: (message: string, type?: ToastItem['type']) => void;
  logActivity: (type: string, description: string, module: string) => void;
  metrics: {
    totalCustomers: number;
    activeCustomers: number;
    totalRestaurants: number;
    activeRestaurants: number;
    totalBuses: number;
    activeBuses: number;
    activeRoutes: number;
    todayOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    missedOrders: number;
    totalRevenue: number;
    totalCommission: number;
    deliveryFees: number;
    shopPayouts: number;
    avgOrderValue: number;
    pendingApprovals: number;
    activeCoupons: number;
    opsTeamSize: number;
    deliverySuccessRate: number;
    missedRate: number;
    avgPrepTime: number;
    avgOrdersPerBus: number;
  };
}

const AdminCtx = createContext<AdminContextValue | null>(null);

export const AdminDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { customers, restaurants, routes, companies } = useApp();
  const [data, setData] = useState<AdminDataset>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as AdminDataset;
    } catch {
      /* ignore corrupt cache */
    }
    return buildDemoDataset({ customers, restaurants, routes, companies });
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* storage quota */
    }
  }, [data]);

  const notify = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  const logActivity = useCallback((type: string, description: string, module: string) => {
    setData((prev) => ({
      ...prev,
      activity: [
        {
          id: `ACT-${Date.now()}`,
          timestamp: new Date().toISOString(),
          adminName: 'Sohail Khan',
          adminId: 'QB-ADMIN-0001',
          type,
          description,
          module,
        },
        ...prev.activity,
      ],
    }));
  }, []);

  const metrics = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const counted = data.orders.filter((o) => ['Delivered', 'Out for Delivery', 'Preparing', 'Placed', 'Confirmed', 'Cancelled', 'Missed'].includes(o.status));
    const revenueOrders = data.orders.filter((o) => o.status === 'Delivered' || o.status === 'Out for Delivery');
    const totalRevenue = revenueOrders.reduce((s, o) => s + o.amount + o.deliveryFee, 0);
    const totalCommission = revenueOrders.reduce((s, o) => s + o.commission, 0);
    const deliveryFees = revenueOrders.reduce((s, o) => s + o.deliveryFee, 0);
    const shopPayouts = totalRevenue - totalCommission - deliveryFees;
    const delivered = data.orders.filter((o) => o.status === 'Delivered').length;
    const missed = data.orders.filter((o) => o.status === 'Missed').length;
    const cancelled = data.orders.filter((o) => o.status === 'Cancelled').length;
    return {
      totalCustomers: data.customers.length,
      activeCustomers: data.customers.filter((c) => c.status === 'Active').length,
      totalRestaurants: data.restaurants.length,
      activeRestaurants: data.restaurants.filter((r) => r.status === 'Active').length,
      totalBuses: data.buses.length,
      activeBuses: data.buses.filter((b) => b.status === 'Active').length,
      activeRoutes: data.routes.filter((r) => r.status === 'Active').length,
      todayOrders: data.orders.filter((o) => o.date.slice(0, 10) === today).length,
      completedOrders: delivered,
      cancelledOrders: cancelled,
      missedOrders: missed,
      totalRevenue,
      totalCommission,
      deliveryFees,
      shopPayouts,
      avgOrderValue: revenueOrders.length ? Math.round(totalRevenue / revenueOrders.length) : 0,
      pendingApprovals: data.restaurants.filter((r) => r.verification === 'Pending').length,
      activeCoupons: data.coupons.filter((c) => c.status === 'Active').length,
      opsTeamSize: data.team.filter((t) => t.status === 'Active').length,
      deliverySuccessRate: counted.length ? Number(((delivered / counted.length) * 100).toFixed(1)) : 0,
      missedRate: counted.length ? Number(((missed / counted.length) * 100).toFixed(1)) : 0,
      avgPrepTime: Math.round(data.restaurants.reduce((s, r) => s + r.prepTimeMinutes, 0) / Math.max(1, data.restaurants.length)),
      avgOrdersPerBus: Number((data.orders.length / Math.max(1, data.buses.length)).toFixed(1)),
    };
  }, [data]);

  return (
    <AdminCtx.Provider value={{ data, setData, notify, logActivity, metrics }}>
      {children}
      <ToastStack items={toasts} />
    </AdminCtx.Provider>
  );
};

export function useAdminData(): AdminContextValue {
  const ctx = useContext(AdminCtx);
  if (!ctx) throw new Error('useAdminData must be used inside AdminDataProvider');
  return ctx;
}
