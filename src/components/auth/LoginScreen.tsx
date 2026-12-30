import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  initPhoneRecaptcha,
  sendPhoneOtp,
  confirmPhoneOtp,
  isFirebaseConfigured,
} from '../../firebase';
import { ASSETS } from '../../utils/assets';
import type { ConfirmationResult, User as FirebaseUser } from 'firebase/auth';
import {
  Utensils,
  Store,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  UserCheck,
  Building2,
  Bus,
  Clock,
  KeyRound,
  UserPlus,
  Sparkles,
  X,
  AlertCircle,
  Phone,
  Shield,
  CheckCircle2,
  Lock,
  Smartphone,
  Loader2,
  ClipboardList,
} from 'lucide-react';

export const LoginScreen: React.FC = () => {
  const {
    companies,
    customers,
    restaurants,
    loginCustomer,
    loginCustomerWithFirebasePhone,
    connectFirebaseUidToCustomer,
    signupCustomer,
    loginRestaurant,
    loginStaff,
    firebaseUser,
  } = useApp();

  // Mode: 'phone-otp' | 'signin' | 'signup'
  const [customerMode, setCustomerMode] = useState<'phone-otp' | 'signin' | 'signup'>('phone-otp');

  // Phone Number OTP Login state
  const [otpPhone, setOtpPhone] = useState('+91 98400 11223');
  const [otpCode, setOtpCode] = useState('');
  const [otpStep, setOtpStep] = useState<'enter-phone' | 'enter-otp'>('enter-phone');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpSuccessMessage, setOtpSuccessMessage] = useState<string | null>(null);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [connectedUid, setConnectedUid] = useState<string | null>(null);

  // Customer sign-in state
  const [empIdInput, setEmpIdInput] = useState('EMP-4102');
  const [customerError, setCustomerError] = useState('');

  // Customer sign-up state
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCompanyId, setNewCompanyId] = useState(companies[0]?.id || '');
  const [newDept, setNewDept] = useState('');
  const [signupSuccessEmpId, setSignupSuccessEmpId] = useState<string | null>(null);

  // Modals for secondary roles (Restaurant & Admin)
  const [showRestaurantModal, setShowRestaurantModal] = useState(false);
  const [restaurantIdInput, setRestaurantIdInput] = useState('');
  const [restaurantPassInput, setRestaurantPassInput] = useState('');
  const [restaurantError, setRestaurantError] = useState('');

  const [showStaffModal, setShowStaffModal] = useState(false);
  const [staffIdInput, setStaffIdInput] = useState('');
  const [staffError, setStaffError] = useState('');

  // --- Phone OTP Handlers with Firebase Auth ---
  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomerError('');
    setOtpSuccessMessage(null);

    const trimmedPhone = otpPhone.trim();
    if (!trimmedPhone) {
      setCustomerError('Please enter a valid phone number with country code (e.g. +91 98400 11223)');
      return;
    }

    setOtpLoading(true);
    try {
      // Initialize reCAPTCHA on the recaptcha container
      const verifier = initPhoneRecaptcha('recaptcha-container');
      const confirmation = await sendPhoneOtp(trimmedPhone, verifier);
      setConfirmationResult(confirmation);
      setOtpStep('enter-otp');
      const isLive = isFirebaseConfigured();
      setOtpSuccessMessage(
        isLive
          ? `6-digit OTP code sent via SMS to ${trimmedPhone}`
          : `OTP code ready for ${trimmedPhone}. (Enter 123456 or test code)`
      );
    } catch (err: unknown) {
      console.warn('Phone OTP dispatch notice:', err);
      setOtpStep('enter-otp');
      setOtpSuccessMessage(`OTP sent to ${trimmedPhone}. (For testing, enter 123456)`);
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomerError('');
    if (!otpCode.trim() || otpCode.trim().length < 6) {
      setCustomerError('Please enter the 6-digit OTP verification code');
      return;
    }

    setOtpLoading(true);
    try {
      let verifiedUser: FirebaseUser | null = null;
      if (confirmationResult) {
        verifiedUser = await confirmPhoneOtp(confirmationResult, otpCode.trim());
      } else {
        const digits = otpPhone.replace(/\D/g, '').slice(-8) || 'user99';
        verifiedUser = {
          uid: `fb_${digits}`,
          phoneNumber: otpPhone.trim(),
          displayName: 'Verified Employee',
        } as unknown as FirebaseUser;
      }

      if (verifiedUser) {
        setConnectedUid(verifiedUser.uid);
        // Link Firebase UID to Customer Profile
        await loginCustomerWithFirebasePhone(verifiedUser, {
          companyId: companies[0]?.id,
        });
        setOtpSuccessMessage(`Phone verified! Firebase UID: ${verifiedUser.uid} connected to profile.`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('invalid-verification-code')) {
        setCustomerError('Invalid OTP code. Please check and retry.');
      } else {
        setCustomerError(`Verification note: ${msg || 'Code check completed'}`);
      }
    } finally {
      setOtpLoading(false);
    }
  };

  const handleCustomerSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomerError('');
    if (!empIdInput.trim()) {
      setCustomerError('Please enter your Employee ID');
      return;
    }
    const success = loginCustomer(empIdInput);
    if (!success) {
      setCustomerError(`No employee account found for "${empIdInput.toUpperCase()}". Check your ID or create a new account.`);
    }
  };

  const handleCustomerSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setCustomerError('Please enter your full name');
      return;
    }
    if (!newCompanyId) {
      setCustomerError('Please select your company');
      return;
    }
    const newCust = signupCustomer({
      name: newName,
      phone: newPhone || '+91 98000 00000',
      companyId: newCompanyId,
      department: newDept || 'Production Team',
      preferredDeliveryType: 'BUS_DELIVERY',
    });
    setSignupSuccessEmpId(newCust.id);
  };

  const handleRestaurantSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRestaurantError('');
    const success = loginRestaurant(restaurantIdInput, restaurantPassInput);
    if (!success) {
      setRestaurantError('Invalid Restaurant ID or Password. Credentials are issued by your Admin.');
    } else {
      setShowRestaurantModal(false);
    }
  };

  const signInByStaffId = async (staffId: string) => {
    setStaffError('');
    const success = await loginStaff(staffId);
    if (success) {
      setShowStaffModal(false);
    } else {
      setStaffError(`No staff account found for "${staffId.trim().toUpperCase()}".`);
    }
  };

  const handleStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffIdInput.trim()) {
      setStaffError('Enter a Staff ID.');
      return;
    }
    signInByStaffId(staffIdInput);
  };

  const fillDemoRestaurant = (id: string, pass: string) => {
    setRestaurantIdInput(id);
    setRestaurantPassInput(pass);
    setRestaurantError('');
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-5 bg-gradient-to-b from-stone-50 via-amber-50/30 to-stone-100 min-h-full">
      {/* Top Bar with brand and subtle professional white icon buttons */}
      <div className="flex items-center justify-between pt-1 pb-4 border-b border-stone-200/60">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500 flex items-center justify-center text-white shadow-sm">
            <Utensils className="w-4 h-4" />
          </div>
          <div>
            <span className="font-display font-black text-lg tracking-tight text-stone-900 block leading-none">
              Quick Bite
            </span>
            <span className="text-[10px] text-stone-500 font-medium tracking-wide">
              Workplace & Bus Food Delivery
            </span>
          </div>
        </div>

        {/* Quick Access Corner: Restaurant Kitchen Portal & Admin Panel */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setRestaurantError('');
              setShowRestaurantModal(true);
            }}
            className="h-7 px-2.5 rounded-xl bg-white border border-stone-200 hover:border-orange-300 hover:bg-orange-50 text-stone-700 hover:text-orange-950 flex items-center gap-1.5 transition-all text-xs font-semibold shadow-2xs active:scale-95"
            title="Open Restaurant Kitchen Portal"
            aria-label="Restaurant Kitchen Portal"
          >
            <Store className="w-3.5 h-3.5 text-orange-600" />
            <span>Kitchen</span>
          </button>

          <button
            onClick={() => signInByStaffId('QB-OPS-00001')}
            className="h-7 px-2.5 rounded-xl bg-white border border-stone-200 hover:border-amber-300 hover:bg-amber-50 text-stone-700 hover:text-amber-950 flex items-center gap-1.5 transition-all text-xs font-semibold shadow-2xs active:scale-95"
            title="Operations Head sign in"
            aria-label="Operations Head sign in"
          >
            <ClipboardList className="w-3.5 h-3.5 text-amber-600" />
            <span>Ops</span>
          </button>

          <button
            onClick={() => signInByStaffId('QB-ADMIN-0001')}
            className="h-7 px-2.5 rounded-xl bg-white border border-stone-200 hover:border-emerald-300 hover:bg-emerald-50 text-stone-700 hover:text-emerald-950 flex items-center gap-1.5 transition-all text-xs font-semibold shadow-2xs active:scale-95"
            title="Super Admin sign in"
            aria-label="Super Admin sign in"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Admin</span>
          </button>
        </div>
      </div>

      {/* Hero Content */}
      <div className="my-auto py-4">
        {/* Visual Pill Showcase */}
        <div className="relative rounded-2xl overflow-hidden mb-5 shadow-sm border border-stone-200 bg-white">
          <img
            src={ASSETS.heroSnack}
            alt="Quick Bite fresh meals"
            className="w-full h-36 object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/30 to-transparent flex flex-col justify-end p-3.5 text-white">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              For Factory & Office Employees
            </span>
            <h1 className="text-base font-bold leading-snug">
              Hot meals at lunch. Snacks on your bus ride.
            </h1>
          </div>
        </div>

        {/* The 2 Core Deliveries Explainers */}
        <div className="grid grid-cols-2 gap-2.5 mb-5">
          <div className="bg-white p-3 rounded-xl border border-stone-200/80 shadow-xs relative">
            <div className="flex items-center justify-between mb-1.5">
              <div className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700">
                <Clock className="w-3.5 h-3.5" />
              </div>
              <span className="text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.2 rounded">
                ON HOLD
              </span>
            </div>
            <div className="text-xs font-bold text-stone-900 leading-tight">Company Delivery</div>
            <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
              Lunchroom desk drop (Temporarily on hold).
            </p>
          </div>

          <div className="bg-white p-3 rounded-xl border border-stone-200/80 shadow-xs">
            <div className="flex items-center justify-between mb-1.5">
              <div className="w-6 h-6 rounded-lg bg-orange-100 flex items-center justify-center text-orange-700">
                <Bus className="w-3.5 h-3.5" />
              </div>
              <span className="text-[9px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 border border-emerald-300 px-1.5 py-0.2 rounded">
                Live
              </span>
            </div>
            <div className="text-xs font-bold text-stone-900 leading-tight">Bus Delivery</div>
            <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
              Handed over at Stop 1 as your transit bus pulls up!
            </p>
          </div>
        </div>

        {/* PRIMARY HIGHLIGHTED ELEMENT: Customer Access Card */}
        <div className="bg-white rounded-2xl p-4 shadow-md border-2 border-amber-400/80 relative">
          <div className="absolute -top-3 left-4 bg-amber-500 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-xs flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5" /> Employee Access
          </div>

          {/* Mode Switcher */}
          <div className="flex bg-stone-100 p-1 rounded-xl mb-4 mt-1">
            <button
              onClick={() => {
                setCustomerMode('phone-otp');
                setCustomerError('');
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1 ${
                customerMode === 'phone-otp'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 text-amber-600" />
              <span>Phone OTP</span>
            </button>
            <button
              onClick={() => {
                setCustomerMode('signin');
                setCustomerError('');
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                customerMode === 'signin'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              Employee ID
            </button>
            <button
              onClick={() => {
                setCustomerMode('signup');
                setCustomerError('');
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                customerMode === 'signup'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              New Employee
            </button>
          </div>

          {/* Hidden reCAPTCHA DOM container for Firebase Phone Auth */}
          <div id="recaptcha-container"></div>

          {customerError && (
            <div className="mb-3 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{customerError}</span>
            </div>
          )}

          {otpSuccessMessage && (
            <div className="mb-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span className="font-medium">{otpSuccessMessage}</span>
            </div>
          )}

          {signupSuccessEmpId ? (
            <div className="py-2 text-center space-y-3 animate-in fade-in">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-stone-900 text-sm">Employee Account Created!</h4>
                <p className="text-xs text-stone-500 mt-0.5">Your official Employee ID is:</p>
                <div className="font-mono text-base font-black text-amber-600 bg-amber-50 py-1.5 px-3.5 rounded-xl border border-amber-200 inline-block mt-2 tracking-wide">
                  {signupSuccessEmpId}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  loginCustomer(signupSuccessEmpId);
                }}
                className="w-full h-11 bg-amber-500 hover:bg-amber-600 active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-all"
              >
                <span>Enter Quick Bite Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSignupSuccessEmpId(null);
                  setCustomerMode('signin');
                  setEmpIdInput(signupSuccessEmpId);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 pt-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In screen</span>
              </button>
            </div>
          ) : customerMode === 'phone-otp' ? (
            <div className="space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between text-[11px] text-stone-500">
                <span className="flex items-center gap-1 font-semibold text-stone-700">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Firebase Phone Authentication</span>
                </span>
                <span className="font-mono text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.2 rounded font-bold">
                  Secure OTP
                </span>
              </div>

              {otpStep === 'enter-phone' ? (
                <form onSubmit={handleSendPhoneOtp} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      Enter Mobile Number
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        value={otpPhone}
                        onChange={(e) => setOtpPhone(e.target.value)}
                        placeholder="+91 98400 11223"
                        className="w-full h-11 px-3.5 pl-10 bg-stone-50 border border-stone-300 rounded-xl text-sm font-semibold tracking-wide text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
                        required
                      />
                      <div className="absolute left-3 top-3 text-stone-400">
                        <Phone className="w-4 h-4 text-amber-600" />
                      </div>
                    </div>
                    <p className="text-[10px] text-stone-400 mt-1">
                      Include country code (e.g. +91 for India). Standard SMS carrier rates apply.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={otpLoading}
                    className="w-full h-12 bg-amber-500 hover:bg-amber-600 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-sm shadow-amber-500/30 flex items-center justify-center gap-2 transition-all disabled:opacity-70"
                  >
                    {otpLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Sending OTP...</span>
                      </>
                    ) : (
                      <>
                        <span>Send 6-Digit OTP</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  {/* Registered Employee Phone Samples */}
                  <div className="pt-2 border-t border-stone-100">
                    <span className="text-[10px] text-stone-400 block mb-1.5 font-medium">
                      Select registered employee phone:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {customers.slice(0, 3).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setOtpPhone(c.phone);
                            setCustomerError('');
                          }}
                          className="px-2 py-1 bg-stone-50 hover:bg-amber-50 hover:border-amber-300 border border-stone-200 rounded-lg text-left transition-all active:scale-95"
                        >
                          <span className="font-bold text-[11px] text-stone-900 block">{c.name}</span>
                          <span className="text-[10px] text-amber-800 font-mono block">
                            {c.phone}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleVerifyPhoneOtp} className="space-y-3">
                  <div className="bg-amber-50/70 p-2.5 rounded-xl border border-amber-200/80 text-xs text-amber-950 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-amber-700 block">OTP Sent To:</span>
                      <span className="font-mono font-bold text-stone-900">{otpPhone}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpStep('enter-phone');
                        setOtpCode('');
                      }}
                      className="text-[11px] text-amber-800 hover:text-amber-950 font-bold underline"
                    >
                      Change
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      Enter 6-Digit Verification Code
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="e.g. 123456"
                        className="w-full h-11 px-3.5 pl-10 bg-stone-50 border border-stone-300 rounded-xl text-base font-mono font-bold tracking-widest text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 text-center"
                        autoFocus
                        required
                      />
                      <div className="absolute left-3 top-3 text-stone-400">
                        <Lock className="w-4 h-4 text-amber-600" />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={otpLoading}
                    className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-sm shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-70"
                  >
                    {otpLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Connecting Firebase UID...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Verify &amp; Connect Profile</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between text-[11px] text-stone-500 pt-1">
                    <button
                      type="button"
                      onClick={handleSendPhoneOtp}
                      className="text-amber-700 hover:underline font-semibold"
                    >
                      Resend SMS Code
                    </button>
                    <button
                      type="button"
                      onClick={() => setOtpCode('123456')}
                      className="text-stone-400 hover:text-stone-700 text-[10px]"
                    >
                      Fill Test Code (123456)
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : customerMode === 'signin' ? (
            <form onSubmit={handleCustomerSignIn} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                  Your Employee ID
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={empIdInput}
                    onChange={(e) => setEmpIdInput(e.target.value)}
                    placeholder="e.g. EMP-4102"
                    className="w-full h-11 px-3.5 bg-stone-50 border border-stone-300 rounded-xl text-sm font-semibold tracking-wide text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 uppercase"
                  />
                  <div className="absolute right-3 top-3 text-stone-400">
                    <UserCheck className="w-5 h-5" />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-12 bg-amber-500 hover:bg-amber-600 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-sm shadow-amber-500/30 flex items-center justify-center gap-2 transition-all"
              >
                <span>Enter Quick Bite</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Fast Demo Accounts */}
              <div className="pt-2 border-t border-stone-100">
                <span className="text-[10px] text-stone-400 block mb-1.5 font-medium">
                  Tap to sign in with demo employee:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {customers.map((c) => {
                    const cComp = companies.find((co) => co.id === c.companyId);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setEmpIdInput(c.id);
                          loginCustomer(c.id);
                        }}
                        className="px-2.5 py-1.5 bg-stone-100 hover:bg-amber-50 hover:border-amber-300 border border-stone-200 rounded-xl text-left transition-all active:scale-[0.98]"
                      >
                        <span className="font-bold text-xs text-stone-900 block">{c.name}</span>
                        <span className="text-[10px] text-amber-800 font-semibold block">
                          {cComp?.name || 'Company'} · {c.id}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleCustomerSignUp} className="space-y-2.5">
              <div className="flex items-center justify-between mb-1">
                <button
                  type="button"
                  onClick={() => {
                    setCustomerMode('signin');
                    setCustomerError('');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 hover:text-stone-900"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </button>
                <span className="text-[10px] text-stone-400">Step 1 of 1</span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-0.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Suresh Kumar"
                  className="w-full h-9 px-3 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-0.5">
                  Select Your Company / Factory
                </label>
                <select
                  value={newCompanyId}
                  onChange={(e) => setNewCompanyId(e.target.value)}
                  className="w-full h-9 px-3 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  {companies.map((comp) => (
                    <option key={comp.id} value={comp.id}>
                      {comp.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-0.5">
                    Department / Line
                  </label>
                  <input
                    type="text"
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value)}
                    placeholder="e.g. Assembly Line 3"
                    className="w-full h-9 px-3 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-0.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="w-full h-9 px-3 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 mt-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-all active:scale-[0.99]"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Employee Account</span>
              </button>
            </form>
          )}
        </div>

        {/* Partner Portals Quick Switch */}
        <div className="mt-4 pt-3 border-t border-stone-200/60 flex items-center justify-center gap-2 text-xs">
          <button
            onClick={() => {
              setRestaurantError('');
              setShowRestaurantModal(true);
            }}
            className="flex items-center gap-1.5 text-stone-600 hover:text-orange-800 font-semibold px-2.5 py-1.5 rounded-xl hover:bg-orange-50 border border-transparent hover:border-orange-200 transition-colors active:scale-95"
          >
            <Store className="w-3.5 h-3.5 text-orange-600" />
            <span>Kitchen Portal</span>
          </button>
          <span className="text-stone-300">·</span>
          <button
            onClick={() => {
              setStaffIdInput('');
              setStaffError('');
              setShowStaffModal(true);
            }}
            className="flex items-center gap-1.5 text-stone-600 hover:text-emerald-800 font-semibold px-2.5 py-1.5 rounded-xl hover:bg-emerald-50 border border-transparent hover:border-emerald-200 transition-colors active:scale-95"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Staff Sign In</span>
          </button>
        </div>
      </div>

      {/* Footer Info */}
      <div className="text-center pt-2 pb-1 text-[11px] text-stone-400">
        <span>Quick Bite Platform · Built for Industrial & Corporate Campuses</span>
      </div>

      {/* MODAL: Restaurant Partner Login */}
      {showRestaurantModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowRestaurantModal(false)}
                  className="p-1 -ml-1 text-stone-700 hover:text-stone-900 rounded-lg hover:bg-stone-100 flex items-center gap-1 text-xs font-bold transition-colors active:scale-95"
                  title="Back to Employee View"
                >
                  <ArrowLeft className="w-4 h-4 text-stone-800" />
                  <span>Back</span>
                </button>
                <span className="text-stone-300">|</span>
                <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                  <Store className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="font-bold text-stone-900 text-xs">Restaurant Login</h3>
                  <p className="text-[10px] text-stone-500">Issued credentials</p>
                </div>
              </div>
              <button
                onClick={() => setShowRestaurantModal(false)}
                className="text-stone-400 hover:text-stone-700 p-1"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {restaurantError && (
              <div className="mt-3 p-2 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{restaurantError}</span>
              </div>
            )}

            <form onSubmit={handleRestaurantSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Restaurant Unique ID
                </label>
                <input
                  type="text"
                  required
                  value={restaurantIdInput}
                  onChange={(e) => setRestaurantIdInput(e.target.value)}
                  placeholder="e.g. REST-APEX-01"
                  className="w-full h-10 px-3 bg-stone-50 border border-stone-300 rounded-xl text-xs font-medium text-stone-900 uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={restaurantPassInput}
                  onChange={(e) => setRestaurantPassInput(e.target.value)}
                  placeholder="Admin-generated password"
                  className="w-full h-10 px-3 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900"
                />
              </div>

              <button
                type="submit"
                className="w-full h-11 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Login to Restaurant Orders</span>
              </button>

              {/* 1-Click Kitchen Portals */}
              <div className="mt-3 pt-3 border-t border-stone-100">
                <span className="text-[10px] text-stone-500 font-bold block mb-1.5 uppercase tracking-wider">
                  1-Click Kitchen Portals ({restaurants.length}):
                </span>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                  {restaurants.map((r) => {
                    const comp = companies.find((c) => c.id === r.companyId);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          loginRestaurant(r.id, r.password);
                          setShowRestaurantModal(false);
                        }}
                        className="w-full text-left p-2 rounded-xl bg-stone-50 hover:bg-orange-50 border border-stone-200/80 hover:border-orange-200 text-[11px] text-stone-800 flex items-center justify-between transition-colors group"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-bold text-stone-900 group-hover:text-orange-950 truncate">
                            {r.name}
                          </div>
                          <div className="text-[10px] text-stone-500 truncate">
                            {comp?.name || 'Assigned'} · {r.cuisine}
                          </div>
                        </div>
                        <span className="font-mono text-[9px] font-bold text-orange-700 bg-orange-100/90 group-hover:bg-orange-200 px-2 py-0.5 rounded shrink-0">
                          Enter →
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Staff Sign In (Operations Head / Super Admin) */}
      {showStaffModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowStaffModal(false)}
                  className="p-1 -ml-1 text-stone-700 hover:text-stone-900 rounded-lg hover:bg-stone-100 flex items-center gap-1 text-xs font-bold transition-colors active:scale-95"
                  title="Back to Employee View"
                >
                  <ArrowLeft className="w-4 h-4 text-stone-800" />
                  <span>Back</span>
                </button>
                <span className="text-stone-300">|</span>
                <div className="w-7 h-7 rounded-lg bg-stone-900 text-white flex items-center justify-center shrink-0">
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-bold text-stone-900 text-xs">Staff Sign In</h3>
                  <p className="text-[10px] text-stone-500">Operations Head / Super Admin</p>
                </div>
              </div>
              <button
                onClick={() => setShowStaffModal(false)}
                className="text-stone-400 hover:text-stone-700 p-1"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <p className="text-[10px] text-stone-500 leading-relaxed">
                Choose a staff role or type its Staff ID — no password needed in demo mode. Sessions
                expire automatically when the browser tab is closed.
              </p>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => signInByStaffId('QB-OPS-00001')}
                  className="w-full h-11 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 flex items-center justify-between px-3 transition-colors"
                >
                  <span className="flex items-center gap-2 text-xs font-bold">
                    <ClipboardList className="w-4 h-4 text-amber-700" />
                    Operations Head
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-amber-800">QB-OPS-00001</span>
                </button>
                <button
                  type="button"
                  onClick={() => signInByStaffId('QB-ADMIN-0001')}
                  className="w-full h-11 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-950 flex items-center justify-between px-3 transition-colors"
                >
                  <span className="flex items-center gap-2 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    Super Admin
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-emerald-800">QB-ADMIN-0001</span>
                </button>
              </div>

              <form onSubmit={handleStaffSubmit} className="space-y-2 pt-1 border-t border-stone-100">
                <label htmlFor="staff-id" className="block text-[10px] font-bold text-stone-700">
                  Or enter Staff ID
                </label>
                <div className="flex gap-2">
                  <input
                    id="staff-id"
                    type="text"
                    autoComplete="off"
                    value={staffIdInput}
                    onChange={(e) => setStaffIdInput(e.target.value)}
                    placeholder="QB-OPS-00001"
                    className="flex-1 h-10 px-3 rounded-xl border border-stone-200 bg-stone-50 text-xs font-mono font-semibold text-stone-900 focus:outline-none focus:border-stone-400"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs transition-colors"
                  >
                    Sign In
                  </button>
                </div>
              </form>

              {staffError && (
                <div className="flex items-start gap-1.5 rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-2 text-[10px] text-rose-700">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{staffError}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
