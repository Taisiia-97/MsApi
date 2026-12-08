/**
 * Cancel codes of the reservations made in this browser, per share link.
 * Friends have no account, so the code is the only proof that a reservation is theirs.
 */
const PREFIX = 'msapi.reservations.';

export type MyReservations = Record<string, string>;

export function loadMyReservations(token: string): MyReservations {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(PREFIX + token) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as MyReservations)
      : {};
  } catch {
    return {};
  }
}

export function saveMyReservations(token: string, reservations: MyReservations): void {
  try {
    if (Object.keys(reservations).length === 0) {
      localStorage.removeItem(PREFIX + token);
    } else {
      localStorage.setItem(PREFIX + token, JSON.stringify(reservations));
    }
  } catch {
    // Storage full or blocked: the reservation still exists, only cancelling from here is lost.
  }
}
