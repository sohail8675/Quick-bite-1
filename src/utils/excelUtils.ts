import * as XLSX from 'xlsx';
import { Company, EmployeeCustomer, Restaurant, BusRoute } from '../types';

export interface CustomerImportRow {
  rowNumber: number;
  raw: Record<string, any>;
  id: string;
  name: string;
  phone: string;
  companyId: string;
  companyName: string;
  department: string;
  preferredDeliveryType: 'BUS_DELIVERY' | 'COMPANY_DELIVERY';
  assignedRouteId?: string;
  routeName?: string;
  email?: string;
  status: 'ACTIVE' | 'INACTIVE';
  isValid: boolean;
  errors: string[];
  isDuplicate: boolean;
}

export interface RestaurantImportRow {
  rowNumber: number;
  raw: Record<string, any>;
  id: string;
  name: string;
  tagline: string;
  cuisine: string;
  phone: string;
  companyId: string;
  companyName: string;
  routeId: string;
  routeName?: string;
  stopId: string;
  stopName?: string;
  operatingHours: string;
  password?: string;
  isValid: boolean;
  errors: string[];
  isDuplicate: boolean;
}

// Download Customer Excel Template
export const downloadCustomerExcelTemplate = (companies: Company[], routes: BusRoute[]) => {
  const sampleCompany = companies[0]?.code || 'CP-01';
  const sampleCompName = companies[0]?.name || 'Channel Play Company';
  const sampleRoute = routes.find((r) => r.companyId === companies[0]?.id);

  const sampleData = [
    {
      'Employee ID *': 'EMP-7701',
      'Full Name *': 'Aarav Sharma',
      'Phone Number *': '9876543210',
      'Company Name / Code *': sampleCompany,
      'Department': 'Assembly Unit A',
      'Preferred Delivery (BUS / COMPANY)': 'BUS_DELIVERY',
      'Assigned Bus Route Number': sampleRoute?.routeNumber || 'Route 1',
      'Email Address': 'aarav.sharma@example.com',
    },
    {
      'Employee ID *': 'EMP-7702',
      'Full Name *': 'Pooja Verma',
      'Phone Number *': '9812345678',
      'Company Name / Code *': sampleCompName,
      'Department': 'Quality Control',
      'Preferred Delivery (BUS / COMPANY)': 'COMPANY_DELIVERY',
      'Assigned Bus Route Number': '',
      'Email Address': 'pooja.verma@example.com',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  worksheet['!cols'] = [
    { wch: 16 }, // Employee ID
    { wch: 22 }, // Full Name
    { wch: 16 }, // Phone
    { wch: 28 }, // Company
    { wch: 20 }, // Department
    { wch: 32 }, // Preferred Delivery
    { wch: 24 }, // Route
    { wch: 26 }, // Email
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Customers_Template');
  XLSX.writeFile(workbook, 'QuickBite_Customers_Import_Template.xlsx');
};

// Download Restaurant Excel Template
export const downloadRestaurantExcelTemplate = (companies: Company[], routes: BusRoute[]) => {
  const sampleCompany = companies[0]?.code || 'CP-01';
  const sampleCompRoutes = routes.filter((r) => r.companyId === companies[0]?.id);
  const sampleRoute = sampleCompRoutes[0] || routes[0];
  const sampleStop = sampleRoute?.stops[0];

  const sampleData = [
    {
      'Restaurant ID (Optional)': 'REST-SAMPLE-01',
      'Kitchen Name *': 'Spice Garden Express',
      'Tagline': 'Authentic North Indian Meals & Parathas',
      'Cuisine *': 'North Indian & Thali',
      'Phone Number *': '9876500112',
      'Company Name / Code *': sampleCompany,
      'Assigned Route Number *': sampleRoute?.routeNumber || 'Route 1',
      'Assigned Stop Name / Order': sampleStop?.name || 'Stop 1: Primary Handover Point',
      'Operating Hours': '08:00 AM - 08:30 PM',
      'Login Password': 'Chef@Spice99',
    },
    {
      'Restaurant ID (Optional)': 'REST-SAMPLE-02',
      'Kitchen Name *': 'Chai Point & Snack Corner',
      'Tagline': 'Hot Samosas, Vada Pav & Fresh Chai',
      'Cuisine *': 'Quick Snacks & Beverages',
      'Phone Number *': '9876500223',
      'Company Name / Code *': sampleCompany,
      'Assigned Route Number *': sampleRoute?.routeNumber || 'Route 1',
      'Assigned Stop Name / Order': '1',
      'Operating Hours': '07:30 AM - 07:00 PM',
      'Login Password': 'Chef@Chai88',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  worksheet['!cols'] = [
    { wch: 22 }, // Restaurant ID
    { wch: 26 }, // Kitchen Name
    { wch: 34 }, // Tagline
    { wch: 22 }, // Cuisine
    { wch: 16 }, // Phone
    { wch: 24 }, // Company
    { wch: 24 }, // Route Number
    { wch: 30 }, // Stop Name
    { wch: 22 }, // Operating Hours
    { wch: 18 }, // Password
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Restaurants_Template');
  XLSX.writeFile(workbook, 'QuickBite_Restaurants_Import_Template.xlsx');
};

// Export active customers to Excel
export const exportCustomersToExcel = (
  customers: EmployeeCustomer[],
  companies: Company[],
  routes: BusRoute[]
) => {
  const data = customers.map((c) => {
    const comp = companies.find((co) => co.id === c.companyId);
    const rt = routes.find((r) => r.id === c.assignedRouteId);
    return {
      'Employee ID': c.id,
      'Full Name': c.name,
      'Phone': c.phone,
      'Company Name': comp?.name || 'N/A',
      'Company Code': comp?.code || 'N/A',
      'Department': c.department,
      'Delivery Preference': c.preferredDeliveryType === 'BUS_DELIVERY' ? 'Bus Delivery' : 'Company Lunch',
      'Assigned Route': rt ? `${rt.busNumber ? rt.busNumber + ' · ' : ''}${rt.routeNumber} (${rt.name})` : 'Unassigned',
      'Email': c.email || '',
      'Status': c.status || 'ACTIVE',
      'Registered Date': c.registeredDate || '2026-03-01',
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Customers_List');
  XLSX.writeFile(workbook, `QuickBite_Customers_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
};

// Export active restaurants to Excel
export const exportRestaurantsToExcel = (
  restaurants: Restaurant[],
  companies: Company[],
  routes: BusRoute[]
) => {
  const data = restaurants.map((r) => {
    const comp = companies.find((co) => co.id === r.companyId);
    const rt = routes.find((ro) => ro.id === r.routeId);
    const st = rt?.stops.find((s) => s.id === r.stopId);
    return {
      'Restaurant ID': r.id,
      'Kitchen Name': r.name,
      'Tagline': r.tagline,
      'Cuisine Style': r.cuisine,
      'Contact Phone': r.phone,
      'Operating Hours': r.operatingHours,
      'Company': comp?.name || 'N/A',
      'Company Code': comp?.code || 'N/A',
      'Bus Route': rt ? `${rt.routeNumber}: ${rt.name}` : 'N/A',
      'Handover Stop': st ? `Stop ${st.stopOrder}: ${st.name}` : 'Stop 1 Handover',
      'Login Password': r.password,
      'Menu Items Count': r.menu.length,
      'Rating': r.rating,
      'Status': r.status || 'ACTIVE',
      'Created Date': r.createdAt,
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Restaurants_List');
  XLSX.writeFile(workbook, `QuickBite_Restaurants_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
};

// Normalize Key for flexible header mapping
const normalizeKey = (key: string): string => {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
};

// Parse Customer Excel File
export const parseCustomerExcelFile = async (
  file: File,
  existingCustomers: EmployeeCustomer[],
  companies: Company[],
  routes: BusRoute[]
): Promise<CustomerImportRow[]> => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];

  const rawRows: Record<string, any>[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });

  const existingIds = new Set(existingCustomers.map((c) => c.id.trim().toUpperCase()));
  const existingPhones = new Set(existingCustomers.map((c) => c.phone.trim()));
  const inBatchIds = new Set<string>();

  return rawRows.map((raw, index) => {
    const rowNumber = index + 2; // header is row 1
    const errors: string[] = [];

    // Map fields flexibly
    let id = '';
    let name = '';
    let phone = '';
    let companyRef = '';
    let department = 'General Operations';
    let deliveryPref = 'BUS_DELIVERY';
    let routeRef = '';
    let email = '';

    Object.entries(raw).forEach(([k, v]) => {
      const norm = normalizeKey(k);
      const strVal = String(v).trim();
      if (!strVal) return;

      if (norm.includes('empid') || norm.includes('employeeid') || norm === 'id') {
        id = strVal.toUpperCase();
      } else if (norm.includes('fullname') || norm === 'name' || norm.includes('employeename') || norm.includes('customername')) {
        name = strVal;
      } else if (norm.includes('phone') || norm.includes('mobile') || norm.includes('contact')) {
        phone = strVal.replace(/\D/g, ''); // strip non-numeric
      } else if (norm.includes('company') || norm.includes('workplace') || norm.includes('facility') || norm.includes('plant')) {
        companyRef = strVal;
      } else if (norm.includes('dept') || norm.includes('department') || norm.includes('unit') || norm.includes('designation')) {
        department = strVal;
      } else if (norm.includes('delivery') || norm.includes('pref')) {
        deliveryPref = strVal.toUpperCase().includes('COMP') ? 'COMPANY_DELIVERY' : 'BUS_DELIVERY';
      } else if (norm.includes('route') || norm.includes('bus')) {
        routeRef = strVal;
      } else if (norm.includes('email') || norm.includes('mail')) {
        email = strVal;
      }
    });

    // Auto-generate ID if missing
    if (!id) {
      id = `EMP-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    // Name validation
    if (!name) {
      errors.push('Customer / Employee Name is required');
    }

    // Phone validation
    if (!phone || phone.length < 7) {
      errors.push('A valid contact phone number is required');
    }

    // Match Company
    let matchedCompany = companies.find(
      (c) =>
        c.id.toLowerCase() === companyRef.toLowerCase() ||
        c.code.toLowerCase() === companyRef.toLowerCase() ||
        c.name.toLowerCase().includes(companyRef.toLowerCase())
    );

    if (!matchedCompany && companies.length > 0) {
      // Fallback to first company if not matched
      matchedCompany = companies[0];
    }

    const companyId = matchedCompany?.id || 'comp-channelplay';
    const companyName = matchedCompany?.name || 'Company';

    // Match Route (optional)
    let assignedRouteId: string | undefined = undefined;
    let routeName: string | undefined = undefined;

    if (routeRef) {
      const matchedRoute = routes.find(
        (r) =>
          r.companyId === companyId &&
          (r.id.toLowerCase() === routeRef.toLowerCase() ||
            r.routeNumber.toLowerCase().includes(routeRef.toLowerCase()) ||
            r.name.toLowerCase().includes(routeRef.toLowerCase()) ||
            r.busNumber?.toLowerCase().includes(routeRef.toLowerCase()))
      );
      if (matchedRoute) {
        assignedRouteId = matchedRoute.id;
        routeName = `${matchedRoute.busNumber || matchedRoute.routeNumber}: ${matchedRoute.name}`;
      }
    }

    // Check Duplicates
    let isDuplicate = false;
    if (existingIds.has(id.toUpperCase())) {
      isDuplicate = true;
      errors.push(`Duplicate: Employee ID (${id}) already exists in system`);
    } else if (existingPhones.has(phone)) {
      isDuplicate = true;
      errors.push(`Duplicate: Phone number (${phone}) already registered`);
    } else if (inBatchIds.has(id.toUpperCase())) {
      isDuplicate = true;
      errors.push(`Duplicate: Employee ID (${id}) appears multiple times in uploaded file`);
    }

    inBatchIds.add(id.toUpperCase());

    return {
      rowNumber,
      raw,
      id,
      name,
      phone,
      companyId,
      companyName,
      department,
      preferredDeliveryType: deliveryPref as 'BUS_DELIVERY' | 'COMPANY_DELIVERY',
      assignedRouteId,
      routeName,
      email,
      status: 'ACTIVE',
      isValid: errors.length === 0,
      errors,
      isDuplicate,
    };
  });
};

// Parse Restaurant Excel File
export const parseRestaurantExcelFile = async (
  file: File,
  existingRestaurants: Restaurant[],
  companies: Company[],
  routes: BusRoute[]
): Promise<RestaurantImportRow[]> => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];

  const rawRows: Record<string, any>[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });

  const existingIds = new Set(existingRestaurants.map((r) => r.id.trim().toUpperCase()));
  const existingNames = new Set(existingRestaurants.map((r) => r.name.trim().toLowerCase()));
  const inBatchIds = new Set<string>();

  return rawRows.map((raw, index) => {
    const rowNumber = index + 2;
    const errors: string[] = [];

    let id = '';
    let name = '';
    let tagline = '';
    let cuisine = 'North Indian & Thali';
    let phone = '';
    let companyRef = '';
    let routeRef = '';
    let stopRef = '';
    let operatingHours = '08:00 AM - 08:00 PM';
    let password = '';

    Object.entries(raw).forEach(([k, v]) => {
      const norm = normalizeKey(k);
      const strVal = String(v).trim();
      if (!strVal) return;

      if (norm.includes('restaurantid') || norm.includes('kitchenid') || norm === 'id') {
        id = strVal.toUpperCase();
      } else if (norm.includes('kitchenname') || norm.includes('restaurantname') || norm === 'name') {
        name = strVal;
      } else if (norm.includes('tagline') || norm.includes('desc')) {
        tagline = strVal;
      } else if (norm.includes('cuisine') || norm.includes('specialty')) {
        cuisine = strVal;
      } else if (norm.includes('phone') || norm.includes('mobile') || norm.includes('contact')) {
        phone = strVal.replace(/\D/g, '');
      } else if (norm.includes('company') || norm.includes('facility') || norm.includes('plant')) {
        companyRef = strVal;
      } else if (norm.includes('route') || norm.includes('bus')) {
        routeRef = strVal;
      } else if (norm.includes('stop') || norm.includes('handover')) {
        stopRef = strVal;
      } else if (norm.includes('hours') || norm.includes('time')) {
        operatingHours = strVal;
      } else if (norm.includes('password') || norm.includes('pass') || norm.includes('pin')) {
        password = strVal;
      }
    });

    if (!name) {
      errors.push('Kitchen / Restaurant Name is required');
    }

    if (!phone || phone.length < 7) {
      phone = '98' + Math.floor(10000000 + Math.random() * 90000000);
    }

    // Match Company
    let matchedCompany = companies.find(
      (c) =>
        c.id.toLowerCase() === companyRef.toLowerCase() ||
        c.code.toLowerCase() === companyRef.toLowerCase() ||
        c.name.toLowerCase().includes(companyRef.toLowerCase())
    );

    if (!matchedCompany && companies.length > 0) {
      matchedCompany = companies[0];
    }

    const companyId = matchedCompany?.id || 'comp-channelplay';
    const companyName = matchedCompany?.name || 'Company';

    // Match Route under that company
    const companyRoutes = routes.filter((r) => r.companyId === companyId);
    let matchedRoute = companyRoutes.find(
      (r) =>
        r.id.toLowerCase() === routeRef.toLowerCase() ||
        r.routeNumber.toLowerCase().includes(routeRef.toLowerCase()) ||
        r.name.toLowerCase().includes(routeRef.toLowerCase()) ||
        r.busNumber?.toLowerCase().includes(routeRef.toLowerCase())
    );

    if (!matchedRoute && companyRoutes.length > 0) {
      matchedRoute = companyRoutes[0];
    }

    const routeId = matchedRoute?.id || (routes[0]?.id || 'route-default');
    const routeName = matchedRoute ? `${matchedRoute.routeNumber}: ${matchedRoute.name}` : 'Route 1';

    // Match Stop
    let matchedStop = matchedRoute?.stops.find(
      (s) =>
        s.id === stopRef ||
        s.name.toLowerCase().includes(stopRef.toLowerCase()) ||
        String(s.stopOrder) === stopRef
    );

    if (!matchedStop && matchedRoute?.stops && matchedRoute.stops.length > 0) {
      matchedStop = matchedRoute.stops[0]; // Stop 1 Primary Handover
    }

    const stopId = matchedStop?.id || `stop-${Date.now()}-1`;
    const stopName = matchedStop ? `Stop ${matchedStop.stopOrder}: ${matchedStop.name}` : 'Stop 1 Handover';

    // Auto-generate ID if missing
    if (!id) {
      const codePrefix = (matchedCompany?.code || 'QB').split('-')[0].toUpperCase();
      const count = existingRestaurants.filter((r) => r.companyId === companyId).length + index + 1;
      id = `REST-${codePrefix}-${String(count).padStart(2, '0')}`;
    }

    // Auto-generate Password if missing
    if (!password) {
      const codePrefix = (matchedCompany?.code || 'QB').split('-')[0].toUpperCase();
      password = `Chef@${codePrefix}${Math.floor(100 + Math.random() * 900)}`;
    }

    if (!tagline) {
      tagline = `Quality ${cuisine} meals freshly prepared for workplace commuters`;
    }

    // Duplicate Check
    let isDuplicate = false;
    if (existingIds.has(id.toUpperCase())) {
      isDuplicate = true;
      errors.push(`Duplicate: Restaurant ID (${id}) already exists`);
    } else if (existingNames.has(name.toLowerCase())) {
      isDuplicate = true;
      errors.push(`Duplicate: Kitchen name "${name}" is already registered`);
    } else if (inBatchIds.has(id.toUpperCase())) {
      isDuplicate = true;
      errors.push(`Duplicate: Restaurant ID (${id}) appears multiple times in uploaded file`);
    }

    inBatchIds.add(id.toUpperCase());

    return {
      rowNumber,
      raw,
      id,
      name,
      tagline,
      cuisine,
      phone,
      companyId,
      companyName,
      routeId,
      routeName,
      stopId,
      stopName,
      operatingHours,
      password,
      isValid: errors.length === 0,
      errors,
      isDuplicate,
    };
  });
};
