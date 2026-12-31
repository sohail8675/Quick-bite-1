import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UserRole,
  DeliveryType,
  OrderStatus,
  Company,
  BusRoute,
  BusStop,
  Restaurant,
  EmployeeCustomer,
  Order,
  OrderItem,
  MenuItem,
  OrderAuditEntry,
  BusServiceType,
} from '../types';
import { ASSETS } from '../utils/assets';
import {
  INITIAL_COMPANIES,
  INITIAL_ROUTES,
  INITIAL_RESTAURANTS,
  INITIAL_CUSTOMERS,
  INITIAL_ORDERS,
} from '../data/initialData';
import { getRouteService, getServiceFee } from '../data/services';
import { stopRepeatingAlert } from '../utils/alertUtils';
import {
  auth,
  onAuthStateChanged,
  firebaseSignOut,
  syncUserProfileToFirestore,
} from '../firebase';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  clearStaffSession,
  createStaffSession,
  getStaffAccount,
  getStaffSession,
  type StaffSession,
} from '../utils/staffAuth';

interface CartState {
  restaurantId: string | null;
  items: OrderItem[];
}

interface AppContextType {
  // Auth state
  currentUserRole: UserRole | null;
  currentCustomer: EmployeeCustomer | null;
  currentRestaurant: Restaurant | null;
  currentStaff: StaffSession | null;
  isAdmin: boolean;
  isOps: boolean;
  firebaseUser: FirebaseUser | null;
  firebaseUid: string | null;

  // Master Data
  companies: Company[];
  routes: BusRoute[];
  restaurants: Restaurant[];
  customers: EmployeeCustomer[];
  orders: Order[];

  // Cart & Ordering
  cart: CartState;
  selectedDeliveryType: DeliveryType;
  setSelectedDeliveryType: (type: DeliveryType) => void;
  addToCart: (restaurantId: string, item: MenuItem) => void;
  removeFromCart: (menuItemId: string) => void;
  updateCartQuantity: (menuItemId: string, delta: number) => void;
  clearCart: () => void;
  placeOrder: (details: {
    deliveryType: DeliveryType;
    serviceType?: BusServiceType;
    routeId?: string;
    stopId?: string;
    deliveryLocationNote: string;
    lunchBreakTarget?: string;
  }) => Order | null;

  // Auth Actions
  loginCustomer: (empId: string) => boolean;
  loginCustomerWithFirebasePhone: (
    user: FirebaseUser,
    options?: { name?: string; companyId?: string; empId?: string }
  ) => Promise<EmployeeCustomer>;
  connectFirebaseUidToCustomer: (empId: string, uid: string, phone?: string) => Promise<void>;
  signupCustomer: (data: {
    name: string;
    phone: string;
    companyId: string;
    department: string;
    assignedRouteId?: string;
    preferredDeliveryType?: DeliveryType;
    firebaseUid?: string;
  }) => EmployeeCustomer;
  loginRestaurant: (id: string, pass?: string) => boolean;
  switchRestaurant: (restaurantId: string) => void;
  createDemoOrderForRestaurant: (restaurantId: string, deliveryType?: DeliveryType) => Order;
  loginStaff: (id: string) => Promise<boolean>;
  logout: () => void;

  // Admin Actions (The Control Center)
  addCompany: (companyData: Omit<Company, 'id'>) => Company;
  updateCompany: (id: string, updates: Partial<Company>) => void;
  deleteCompany: (companyId: string) => void;
  addRoute: (routeData: Omit<BusRoute, 'id'>) => BusRoute;
  addBusWithRouteAndStops: (
    companyId: string,
    busData: {
      busNumber: string;
      routeNumber: string;
      name: string;
      departurePoint: string;
      departureTime: string;
      stops: {
        name: string;
        landmark: string;
        estimatedMinutesFromDeparture: number;
      }[];
    }
  ) => BusRoute;
  updateRoute: (id: string, updates: Partial<BusRoute>) => void;
  deleteRoute: (routeId: string) => void;
  addStop: (routeId: string, stopData: Omit<BusStop, 'id' | 'routeId'>) => void;
  updateStop: (routeId: string, stopId: string, updates: Partial<BusStop>) => void;
  deleteStop: (routeId: string, stopId: string) => void;
  assignStaffToRoute: (routeId: string, staffEmpIds: string[]) => void;
  onboardRestaurant: (restaurantData: {
    id?: string;
    name: string;
    tagline: string;
    cuisine: string;
    phone: string;
    companyId: string;
    routeId: string;
    stopId: string;
    operatingHours: string;
    password?: string;
  }) => Restaurant;
  updateRestaurantCredentials: (restaurantId: string, newPassword: string) => void;
  deleteRestaurant: (restaurantId: string) => void;
  deleteOrder: (orderId: string) => void;
  deleteCustomer: (empId: string) => void;
  addCustomerAdmin: (customerData: {
    id?: string;
    name: string;
    phone: string;
    companyId: string;
    department?: string;
    preferredDeliveryType?: DeliveryType;
    assignedRouteId?: string;
    email?: string;
    shiftTiming?: string;
    status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  }) => EmployeeCustomer;
  updateCustomer: (empId: string, updates: Partial<EmployeeCustomer>) => void;
  bulkAddCustomers: (newCustomers: EmployeeCustomer[]) => { addedCount: number; duplicateCount: number; skippedIds: string[] };
  updateRestaurant: (restaurantId: string, updates: Partial<Restaurant>) => void;
  bulkAddRestaurants: (newRestaurants: Restaurant[]) => { addedCount: number; duplicateCount: number; skippedIds: string[] };

  // Restaurant Actions
  updateOrderStatus: (
    orderId: string,
    newStatus: OrderStatus,
    actor?: { id: string; name: string },
    remark?: string
  ) => void;
  toggleMenuItemAvailability: (restaurantId: string, menuItemId: string) => void;
  addMenuItem: (restaurantId: string, item: Omit<MenuItem, 'id'>) => MenuItem;
  updateMenuItem: (restaurantId: string, menuItemId: string, updates: Partial<MenuItem>) => void;
  deleteMenuItem: (restaurantId: string, menuItemId: string) => void;

  // Active Customer Navigation Helpers
  customerActiveTab: 'order' | 'routes' | 'orders' | 'profile';
  setCustomerActiveTab: (tab: 'order' | 'routes' | 'orders' | 'profile') => void;
  inspectedRouteId: string | null;
  setInspectedRouteId: (routeId: string | null) => void;
  switchCustomerCompany: (companyId: string) => void;

  // Phone Frame toggle for testing mobile ergonomics
  isPhoneFramePreview: boolean;
  setIsPhoneFramePreview: React.Dispatch<React.SetStateAction<boolean>>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);
const ROUTES_MIGRATION_KEY = 'qb_v4_routes_migrated';
const CART_STORAGE_KEY = 'qb_v4_cart';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load initial data from localStorage if available (v3 includes 5 stops per bus and Channel Play company)
  const [companies, setCompanies] = useState<Company[]>(() => {
    const saved = localStorage.getItem('qb_v3_companies');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* ignore */ }
    }
    return INITIAL_COMPANIES;
  });

  const [routes, setRoutes] = useState<BusRoute[]>(() => {
    const saved = localStorage.getItem('qb_v3_routes');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const savedRoutes = parsed as BusRoute[];
          // An explicitly empty saved list is a valid admin state, not a request to reseed.
          if (savedRoutes.length === 0) return [];

          const hasServiceMetadata = savedRoutes.some((route) => Boolean(route.serviceType));
          const seedById = new Map(INITIAL_ROUTES.map((route) => [route.id, route]));
          const normalized = savedRoutes.map((route) => ({
            ...route,
            serviceType: route.serviceType || seedById.get(route.id)?.serviceType || 'LOCAL',
          }));
          const hasMigrated = localStorage.getItem(ROUTES_MIGRATION_KEY) === 'true';
          // Only a legacy, wholly untagged route list needs demo backfill. Once saved
          // routes carry service metadata, deletions and admin edits remain authoritative.
          const shouldBackfill = !hasMigrated && !hasServiceMetadata;
          if (!shouldBackfill) return normalized;

          const savedIds = new Set(normalized.map((route) => route.id));
          const companyIds = new Set(companies.map((company) => company.id));
          const missingDemoRoutes = INITIAL_ROUTES.filter((route) => {
            if (!route.id.startsWith('route-demo-') || !companyIds.has(route.companyId)) return false;
            if (savedIds.has(route.id)) return false;
            // Do not add a second route for a service the customer already has.
            return !normalized.some((savedRoute) =>
              savedRoute.companyId === route.companyId
              && getRouteService(savedRoute) === route.serviceType
            );
          });
          return [...normalized, ...missingDemoRoutes];
        }
      } catch (e) { /* ignore malformed saved data */ }
    }
    return INITIAL_ROUTES;
  });

  const [restaurants, setRestaurants] = useState<Restaurant[]>(() => {
    const saved = localStorage.getItem('qb_v3_restaurants');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* ignore */ }
    }
    return INITIAL_RESTAURANTS;
  });

  const [customers, setCustomers] = useState<EmployeeCustomer[]>(() => {
    const saved = localStorage.getItem('qb_v3_customers');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* ignore */ }
    }
    return INITIAL_CUSTOMERS;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('qb_v3_orders');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* ignore */ }
    }
    return INITIAL_ORDERS;
  });

  // Current session
  // Staff roles (ops/admin) are never restored from localStorage; they require
  // a validated, short-lived tab session created after credential verification.
  const [currentUserRole, setCurrentUserRole] = useState<UserRole | null>(() => {
    const saved = localStorage.getItem('qb_role');
    if (saved === 'customer' || saved === 'restaurant') return saved;
    if (saved === 'admin' || saved === 'ops') localStorage.removeItem('qb_role');
    return null;
  });

  const [currentStaff, setCurrentStaff] = useState<StaffSession | null>(null);

  // Restore a valid staff session when the tab is refreshed
  useEffect(() => {
    let active = true;
    getStaffSession().then((session) => {
      if (!active || !session) return;
      setCurrentStaff(session);
      setCurrentUserRole(session.role);
    });
    return () => {
      active = false;
    };
  }, []);

  const [currentCustomerId, setCurrentCustomerId] = useState<string | null>(() => {
    return localStorage.getItem('qb_customer_id') || 'EMP-9021'; // default to Vikram Sethi (Channel Play Company)
  });

  const [currentRestaurantId, setCurrentRestaurantId] = useState<string | null>(() => {
    return localStorage.getItem('qb_restaurant_id') || 'REST-CHPLAY-01';
  });

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);

  // Monitor Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user && user.phoneNumber) {
        // Link with existing customer profile by phone or UID if not already linked
        setCustomers((prev) =>
          prev.map((c) => {
            if (
              (c.phone && user.phoneNumber && c.phone.replace(/\s+/g, '') === user.phoneNumber.replace(/\s+/g, '')) ||
              c.firebaseUid === user.uid
            ) {
              return { ...c, firebaseUid: user.uid };
            }
            return c;
          })
        );
      }
    });
    return () => unsubscribe();
  }, []);

  const [customerActiveTab, setCustomerActiveTab] = useState<'order' | 'routes' | 'orders' | 'profile'>('order');
  const [inspectedRouteId, setInspectedRouteId] = useState<string | null>(null);

  const [selectedDeliveryType, setSelectedDeliveryType] = useState<DeliveryType>('BUS_DELIVERY');

  const [cart, setCart] = useState<CartState>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CartState>;
        if (parsed && Array.isArray(parsed.items)) {
          const items = parsed.items.filter((item) =>
            item
            && typeof item.menuItemId === 'string'
            && typeof item.name === 'string'
            && typeof item.price === 'number'
            && Number.isFinite(item.price)
            && typeof item.quantity === 'number'
            && Number.isFinite(item.quantity)
            && item.quantity > 0
          ).map((item) => ({ ...item, quantity: Math.max(1, Math.floor(item.quantity)) }));
          const restaurantId = typeof parsed.restaurantId === 'string' ? parsed.restaurantId : null;
          return restaurantId && items.length > 0 ? { restaurantId, items } : { restaurantId: null, items: [] };
        }
      }
    } catch (e) { /* ignore malformed or unavailable cart storage */ }
    return { restaurantId: null, items: [] };
  });

  const [isPhoneFramePreview, setIsPhoneFramePreview] = useState<boolean>(true);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('qb_v3_companies', JSON.stringify(companies));
  }, [companies]);

  useEffect(() => {
    localStorage.setItem('qb_v3_routes', JSON.stringify(routes));
    localStorage.setItem(ROUTES_MIGRATION_KEY, 'true');
  }, [routes]);

  useEffect(() => {
    localStorage.setItem('qb_v3_restaurants', JSON.stringify(restaurants));
  }, [restaurants]);

  useEffect(() => {
    localStorage.setItem('qb_v3_customers', JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('qb_v3_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (currentUserRole === 'customer' || currentUserRole === 'restaurant') {
      localStorage.setItem('qb_role', currentUserRole);
    } else {
      localStorage.removeItem('qb_role');
    }
  }, [currentUserRole]);

  useEffect(() => {
    if (currentCustomerId) {
      localStorage.setItem('qb_customer_id', currentCustomerId);
    } else {
      localStorage.removeItem('qb_customer_id');
    }
  }, [currentCustomerId]);

  useEffect(() => {
    if (currentRestaurantId) {
      localStorage.setItem('qb_restaurant_id', currentRestaurantId);
    } else {
      localStorage.removeItem('qb_restaurant_id');
    }
  }, [currentRestaurantId]);

  // Derived current entities (Resilient: never leave restaurant view empty if restaurants exist)
  const currentCustomer = customers.find((c) => c.id === currentCustomerId) || null;
  const currentRestaurant =
    restaurants.find((r) => r.id === currentRestaurantId) ||
    (restaurants.length > 0 ? restaurants[0] : null);
  const isAdmin = currentUserRole === 'admin' && currentStaff?.role === 'admin';
  const isOps = currentUserRole === 'ops' && currentStaff?.role === 'ops';

  // --- Auth Handlers ---
  const connectFirebaseUidToCustomer = async (empId: string, uid: string, phone?: string): Promise<void> => {
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id === empId) {
          return { ...c, firebaseUid: uid, phone: phone || c.phone };
        }
        return c;
      })
    );
    if (firebaseUser) {
      await syncUserProfileToFirestore(firebaseUser, {
        empId,
        role: 'customer',
        phone: phone || firebaseUser.phoneNumber || '',
      });
    }
  };

  const loginCustomerWithFirebasePhone = async (
    user: FirebaseUser,
    options?: { name?: string; companyId?: string; empId?: string }
  ): Promise<EmployeeCustomer> => {
    const rawPhone = user.phoneNumber || '';
    const cleanPhone = rawPhone.replace(/\s+/g, '');

    // Search for existing employee profile matching Firebase UID, Phone, or specified empId
    let found = customers.find(
      (c) =>
        c.firebaseUid === user.uid ||
        (cleanPhone && c.phone && c.phone.replace(/\s+/g, '') === cleanPhone) ||
        (options?.empId && c.id.toUpperCase() === options.empId.toUpperCase())
    );

    if (found) {
      // Connect UID if not yet connected
      if (found.firebaseUid !== user.uid) {
        found = { ...found, firebaseUid: user.uid, phone: user.phoneNumber || found.phone };
        setCustomers((prev) => prev.map((c) => (c.id === found!.id ? found! : c)));
      }
      setCurrentCustomerId(found.id);
      setCurrentUserRole('customer');

      // Sync Firestore profile document under /users/{uid}
      await syncUserProfileToFirestore(user, {
        uid: user.uid,
        phone: user.phoneNumber || found.phone,
        role: 'customer',
        name: found.name,
        empId: found.id,
        companyId: found.companyId,
      });

      return found;
    }

    // If new user signing in via phone OTP, auto-create customer profile
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const generatedEmpId = options?.empId || `EMP-${randomNum}`;
    const newCustomer: EmployeeCustomer = {
      id: generatedEmpId,
      firebaseUid: user.uid,
      name: options?.name || user.displayName || 'Verified Employee',
      phone: user.phoneNumber || '+91 98000 00000',
      companyId: options?.companyId || companies[0]?.id || 'comp-channelplay',
      department: 'Operations',
      preferredDeliveryType: 'BUS_DELIVERY',
    };

    setCustomers((prev) => [newCustomer, ...prev]);
    setCurrentCustomerId(newCustomer.id);
    setCurrentUserRole('customer');

    // Sync to Firestore 'users' collection with user's Firebase UID
    await syncUserProfileToFirestore(user, {
      uid: user.uid,
      phone: user.phoneNumber || newCustomer.phone,
      role: 'customer',
      name: newCustomer.name,
      empId: newCustomer.id,
      companyId: newCustomer.companyId,
    });

    return newCustomer;
  };

  const loginCustomer = (empId: string): boolean => {
    const trimmed = empId.trim().toUpperCase();
    const found = customers.find((c) => c.id.toUpperCase() === trimmed);
    if (found) {
      setCurrentCustomerId(found.id);
      setCurrentUserRole('customer');
      if (firebaseUser && !found.firebaseUid) {
        connectFirebaseUidToCustomer(found.id, firebaseUser.uid, firebaseUser.phoneNumber || undefined);
      }
      return true;
    }
    return false;
  };

  const signupCustomer = (data: {
    name: string;
    phone: string;
    companyId: string;
    department: string;
    assignedRouteId?: string;
    preferredDeliveryType?: DeliveryType;
    firebaseUid?: string;
  }): EmployeeCustomer => {
    // Generate clean Employee ID: EMP-xxxx
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newEmpId = `EMP-${randomNum}`;

    const newCust: EmployeeCustomer = {
      id: newEmpId,
      firebaseUid: data.firebaseUid || firebaseUser?.uid,
      name: data.name.trim(),
      phone: data.phone.trim(),
      companyId: data.companyId,
      department: data.department.trim(),
      assignedRouteId: data.assignedRouteId,
      preferredDeliveryType: data.preferredDeliveryType || 'BUS_DELIVERY',
    };

    setCustomers((prev) => [newCust, ...prev]);
    setCurrentCustomerId(newCust.id);
    setCurrentUserRole('customer');

    // If currently authenticated with Firebase, sync to Firestore
    if (firebaseUser) {
      syncUserProfileToFirestore(firebaseUser, {
        uid: firebaseUser.uid,
        phone: data.phone.trim(),
        role: 'customer',
        name: data.name.trim(),
        empId: newCust.id,
        companyId: data.companyId,
      });
    }

    return newCust;
  };

  const loginRestaurant = (id: string, pass?: string): boolean => {
    const trimmedId = id.trim().toUpperCase();
    const found = restaurants.find((r) => r.id.toUpperCase() === trimmedId);
    if (found) {
      // If a non-empty password was passed, verify it; otherwise allow (e.g. 1-click kitchen switchers)
      if (pass !== undefined && pass !== '' && found.password && found.password !== pass.trim()) {
        return false;
      }
      setCurrentRestaurantId(found.id);
      setCurrentUserRole('restaurant');
      return true;
    }
    return false;
  };

  const switchRestaurant = (restaurantId: string) => {
    const found = restaurants.find((r) => r.id === restaurantId);
    if (found) {
      setCurrentRestaurantId(found.id);
      setCurrentUserRole('restaurant');
    }
  };

  const loginStaff = async (id: string): Promise<boolean> => {
    const account = getStaffAccount(id);
    if (!account) return false;
    const session = await createStaffSession(account);
    setCurrentStaff(session);
    setCurrentUserRole(session.role);
    return true;
  };

  const logout = () => {
    clearStaffSession();
    setCurrentStaff(null);
    setCurrentUserRole(null);
    setCurrentCustomerId(null);
    setCurrentRestaurantId(null);
    setCart({ restaurantId: null, items: [] });
    firebaseSignOut(auth).catch(() => {});
  };

  // --- Admin Operations ---
  const addCompany = (companyData: Omit<Company, 'id'>): Company => {
    const newId = `comp-${Date.now().toString(36)}`;
    const newComp: Company = {
      id: newId,
      ...companyData,
    };
    setCompanies((prev) => [...prev, newComp]);
    return newComp;
  };

  const updateCompany = (id: string, updates: Partial<Company>) => {
    setCompanies((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
  };

  const deleteCompany = (companyId: string) => {
    setCompanies((prev) => prev.filter((c) => c.id !== companyId));
    // Cascade cleanup for clean operational state
    setRoutes((prev) => prev.filter((r) => r.companyId !== companyId));
    setRestaurants((prev) => prev.filter((rest) => rest.companyId !== companyId));
    setCustomers((prev) => prev.filter((cust) => cust.companyId !== companyId));
    setOrders((prev) => prev.filter((o) => o.companyId !== companyId));
  };

  const addRoute = (routeData: Omit<BusRoute, 'id'>): BusRoute => {
    const newId = `route-${Date.now().toString(36)}`;
    const newRoute: BusRoute = {
      id: newId,
      ...routeData,
    };
    setRoutes((prev) => [...prev, newRoute]);
    return newRoute;
  };

  const addBusWithRouteAndStops = (
    companyId: string,
    busData: {
      busNumber: string;
      routeNumber: string;
      name: string;
      departurePoint: string;
      departureTime: string;
      stops: {
        name: string;
        landmark: string;
        estimatedMinutesFromDeparture: number;
      }[];
    }
  ): BusRoute => {
    const newRouteId = `route-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
    const formattedStops: BusStop[] = busData.stops.slice(0, 5).map((stop, idx) => ({
      id: `stop-${newRouteId}-${idx + 1}`,
      routeId: newRouteId,
      stopOrder: idx + 1,
      name: stop.name.trim() || `Stop ${idx + 1}`,
      landmark: stop.landmark.trim() || 'Designated Handover / Landmark',
      isFirstStop: idx === 0,
      estimatedMinutesFromDeparture: Number(stop.estimatedMinutesFromDeparture) || (idx + 1) * 10,
    }));

    const existingCompanyRoutes = routes.filter((r) => r.companyId === companyId);
    const busNum = busData.busNumber.trim() || `Bus ${existingCompanyRoutes.length + 1}`;
    const routeNum = busData.routeNumber.trim() || `Route ${existingCompanyRoutes.length + 1}`;

    const newRoute: BusRoute = {
      id: newRouteId,
      companyId,
      busNumber: busNum,
      routeNumber: routeNum,
      name: busData.name.trim(),
      departurePoint: busData.departurePoint.trim(),
      departureTime: busData.departureTime.trim(),
      assignedStaffIds: [],
      stops: formattedStops,
    };

    setRoutes((prev) => [...prev, newRoute]);
    return newRoute;
  };

  const switchCustomerCompany = (companyId: string) => {
    if (!currentCustomerId) return;
    const targetRoutes = routes.filter((r) => r.companyId === companyId);
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === currentCustomerId
          ? {
              ...c,
              companyId,
              assignedRouteId: targetRoutes[0]?.id || undefined,
            }
          : c
      )
    );
    // Clear cart if switching company to avoid cross-company ordering
    setCart({ restaurantId: null, items: [] });
  };

  const updateRoute = (id: string, updates: Partial<BusRoute>) => {
    setRoutes((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
    );
  };

  const deleteRoute = (routeId: string) => {
    setRoutes((prev) => prev.filter((r) => r.id !== routeId));
    setRestaurants((prev) =>
      prev.map((rest) => (rest.routeId === routeId ? { ...rest, routeId: '', stopId: '' } : rest))
    );
    setCustomers((prev) =>
      prev.map((c) => (c.assignedRouteId === routeId ? { ...c, assignedRouteId: undefined } : c))
    );
  };

  const addStop = (routeId: string, stopData: Omit<BusStop, 'id' | 'routeId'>) => {
    const newStopId = `stop-${Date.now().toString(36)}`;
    setRoutes((prev) =>
      prev.map((r) => {
        if (r.id === routeId) {
          const newStop: BusStop = {
            id: newStopId,
            routeId,
            ...stopData,
          };
          const stops = [...r.stops, newStop].sort((a, b) => a.stopOrder - b.stopOrder);
          return { ...r, stops };
        }
        return r;
      })
    );
  };

  const updateStop = (routeId: string, stopId: string, updates: Partial<BusStop>) => {
    setRoutes((prev) =>
      prev.map((r) => {
        if (r.id === routeId) {
          const stops = r.stops
            .map((s) => (s.id === stopId ? { ...s, ...updates } : s))
            .sort((a, b) => a.stopOrder - b.stopOrder);
          return { ...r, stops };
        }
        return r;
      })
    );
  };

  const deleteStop = (routeId: string, stopId: string) => {
    setRoutes((prev) =>
      prev.map((r) => {
        if (r.id === routeId) {
          const filtered = r.stops.filter((s) => s.id !== stopId);
          // Renumber stops and preserve handover stop flag
          const renumbered = filtered.map((s, idx) => ({
            ...s,
            stopOrder: idx + 1,
            isFirstStop: idx === 0,
          }));
          return { ...r, stops: renumbered };
        }
        return r;
      })
    );
  };

  const assignStaffToRoute = (routeId: string, staffEmpIds: string[]) => {
    setRoutes((prev) =>
      prev.map((r) => (r.id === routeId ? { ...r, assignedStaffIds: staffEmpIds } : r))
    );
  };

  const onboardRestaurant = (data: {
    id?: string;
    name: string;
    tagline: string;
    cuisine: string;
    phone: string;
    companyId: string;
    routeId: string;
    stopId: string;
    operatingHours: string;
    password?: string;
  }): Restaurant => {
    // Generate fallback unique ID and password if not provided by Admin
    const comp = companies.find((c) => c.id === data.companyId);
    const compPrefix = (comp?.code || 'QB').split('-')[0].toUpperCase();
    const countForComp = restaurants.filter((r) => r.companyId === data.companyId).length + 1;
    const fallbackId = `REST-${compPrefix}-${String(countForComp).padStart(2, '0')}`;
    const generatedId = data.id?.trim().toUpperCase() || fallbackId;
    const generatedPassword =
      data.password?.trim() ||
      `Chef@${compPrefix}${Math.floor(100 + Math.random() * 900)}`;

    const defaultImage =
      data.cuisine.toLowerCase().includes('snack') || data.cuisine.toLowerCase().includes('chai')
        ? ASSETS.snacksTea
        : ASSETS.heroSnack;

    const newRestaurant: Restaurant = {
      id: generatedId,
      password: generatedPassword,
      name: data.name.trim(),
      tagline: data.tagline.trim(),
      cuisine: data.cuisine.trim(),
      phone: data.phone.trim(),
      rating: 4.8,
      image: defaultImage,
      companyId: data.companyId,
      routeId: data.routeId,
      stopId: data.stopId,
      operatingHours: data.operatingHours.trim() || '08:00 AM - 08:00 PM',
      createdAt: new Date().toISOString().split('T')[0],
      menu: [
        {
          id: `m-${Date.now()}-1`,
          name: 'Factory Worker Express Lunch Box',
          description: 'Nutritious balanced lunch bowl with warm flatbread, curry, rice and pickle.',
          price: 130,
          category: 'Lunch Meals',
          isVeg: true,
          available: true,
          image: ASSETS.heroSnack,
          prepTimeMinutes: 12,
        },
        {
          id: `m-${Date.now()}-2`,
          name: 'Evening Bus Snack & Chai Combo',
          description: 'Spiced hot samosas with fresh mint chutney and sealed cutting chai.',
          price: 60,
          category: 'Quick Snacks',
          isVeg: true,
          available: true,
          image: ASSETS.snacksTea,
          prepTimeMinutes: 8,
        },
      ],
    };

    setRestaurants((prev) => [newRestaurant, ...prev]);
    return newRestaurant;
  };

  const updateRestaurantCredentials = (restaurantId: string, newPassword: string) => {
    setRestaurants((prev) =>
      prev.map((r) => (r.id === restaurantId ? { ...r, password: newPassword.trim() } : r))
    );
  };

  const deleteRestaurant = (restaurantId: string) => {
    setRestaurants((prev) => prev.filter((r) => r.id !== restaurantId));
    setCart((prev) => (prev.restaurantId === restaurantId ? { restaurantId: null, items: [] } : prev));
  };

  const deleteOrder = (orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
  };

  const deleteCustomer = (empId: string) => {
    setCustomers((prev) => prev.filter((c) => c.id !== empId));
  };

  const addCustomerAdmin = (customerData: {
    id?: string;
    name: string;
    phone: string;
    companyId: string;
    department?: string;
    preferredDeliveryType?: DeliveryType;
    assignedRouteId?: string;
    email?: string;
    shiftTiming?: string;
    status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  }): EmployeeCustomer => {
    const generatedId = customerData.id?.trim().toUpperCase() || `EMP-${Math.floor(1000 + Math.random() * 9000)}`;
    const newCustomer: EmployeeCustomer = {
      id: generatedId,
      name: customerData.name.trim(),
      phone: customerData.phone.trim(),
      companyId: customerData.companyId,
      department: customerData.department?.trim() || 'General Operations',
      preferredDeliveryType: customerData.preferredDeliveryType || 'BUS_DELIVERY',
      assignedRouteId: customerData.assignedRouteId,
      email: customerData.email?.trim(),
      shiftTiming: customerData.shiftTiming?.trim() || '08:30 AM - 05:00 PM',
      registeredDate: new Date().toISOString().split('T')[0],
      status: customerData.status || 'ACTIVE',
    };

    setCustomers((prev) => [newCustomer, ...prev]);

    // If route assigned, also update route's assignedStaffIds
    if (newCustomer.assignedRouteId) {
      setRoutes((prevRoutes) =>
        prevRoutes.map((r) =>
          r.id === newCustomer.assignedRouteId && !r.assignedStaffIds.includes(newCustomer.id)
            ? { ...r, assignedStaffIds: [...r.assignedStaffIds, newCustomer.id] }
            : r
        )
      );
    }

    return newCustomer;
  };

  const updateCustomer = (empId: string, updates: Partial<EmployeeCustomer>) => {
    setCustomers((prev) =>
      prev.map((c) => (c.id === empId ? { ...c, ...updates } : c))
    );

    // If route assignment changed, keep route assignedStaffIds in sync
    if (updates.assignedRouteId !== undefined) {
      setRoutes((prevRoutes) =>
        prevRoutes.map((r) => {
          if (r.id === updates.assignedRouteId) {
            return {
              ...r,
              assignedStaffIds: r.assignedStaffIds.includes(empId) ? r.assignedStaffIds : [...r.assignedStaffIds, empId],
            };
          } else {
            return {
              ...r,
              assignedStaffIds: r.assignedStaffIds.filter((id) => id !== empId),
            };
          }
        })
      );
    }
  };

  const bulkAddCustomers = (newCustomers: EmployeeCustomer[]) => {
    const existingIds = new Set(customers.map((c) => c.id.trim().toUpperCase()));
    const existingPhones = new Set(customers.map((c) => c.phone.trim()));

    const uniqueToAdd: EmployeeCustomer[] = [];
    const skippedIds: string[] = [];
    let duplicateCount = 0;

    newCustomers.forEach((nc) => {
      const idUpper = nc.id.trim().toUpperCase();
      if (existingIds.has(idUpper) || existingPhones.has(nc.phone.trim())) {
        duplicateCount++;
        skippedIds.push(nc.id);
      } else {
        existingIds.add(idUpper);
        if (nc.phone) existingPhones.add(nc.phone.trim());
        uniqueToAdd.push({
          ...nc,
          id: idUpper,
          registeredDate: nc.registeredDate || new Date().toISOString().split('T')[0],
          status: nc.status || 'ACTIVE',
        });
      }
    });

    if (uniqueToAdd.length > 0) {
      setCustomers((prev) => [...uniqueToAdd, ...prev]);

      // Sync route assignments
      uniqueToAdd.forEach((c) => {
        if (c.assignedRouteId) {
          setRoutes((prevRoutes) =>
            prevRoutes.map((r) =>
              r.id === c.assignedRouteId && !r.assignedStaffIds.includes(c.id)
                ? { ...r, assignedStaffIds: [...r.assignedStaffIds, c.id] }
                : r
            )
          );
        }
      });
    }

    return {
      addedCount: uniqueToAdd.length,
      duplicateCount,
      skippedIds,
    };
  };

  const updateRestaurant = (restaurantId: string, updates: Partial<Restaurant>) => {
    setRestaurants((prev) =>
      prev.map((r) => (r.id === restaurantId ? { ...r, ...updates } : r))
    );
  };

  const bulkAddRestaurants = (newRestaurants: Restaurant[]) => {
    const existingIds = new Set(restaurants.map((r) => r.id.trim().toUpperCase()));
    const existingNames = new Set(restaurants.map((r) => r.name.trim().toLowerCase()));

    const uniqueToAdd: Restaurant[] = [];
    const skippedIds: string[] = [];
    let duplicateCount = 0;

    newRestaurants.forEach((nr) => {
      const idUpper = nr.id.trim().toUpperCase();
      const nameLower = nr.name.trim().toLowerCase();

      if (existingIds.has(idUpper) || existingNames.has(nameLower)) {
        duplicateCount++;
        skippedIds.push(nr.id);
      } else {
        existingIds.add(idUpper);
        existingNames.add(nameLower);

        const defaultImage =
          nr.cuisine.toLowerCase().includes('snack') || nr.cuisine.toLowerCase().includes('chai')
            ? ASSETS.snacksTea
            : ASSETS.heroSnack;

        const defaultMenu: MenuItem[] = nr.menu && nr.menu.length > 0 ? nr.menu : [
          {
            id: `m-${Date.now()}-${Math.floor(Math.random() * 1000)}-1`,
            name: `${nr.name} Signature Meal Tray`,
            description: 'Freshly prepared meal bowl with hot flatbreads, curry, rice, and fresh salad.',
            price: 135,
            category: 'Lunch Meals',
            isVeg: true,
            available: true,
            image: ASSETS.heroSnack,
            prepTimeMinutes: 10,
          },
          {
            id: `m-${Date.now()}-${Math.floor(Math.random() * 1000)}-2`,
            name: 'Transit Quick Snack Combo',
            description: 'Hot savory snack combo with dipping chutney and sealed masala beverage.',
            price: 65,
            category: 'Quick Snacks',
            isVeg: true,
            available: true,
            image: ASSETS.snacksTea,
            prepTimeMinutes: 7,
          },
        ];

        uniqueToAdd.push({
          ...nr,
          id: idUpper,
          rating: nr.rating || 4.8,
          image: nr.image || defaultImage,
          operatingHours: nr.operatingHours || '08:00 AM - 08:00 PM',
          createdAt: nr.createdAt || new Date().toISOString().split('T')[0],
          status: nr.status || 'ACTIVE',
          menu: defaultMenu,
        });
      }
    });

    if (uniqueToAdd.length > 0) {
      setRestaurants((prev) => [...uniqueToAdd, ...prev]);
    }

    return {
      addedCount: uniqueToAdd.length,
      duplicateCount,
      skippedIds,
    };
  };

  // --- Cart and Ordering ---
  const addToCart = (restaurantId: string, item: MenuItem) => {
    setCart((prev) => {
      // If adding from another restaurant, reset cart to that restaurant
      if (prev.restaurantId && prev.restaurantId !== restaurantId) {
        return {
          restaurantId,
          items: [
            {
              menuItemId: item.id,
              name: item.name,
              price: item.price,
              quantity: 1,
              isVeg: item.isVeg,
            },
          ],
        };
      }

      const existingIndex = prev.items.findIndex((i) => i.menuItemId === item.id);
      if (existingIndex >= 0) {
        const updated = [...prev.items];
        updated[existingIndex].quantity += 1;
        return { restaurantId, items: updated };
      } else {
        return {
          restaurantId,
          items: [
            ...prev.items,
            {
              menuItemId: item.id,
              name: item.name,
              price: item.price,
              quantity: 1,
              isVeg: item.isVeg,
            },
          ],
        };
      }
    });
  };

  const removeFromCart = (menuItemId: string) => {
    setCart((prev) => {
      const items = prev.items.filter((i) => i.menuItemId !== menuItemId);
      return {
        restaurantId: items.length === 0 ? null : prev.restaurantId,
        items,
      };
    });
  };

  const updateCartQuantity = (menuItemId: string, delta: number) => {
    setCart((prev) => {
      const items = prev.items
        .map((i) => {
          if (i.menuItemId === menuItemId) {
            const newQty = i.quantity + delta;
            return newQty > 0 ? { ...i, quantity: newQty } : null;
          }
          return i;
        })
        .filter(Boolean) as OrderItem[];

      return {
        restaurantId: items.length === 0 ? null : prev.restaurantId,
        items,
      };
    });
  };

  const clearCart = () => {
    setCart({ restaurantId: null, items: [] });
  };

  const placeOrder = (details: {
    deliveryType: DeliveryType;
    serviceType?: BusServiceType;
    routeId?: string;
    stopId?: string;
    deliveryLocationNote: string;
    lunchBreakTarget?: string;
  }): Order | null => {
    if (!currentCustomer || cart.items.length === 0 || !cart.restaurantId) {
      return null;
    }

    const restaurant = restaurants.find((r) => r.id === cart.restaurantId);
    const company = companies.find((c) => c.id === currentCustomer.companyId);
    const route = details.routeId ? routes.find((r) => r.id === details.routeId) : undefined;
    const stop = route && details.stopId ? route.stops.find((s) => s.id === details.stopId) : undefined;

    const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const serviceType = details.serviceType || (route ? getRouteService(route) : details.deliveryType === 'COMPANY_DELIVERY' ? 'COMPANY' : 'LOCAL');
    const deliveryFee = details.deliveryType === 'COMPANY_DELIVERY' && !details.serviceType ? 10 : getServiceFee(serviceType);
    const totalAmount = subtotal + deliveryFee;

    const randomCode = Math.floor(10 + Math.random() * 90);
    const orderId = `QB-${Math.floor(1000 + Math.random() * 9000)}`;

    const now = new Date();
    const timeString = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const dateString = `${now.toISOString().split('T')[0]} ${timeString}`;

    const newOrder: Order = {
      id: orderId,
      customerId: currentCustomer.id,
      customerEmpId: currentCustomer.id,
      customerName: currentCustomer.name,
      customerPhone: currentCustomer.phone,
      companyId: currentCustomer.companyId,
      companyName: company?.name || 'Assigned Company',
      companyAddress: company?.address,
      restaurantId: cart.restaurantId,
      restaurantName: restaurant?.name || 'Quick Bite Partner',
      restaurantPhone: restaurant?.phone,
      restaurantTagline: restaurant?.tagline,
      deliveryType: details.deliveryType,
      serviceType,
      isDemo: true,
      routeId: details.routeId,
      busNumber: route?.busNumber,
      routeNumber: route?.routeNumber,
      routeName: route ? `${route.routeNumber}: ${route.name}` : undefined,
      departurePoint: route?.departurePoint,
      departureTime: route?.departureTime,
      stopId: details.stopId,
      stopOrder: stop?.stopOrder,
      stopName: stop?.name,
      stopLandmark: stop?.landmark,
      estimatedMinutes: stop?.estimatedMinutesFromDeparture,
      lunchBreakTarget: details.lunchBreakTarget,
      deliveryLocationNote: details.deliveryLocationNote,
      items: [...cart.items],
      subtotal,
      deliveryFee,
      totalAmount,
      status: 'placed',
      handoverCode: `QB-${randomCode}`,
      createdAt: dateString,
      // Browser-only demo checkout: no payment or external notification is created.
      paymentMethod: 'Demo checkout — no charge',
      paymentStatus: 'PENDING',
      statusTimestamps: {
        placed: timeString,
      },
    };

    setOrders((prev) => [newOrder, ...prev]);
    clearCart();
    setCustomerActiveTab('orders');
    return newOrder;
  };

  // --- Restaurant operations ---
  const updateOrderStatus = (
    orderId: string,
    newStatus: OrderStatus,
    actor?: { id: string; name: string },
    remark?: string
  ) => {
    const now = new Date();
    const timeString = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    if (newStatus === 'confirmed') {
      stopRepeatingAlert();
    }

    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          let estimatedDeliveryTime = order.estimatedDeliveryTime;
          // When restaurant accepts the order (status becomes confirmed), generate official estimated arrival time
          if (newStatus === 'confirmed' && !estimatedDeliveryTime) {
            if (order.deliveryType === 'BUS_DELIVERY') {
              const stopMins = order.estimatedMinutes || 12;
              const futureDate = new Date(now.getTime() + (stopMins + 15) * 60000);
              const hrs = futureDate.getHours();
              const mins = String(futureDate.getMinutes()).padStart(2, '0');
              const ampm = hrs >= 12 ? 'PM' : 'AM';
              const formattedHrs = hrs % 12 || 12;
              estimatedDeliveryTime = `${formattedHrs}:${mins} ${ampm} (~${stopMins + 15} mins arrival)`;
            } else {
              estimatedDeliveryTime = order.lunchBreakTarget || '12:30 PM (Shift Lunch Delivery)';
            }
          }

          const auditEntry: OrderAuditEntry = {
            status: newStatus,
            timestamp: now.toISOString(),
            actorId: actor?.id || 'SYSTEM',
            actorName: actor?.name || 'System',
            ...(remark?.trim() ? { remark: remark.trim() } : {}),
          };

          return {
            ...order,
            status: newStatus,
            estimatedDeliveryTime: estimatedDeliveryTime || order.estimatedDeliveryTime,
            statusTimestamps: {
              ...order.statusTimestamps,
              [newStatus]: timeString,
            },
            auditTrail: [...(order.auditTrail || []), auditEntry],
          };
        }
        return order;
      })
    );
  };

  const toggleMenuItemAvailability = (restaurantId: string, menuItemId: string) => {
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id === restaurantId) {
          return {
            ...r,
            menu: r.menu.map((m) =>
              m.id === menuItemId ? { ...m, available: !m.available } : m
            ),
          };
        }
        return r;
      })
    );
  };

  const addMenuItem = (restaurantId: string, item: Omit<MenuItem, 'id'>): MenuItem => {
    const newItemId = `m-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newItem: MenuItem = {
      id: newItemId,
      ...item,
    };

    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id === restaurantId) {
          return {
            ...r,
            menu: [newItem, ...r.menu],
          };
        }
        return r;
      })
    );

    return newItem;
  };

  const updateMenuItem = (restaurantId: string, menuItemId: string, updates: Partial<MenuItem>) => {
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id === restaurantId) {
          return {
            ...r,
            menu: r.menu.map((m) =>
              m.id === menuItemId ? { ...m, ...updates } : m
            ),
          };
        }
        return r;
      })
    );
  };

  const deleteMenuItem = (restaurantId: string, menuItemId: string) => {
    setRestaurants((prev) =>
      prev.map((r) => {
        if (r.id === restaurantId) {
          return {
            ...r,
            menu: r.menu.filter((m) => m.id !== menuItemId),
          };
        }
        return r;
      })
    );
  };

  const createDemoOrderForRestaurant = (
    restaurantId: string,
    deliveryType: DeliveryType = 'BUS_DELIVERY'
  ): Order => {
    const restaurant =
      restaurants.find((r) => r.id === restaurantId) ||
      (restaurants.length > 0 ? restaurants[0] : null);
    const company = companies.find((c) => c.id === restaurant?.companyId) || companies[0];
    const route =
      routes.find((r) => r.id === restaurant?.routeId) ||
      routes.find((r) => r.companyId === company?.id) ||
      routes[0];
    const stop = route?.stops.find((s) => s.id === restaurant?.stopId) || route?.stops?.[0];
    const customer =
      customers.find((c) => c.companyId === company?.id) ||
      customers[0] || {
        id: 'EMP-9021',
        name: 'Vikram Sethi',
        phone: '+91 98711 55667',
        companyId: company?.id || 'comp-channelplay',
        department: 'Operations',
        preferredDeliveryType: deliveryType,
      };

    const firstItem = restaurant?.menu?.[0] || {
      id: 'm-demo-1',
      name: 'Executive Meal Combo',
      price: 120,
      isVeg: true,
    };

    const randomCode = Math.floor(10 + Math.random() * 90);
    const orderId = `QB-${Math.floor(1000 + Math.random() * 9000)}`;
    const serviceType = route
      ? getRouteService(route)
      : deliveryType === 'COMPANY_DELIVERY' ? 'COMPANY' : 'LOCAL';
    const deliveryFee = getServiceFee(serviceType);

    const now = new Date();
    const timeString = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const dateString = `${now.toISOString().split('T')[0]} ${timeString}`;

    const newOrder: Order = {
      id: orderId,
      customerId: customer.id,
      customerEmpId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      companyId: company?.id || 'comp-channelplay',
      companyName: company?.name || 'Partner Company',
      restaurantId: restaurant?.id || restaurantId,
      restaurantName: restaurant?.name || 'Kitchen Partner',
      restaurantPhone: restaurant?.phone || '+91 98400 11223',
      restaurantTagline: restaurant?.tagline || 'Fresh workplace meals',
      deliveryType,
      serviceType,
      isDemo: true,
      routeId: route?.id,
      busNumber: route?.busNumber,
      routeNumber: route?.routeNumber,
      routeName: route ? `${route.routeNumber}: ${route.name}` : undefined,
      departurePoint: route?.departurePoint || 'Company Transport Bay',
      departureTime: route?.departureTime || '05:30 PM',
      stopId: stop?.id,
      stopOrder: stop?.stopOrder || 1,
      stopName: stop?.name || 'Stop 1: Primary Handover Point',
      stopLandmark: stop?.landmark || 'Designated Handover Kiosk',
      estimatedMinutes: stop?.estimatedMinutesFromDeparture || 10,
      lunchBreakTarget:
        deliveryType === 'COMPANY_DELIVERY'
          ? `Before ${company?.lunchBreakStart || '12:30 PM'} Lunch Break`
          : undefined,
      deliveryLocationNote:
        deliveryType === 'BUS_DELIVERY'
          ? `Handover at Stop 1 (${stop?.name || 'First Stop'}) on bus arrival`
          : `Deliver inside ${company?.name || 'office'} before lunch`,
      items: [
        {
          menuItemId: firstItem.id,
          name: firstItem.name,
          price: firstItem.price,
          quantity: 1,
          isVeg: firstItem.isVeg,
        },
      ],
      subtotal: firstItem.price,
      deliveryFee,
      totalAmount: firstItem.price + deliveryFee,
      status: 'placed',
      handoverCode: `QB-${randomCode}`,
      createdAt: dateString,
      // This helper also creates a browser-only demo, never a paid/external order.
      paymentMethod: 'Demo checkout — no charge',
      paymentStatus: 'PENDING',
      statusTimestamps: {
        placed: timeString,
      },
    };

    setOrders((prev) => [newOrder, ...prev]);
    return newOrder;
  };

  return (
    <AppContext.Provider
      value={{
        currentUserRole,
        currentCustomer,
        currentRestaurant,
        currentStaff,
        isAdmin,
        isOps,
        firebaseUser,
        firebaseUid: firebaseUser?.uid || null,
        companies,
        routes,
        restaurants,
        customers,
        orders,
        cart,
        selectedDeliveryType,
        setSelectedDeliveryType,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        placeOrder,
        loginCustomer,
        loginCustomerWithFirebasePhone,
        connectFirebaseUidToCustomer,
        signupCustomer,
        loginRestaurant,
        switchRestaurant,
        createDemoOrderForRestaurant,
        loginStaff,
        logout,
        addCompany,
        updateCompany,
        deleteCompany,
        addRoute,
        addBusWithRouteAndStops,
        updateRoute,
        deleteRoute,
        addStop,
        updateStop,
        deleteStop,
        assignStaffToRoute,
        onboardRestaurant,
        updateRestaurantCredentials,
        deleteRestaurant,
        deleteOrder,
        deleteCustomer,
        addCustomerAdmin,
        updateCustomer,
        bulkAddCustomers,
        updateRestaurant,
        bulkAddRestaurants,
        updateOrderStatus,
        toggleMenuItemAvailability,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        customerActiveTab,
        setCustomerActiveTab,
        inspectedRouteId,
        setInspectedRouteId,
        switchCustomerCompany,
        isPhoneFramePreview,
        setIsPhoneFramePreview,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
