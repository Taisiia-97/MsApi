export interface Item {
  id: string;
  name: string;
  description: string | null;
}

export interface NewItem {
  name: string;
  description?: string;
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
