import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bus,
  CheckCircle2,
  Clock,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Utensils,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BUS_SERVICE_META, BUS_SERVICE_ORDER, getRouteService } from '../../data/services';
import type { BusServiceType, MenuItem } from '../../types';
import type { MenuItemWithRestaurant } from './customerTypes';
import {
  AddButton,
  Badge,
  DemoNotice,
  EmptyState,
  QuantityControl,
  ServiceIcon,
  cx,
  money,
} from './customerUI';

interface MenuPageProps {
  selectedService: BusServiceType;
  onSelectService: (service: BusServiceType) => void;
  onOpenItem: (item: MenuItemWithRestaurant) => void;
  onAddItem: (restaurantId: string, item: MenuItem) => void;
  onUpdateQuantity: (menuItemId: string, delta: number) => void;
  onOpenCart: () => void;
  onNavigateTransport: () => void;
  onNavigateOrders: () => void;
  onSwitchCompany: () => void;
}

const CATEGORIES = ['All', 'Lunch Meals', 'Quick Snacks', 'Combos', 'Beverages'];

export const MenuPage: React.FC<MenuPageProps> = ({
  selectedService,
  onSelectService,
  onOpenItem,
  onAddItem,
  onUpdateQuantity,
  onOpenCart,
  onNavigateTransport,
  onNavigateOrders,
  onSwitchCompany,
}) => {
  const { currentCustomer, companies, routes, restaurants, cart } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);

  const company = companies.find((item) => item.id === currentCustomer?.companyId);
  const companyRoutes = routes.filter((route) => route.companyId === currentCustomer?.companyId);
  const availableRestaurants = restaurants.filter(
    (restaurant) => restaurant.companyId === currentCustomer?.companyId
      && restaurant.status !== 'INACTIVE' && restaurant.status !== 'ON_HOLD',
  );

  const menuItems = useMemo<MenuItemWithRestaurant[]>(
    () =>
      availableRestaurants.flatMap((restaurant) =>
        restaurant.menu.map((item) => ({
          ...item,
          restaurantId: restaurant.id,
          restaurantName: restaurant.name,
          restaurantImage: restaurant.image,
        })),
      ),
    [availableRestaurants],
  );

  const filteredItems = menuItems.filter((item) => {
    const matchesQuery = `${item.name} ${item.description} ${item.restaurantName}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    return (
      matchesQuery &&
      (category === 'All' || item.category === category) &&
      (!vegOnly || item.isVeg)
    );
  });

  const cartCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const selectedMeta = BUS_SERVICE_META[selectedService];

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-[28px] bg-[#173c38] px-6 py-7 text-white shadow-[0_18px_50px_-24px_rgba(23,60,56,0.65)] @sm:px-8 @sm:py-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[36px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-orange-400/10 blur-2xl" />
        <div className="relative grid gap-7 @lg:grid-cols-[1.35fr_0.65fr] @lg:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-orange-100">
              <Sparkles className="h-3.5 w-3.5" />
              Your workplace food companion
            </div>
            <h1 className="max-w-xl font-display text-4xl font-black leading-[1.05] tracking-[-0.04em] @sm:text-5xl">
              Your next bite,
              <span className="block text-orange-300">right on your route.</span>
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-emerald-50/70 @sm:text-base">
              Explore workplace kitchens, choose a transport stop, and keep every order in one calm place.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onNavigateTransport}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-orange-400 px-5 text-sm font-extrabold text-stone-950 transition hover:bg-orange-300 active:scale-[0.98]"
              >
                Choose handover <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onNavigateOrders}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 text-sm font-bold text-white transition hover:bg-white/10"
              >
                <ShoppingBag className="h-4 w-4" /> View my orders
              </button>
            </div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-100/70">Selected service</span>
              <span className="h-2 w-2 rounded-full bg-orange-300" />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-400 text-stone-950">
                <ServiceIcon service={selectedService} className="h-5 w-5" />
              </div>
              <div>
                <div className="font-extrabold text-white">{selectedMeta.name}</div>
                <div className="mt-0.5 text-xs text-emerald-50/60">{selectedMeta.shortName} handover · {money(selectedMeta.fee)} fee</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3 text-xs">
              <div><span className="block text-emerald-100/50">Kitchens</span><strong className="mt-1 block text-white">{availableRestaurants.length} available</strong></div>
              <div><span className="block text-emerald-100/50">Routes</span><strong className="mt-1 block text-white">{companyRoutes.length} services</strong></div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-stone-900">Choose your transport</h2>
            <p className="mt-1 text-sm text-stone-500">A service for every part of your day.</p>
          </div>
          <button type="button" onClick={onNavigateTransport} className="hidden items-center gap-1 text-xs font-bold text-orange-700 hover:text-orange-900 @sm:inline-flex">
            View all stops <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 @lg:grid-cols-4">
          {BUS_SERVICE_ORDER.map((service) => {
            const active = selectedService === service;
            return (
              <button
                type="button"
                key={service}
                aria-pressed={active}
                onClick={() => onSelectService(service)}
                className={cx(
                  'group rounded-2xl border p-4 text-left transition-all',
                  active
                    ? 'border-orange-400 bg-orange-50 shadow-[0_8px_24px_-16px_rgba(234,88,12,0.5)]'
                    : 'border-stone-200 bg-white hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-sm',
                )}
              >
                <div className="flex items-start justify-between">
                  <div className={cx('flex h-10 w-10 items-center justify-center rounded-xl', active ? 'bg-orange-500 text-white' : 'bg-stone-100 text-stone-500 group-hover:text-orange-600')}>
                    <ServiceIcon service={service} />
                  </div>
                  {active && <CheckCircle2 className="h-4 w-4 text-orange-500" />}
                </div>
                <div className="mt-3 text-sm font-extrabold text-stone-900">{BUS_SERVICE_META[service].name}</div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-500">{BUS_SERVICE_META[service].description}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 @sm:flex-row @sm:items-end @sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Utensils className="h-5 w-5 text-orange-600" />
              <h2 className="text-xl font-extrabold tracking-tight text-stone-900">Kitchen menu</h2>
            </div>
            <p className="mt-1 text-sm text-stone-500">
              {company?.name || 'Your workplace'} · {availableRestaurants.length} partner {availableRestaurants.length === 1 ? 'kitchen' : 'kitchens'}
            </p>
          </div>
          <div className="relative w-full @sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search meals or kitchens"
              className="h-11 w-full rounded-xl border border-stone-200 bg-white pl-10 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-orange-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((itemCategory) => (
            <button
              type="button"
              key={itemCategory}
              onClick={() => setCategory(itemCategory)}
              className={cx(
                'rounded-full px-3.5 py-2 text-xs font-bold transition',
                category === itemCategory ? 'bg-stone-900 text-white' : 'border border-stone-200 bg-white text-stone-600 hover:border-orange-300 hover:text-orange-700',
              )}
            >
              {itemCategory}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={vegOnly}
            onClick={() => setVegOnly((value) => !value)}
            className={cx(
              'ml-auto inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold transition',
              vegOnly ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-stone-200 bg-white text-stone-600 hover:border-emerald-300',
            )}
          >
            <span className={cx('h-2.5 w-2.5 rounded-full border-2', vegOnly ? 'border-emerald-600 bg-emerald-600' : 'border-emerald-600 bg-white')} />
            Veg only
          </button>
        </div>

        {availableRestaurants.length === 0 ? (
          <EmptyState
            icon={<Store className="h-7 w-7" />}
            title="No kitchen mapped to this workplace"
            description="Try another demo company to explore its menu, routes, and order history."
            action={<button type="button" onClick={onSwitchCompany} className="rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white">Switch company</button>}
          />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={<Search className="h-7 w-7" />}
            title="No dishes found"
            description="Try a different search or clear the category and vegetarian filters."
            action={<button type="button" onClick={() => { setQuery(''); setCategory('All'); setVegOnly(false); }} className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-bold text-stone-700">Clear filters</button>}
          />
        ) : (
          <div className="grid gap-4 @sm:grid-cols-2 @2xl:grid-cols-3">
            {filteredItems.map((item) => {
              const inCart = cart.items.find((cartItem) => cartItem.menuItemId === item.id);
              const available = item.available !== false;
              return (
                <article key={item.id} className="group overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-[0_8px_24px_-20px_rgba(28,25,23,0.35)] transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-lg">
                  <button type="button" onClick={() => onOpenItem(item)} className="relative block w-full overflow-hidden text-left">
                    <div className="aspect-[16/10] w-full overflow-hidden bg-stone-100">
                      <img src={item.image} alt={item.name} loading="lazy" referrerPolicy="no-referrer" className={cx('h-full w-full object-cover transition duration-500 group-hover:scale-105', !available && 'grayscale opacity-60')} />
                    </div>
                    <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold text-stone-700 shadow-sm backdrop-blur">
                      <span className={cx('h-2 w-2 rounded-full border', item.isVeg ? 'border-emerald-600 bg-emerald-600' : 'border-rose-600 bg-rose-600')} />
                      {item.isVeg ? 'Veg' : 'Non-veg'}
                    </div>
                    <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-stone-950/75 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">
                      <Clock className="h-3 w-3" /> {item.prepTimeMinutes || 10} min
                    </div>
                    {!available && <div className="absolute inset-0 flex items-center justify-center bg-stone-950/35"><Badge tone="red">Sold out</Badge></div>}
                  </button>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <button type="button" onClick={() => onOpenItem(item)} className="text-left">
                        <h3 className="font-extrabold leading-snug text-stone-900">{item.name}</h3>
                        <p className="mt-1 text-xs font-medium text-orange-700">{item.restaurantName}</p>
                      </button>
                      <span className="shrink-0 text-lg font-black tracking-tight text-stone-900">{money(item.price)}</span>
                    </div>
                    <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-relaxed text-stone-500">{item.description}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                      <span className="text-[11px] font-semibold text-stone-400">{item.category}</span>
                      {available ? inCart ? (
                        <QuantityControl quantity={inCart.quantity} onChange={(delta) => onUpdateQuantity(item.id, delta)} />
                      ) : (
                        <AddButton onClick={() => onAddItem(item.restaurantId, item)} />
                      ) : <span className="text-xs font-bold text-stone-400">Unavailable</span>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <DemoNotice>
        <strong>Demo experience:</strong> menus, routes, and order updates are sample data. Adding an item updates this browser’s bag; no payment or external notification is sent.
      </DemoNotice>
      {cartCount > 0 && (
        <button type="button" onClick={onOpenCart} className="flex w-full items-center justify-between rounded-2xl bg-stone-900 px-5 py-4 text-left text-white shadow-lg transition hover:bg-stone-800 @xl:hidden">
          <span className="flex items-center gap-3"><ShoppingBag className="h-5 w-5 text-orange-300" /><span><strong className="block text-sm">{cartCount} {cartCount === 1 ? 'item' : 'items'} in your bag</strong><span className="mt-0.5 block text-xs text-stone-400">Review your order and demo checkout</span></span></span>
          <ArrowRight className="h-5 w-5 text-orange-300" />
        </button>
      )}
    </div>
  );
};
