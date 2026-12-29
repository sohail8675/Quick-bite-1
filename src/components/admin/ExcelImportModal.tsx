import React, { useState, useRef } from 'react';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Check,
  RefreshCw,
  Users,
  Store,
  HelpCircle,
  FileText,
  Filter,
} from 'lucide-react';
import { Company, BusRoute, EmployeeCustomer, Restaurant } from '../../types';
import {
  CustomerImportRow,
  RestaurantImportRow,
  parseCustomerExcelFile,
  parseRestaurantExcelFile,
  downloadCustomerExcelTemplate,
  downloadRestaurantExcelTemplate,
} from '../../utils/excelUtils';

interface ExcelImportModalProps {
  type: 'customer' | 'restaurant';
  companies: Company[];
  routes: BusRoute[];
  existingCustomers: EmployeeCustomer[];
  existingRestaurants: Restaurant[];
  onClose: () => void;
  onImportCustomers: (customers: EmployeeCustomer[]) => { addedCount: number; duplicateCount: number; skippedIds: string[] };
  onImportRestaurants: (restaurants: Restaurant[]) => { addedCount: number; duplicateCount: number; skippedIds: string[] };
}

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({
  type,
  companies,
  routes,
  existingCustomers,
  existingRestaurants,
  onClose,
  onImportCustomers,
  onImportRestaurants,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [customerRows, setCustomerRows] = useState<CustomerImportRow[]>([]);
  const [restaurantRows, setRestaurantRows] = useState<RestaurantImportRow[]>([]);
  const [filterView, setFilterView] = useState<'all' | 'valid' | 'errors'>('all');
  const [importResult, setImportResult] = useState<{
    added: number;
    duplicates: number;
    skipped: string[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isCustomer = type === 'customer';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    processFile(selectedFile);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files?.[0];
    if (!droppedFile) return;
    processFile(droppedFile);
  };

  const processFile = async (uploadedFile: File) => {
    setFile(uploadedFile);
    setIsProcessing(true);
    setImportResult(null);

    try {
      if (isCustomer) {
        const rows = await parseCustomerExcelFile(
          uploadedFile,
          existingCustomers,
          companies,
          routes
        );
        setCustomerRows(rows);
      } else {
        const rows = await parseRestaurantExcelFile(
          uploadedFile,
          existingRestaurants,
          companies,
          routes
        );
        setRestaurantRows(rows);
      }
    } catch (err) {
      console.error('Failed to parse spreadsheet:', err);
      alert('Could not parse Excel file. Please ensure it is a valid .xlsx, .xls, or .csv document.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadTemplate = () => {
    if (isCustomer) {
      downloadCustomerExcelTemplate(companies, routes);
    } else {
      downloadRestaurantExcelTemplate(companies, routes);
    }
  };

  const handleConfirmImport = () => {
    if (isCustomer) {
      const validToImport: EmployeeCustomer[] = customerRows
        .filter((r) => r.isValid && !r.isDuplicate)
        .map((r) => ({
          id: r.id,
          name: r.name,
          phone: r.phone,
          companyId: r.companyId,
          department: r.department,
          preferredDeliveryType: r.preferredDeliveryType,
          assignedRouteId: r.assignedRouteId,
          email: r.email,
          status: 'ACTIVE',
          registeredDate: new Date().toISOString().split('T')[0],
        }));

      const res = onImportCustomers(validToImport);
      setImportResult({
        added: res.addedCount,
        duplicates: res.duplicateCount,
        skipped: res.skippedIds,
      });
    } else {
      const validToImport: Restaurant[] = restaurantRows
        .filter((r) => r.isValid && !r.isDuplicate)
        .map((r) => ({
          id: r.id,
          name: r.name,
          tagline: r.tagline,
          cuisine: r.cuisine,
          phone: r.phone,
          companyId: r.companyId,
          routeId: r.routeId,
          stopId: r.stopId,
          operatingHours: r.operatingHours,
          password: r.password || 'Chef@QB2026',
          rating: 4.8,
          image: '/src/assets/images/quickbite_hero_snack_1790144235102.jpg',
          createdAt: new Date().toISOString().split('T')[0],
          status: 'ACTIVE',
          menu: [
            {
              id: `m-${Date.now()}-${Math.floor(Math.random() * 1000)}-1`,
              name: `${r.name} Express Meal Bowl`,
              description: 'Freshly prepared meal bowl with hot flatbreads, curry, rice, and fresh salad.',
              price: 130,
              category: 'Lunch Meals',
              isVeg: true,
              available: true,
              image: '/src/assets/images/quickbite_hero_snack_1790144235102.jpg',
              prepTimeMinutes: 10,
            },
            {
              id: `m-${Date.now()}-${Math.floor(Math.random() * 1000)}-2`,
              name: 'Commuter Evening Chai & Snack',
              description: 'Fresh samosas with mint dip and hot ginger tea.',
              price: 60,
              category: 'Quick Snacks',
              isVeg: true,
              available: true,
              image: '/src/assets/images/quickbite_snacks_tea_1790144269844.jpg',
              prepTimeMinutes: 7,
            },
          ],
        }));

      const res = onImportRestaurants(validToImport);
      setImportResult({
        added: res.addedCount,
        duplicates: res.duplicateCount,
        skipped: res.skippedIds,
      });
    }
  };

  // Stats
  const rows = isCustomer ? customerRows : restaurantRows;
  const validRows = rows.filter((r) => r.isValid && !r.isDuplicate);
  const duplicateRows = rows.filter((r) => r.isDuplicate);
  const errorRows = rows.filter((r) => !r.isValid && !r.isDuplicate);

  const displayedRows = rows.filter((r) => {
    if (filterView === 'valid') return r.isValid && !r.isDuplicate;
    if (filterView === 'errors') return !r.isValid || r.isDuplicate;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-stone-50 w-full max-w-2xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh] my-auto">
        {/* Header */}
        <div className="bg-stone-900 text-white p-4.5 sm:p-5 flex items-start justify-between relative">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold shrink-0 ${
              isCustomer ? 'bg-amber-500 text-stone-950' : 'bg-orange-500 text-white'
            }`}>
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Excel / CSV Import: {isCustomer ? 'Customers' : 'Restaurants'}
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                Bulk upload, validate records, and prevent duplicate entries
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

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          {/* Template Download Card */}
          <div className="bg-amber-500/10 border border-amber-500/30 p-3.5 rounded-2xl flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5 min-w-0">
              <Download className="w-5 h-5 text-amber-700 shrink-0" />
              <div>
                <span className="font-bold text-stone-900 text-xs block">
                  Need the standard Excel template format?
                </span>
                <span className="text-[11px] text-stone-600">
                  Pre-configured columns with sample workplace codes &amp; bus routes.
                </span>
              </div>
            </div>

            <button
              onClick={handleDownloadTemplate}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs shrink-0 active:scale-95"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Template (.xlsx)</span>
            </button>
          </div>

          {/* Upload Area */}
          {!importResult && (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-stone-300 hover:border-amber-500 bg-white hover:bg-amber-50/20 p-6 rounded-2xl text-center cursor-pointer transition-all space-y-2 group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-2xl bg-stone-100 group-hover:bg-amber-100 text-stone-500 group-hover:text-amber-700 mx-auto flex items-center justify-center transition-colors">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div className="font-bold text-stone-800 text-xs">
                {file ? file.name : 'Click to browse or drag & drop spreadsheet file'}
              </div>
              <p className="text-[11px] text-stone-400">
                Supports Microsoft Excel (.xlsx, .xls) and CSV (.csv) spreadsheets
              </p>
            </div>
          )}

          {/* Import Success Banner */}
          {importResult && (
            <div className="bg-emerald-50 border border-emerald-300 p-4 rounded-2xl space-y-2 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 text-emerald-950 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Import Completed Successfully!</span>
              </div>
              <p className="text-xs text-emerald-900 leading-relaxed">
                <strong>{importResult.added}</strong> new {isCustomer ? 'customer(s)' : 'kitchen(s)'} added to the system.{' '}
                {importResult.duplicates > 0 && (
                  <span>
                    <strong>{importResult.duplicates}</strong> duplicate records were safely skipped to prevent overwriting existing data.
                  </span>
                )}
              </p>
              <div className="pt-2 flex gap-2">
                <button
                  onClick={onClose}
                  className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs"
                >
                  Done &amp; View Directory
                </button>
                <button
                  onClick={() => {
                    setFile(null);
                    setCustomerRows([]);
                    setRestaurantRows([]);
                    setImportResult(null);
                  }}
                  className="px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 font-semibold rounded-xl text-xs"
                >
                  Upload Another File
                </button>
              </div>
            </div>
          )}

          {/* Parsed Summary & Preview */}
          {rows.length > 0 && !importResult && (
            <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs space-y-3">
              {/* Validation Counts Pill Bar */}
              <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-stone-100">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    onClick={() => setFilterView('all')}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors ${
                      filterView === 'all'
                        ? 'bg-stone-900 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    Total Rows ({rows.length})
                  </button>
                  <button
                    onClick={() => setFilterView('valid')}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors flex items-center gap-1 ${
                      filterView === 'valid'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Valid Ready ({validRows.length})</span>
                  </button>
                  {(duplicateRows.length > 0 || errorRows.length > 0) && (
                    <button
                      onClick={() => setFilterView('errors')}
                      className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors flex items-center gap-1 ${
                        filterView === 'errors'
                          ? 'bg-rose-600 text-white'
                          : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                      }`}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      <span>Duplicates / Issues ({duplicateRows.length + errorRows.length})</span>
                    </button>
                  )}
                </div>

                <span className="text-[11px] text-stone-400 font-medium">
                  Showing {displayedRows.length} of {rows.length} rows
                </span>
              </div>

              {/* Rows List */}
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {displayedRows.map((row) => {
                  const isDup = row.isDuplicate;
                  const isVal = row.isValid && !isDup;

                  return (
                    <div
                      key={row.rowNumber}
                      className={`p-2.5 rounded-xl border text-xs transition-colors ${
                        isVal
                          ? 'bg-emerald-50/40 border-emerald-200'
                          : isDup
                          ? 'bg-amber-50/50 border-amber-300'
                          : 'bg-rose-50/50 border-rose-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-stone-900">{row.name || 'Unnamed'}</span>
                            <span className="font-mono text-[10px] font-bold bg-white px-1.5 py-0.2 rounded border border-stone-200">
                              {row.id}
                            </span>
                            <span className="text-stone-400">·</span>
                            <span className="text-stone-600 text-[11px]">{row.companyName}</span>
                          </div>
                          <p className="text-[11px] text-stone-500 mt-0.5">
                            📞 {row.phone} · {isCustomer ? (row as CustomerImportRow).department : (row as RestaurantImportRow).cuisine}
                          </p>
                        </div>

                        <div className="shrink-0">
                          {isVal ? (
                            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-md flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              <span>Valid</span>
                            </span>
                          ) : isDup ? (
                            <span className="text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-md flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              <span>Duplicate Skipped</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 px-2 py-0.5 rounded-md flex items-center gap-1">
                              <AlertCircle className="w-3 h-3" />
                              <span>Error</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Error Messages list */}
                      {row.errors.length > 0 && (
                        <div className="mt-1.5 pt-1.5 border-t border-stone-200/60 text-[10px] text-rose-700 space-y-0.5">
                          {row.errors.map((err, i) => (
                            <p key={i}>⚠️ {err}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="bg-white p-3.5 sm:p-4 border-t border-stone-200 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs rounded-xl transition-colors"
          >
            Cancel
          </button>

          {rows.length > 0 && !importResult && (
            <button
              type="button"
              disabled={validRows.length === 0}
              onClick={handleConfirmImport}
              className={`px-5 py-2 font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 ${
                validRows.length > 0
                  ? isCustomer
                    ? 'bg-amber-500 hover:bg-amber-600 text-stone-950'
                    : 'bg-orange-500 hover:bg-orange-600 text-white'
                  : 'bg-stone-200 text-stone-400 cursor-not-allowed'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>Import {validRows.length} Valid Records</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
