export type Priority = 'MUST_HAVE' | 'NICE_TO_HAVE';

export type ItemSort = 'priority' | 'price' | 'newest';

export interface Item {
  id: string;
  wishlistId: string;
  name: string;
  url: string | null;
  price: number | null;
  priority: Priority;
  description: string | null;
  createdAt: string;
}

export interface NewItem {
  name: string;
  description?: string | null;
  url?: string | null;
  price?: number | null;
  priority?: Priority;
  wishlistId?: string | null;
}

export interface Wishlist {
  id: string;
  title: string;
  occasion: string | null;
  eventDate: string | null;
  shareToken: string;
  publicLink: boolean;
  wishCount: number;
  totalPrice: number;
  createdAt: string;
}

export interface WishlistRequest {
  title: string;
  occasion?: string | null;
  eventDate?: string | null;
  publicLink?: boolean;
}

export interface SharedItem {
  id: string;
  name: string;
  url: string | null;
  price: number | null;
  priority: Priority;
  description: string | null;
}

export interface SharedWishlist {
  title: string;
  occasion: string | null;
  eventDate: string | null;
  items: SharedItem[];
}

export interface Credentials {
  login: string;
  password: string;
}

/** Validation error returned by the backend as a list: [{ field, message }]. */
export interface FieldError {
  field: string;
  message: string;
}

/** Any other error returned by the backend: { message }. */
export interface ErrorMessage {
  message: string;
}
