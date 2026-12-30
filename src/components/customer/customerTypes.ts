import type { MenuItem } from '../../types';

export type CustomerTab = 'order' | 'routes' | 'orders' | 'profile';

export type MenuItemWithRestaurant = MenuItem & {
  restaurantId: string;
  restaurantName: string;
  restaurantImage?: string;
};
