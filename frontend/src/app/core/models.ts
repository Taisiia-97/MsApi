export type Priority = 'MUST_HAVE' | 'NICE_TO_HAVE';

export type ItemSort = 'priority' | 'price' | 'newest';

export interface Item {
  id: string;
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
