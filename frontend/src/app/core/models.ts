export type Priority = 'MUST_HAVE' | 'NICE_TO_HAVE';

/** Values of GET /items?sort=… */
export type ItemSort = 'priority' | 'price' | 'newest';

export interface Item {
  id: string;
  name: string;
  url: string | null;
  /** Price in zł. */
  price: number | null;
  priority: Priority;
  /** Shown as the "Note for friends". */
  description: string | null;
  createdAt: string;
}

/** Body of POST /items and PUT /items/{id}. Only the name is required. */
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
