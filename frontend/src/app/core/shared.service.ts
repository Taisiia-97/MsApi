import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ItemSort, Reservation, SharedWishlist } from './models';

@Injectable({ providedIn: 'root' })
export class SharedService {
  private readonly http = inject(HttpClient);

  getSharedWishlist(token: string, sort: ItemSort = 'priority'): Observable<SharedWishlist> {
    return this.http.get<SharedWishlist>(`/api/shared/${encodeURIComponent(token)}`, {
      params: { sort },
    });
  }

  reserve(token: string, itemId: string, name: string): Observable<Reservation> {
    return this.http.post<Reservation>(this.reservationUrl(token, itemId), { name });
  }

  cancelReservation(token: string, itemId: string, cancelCode: string): Observable<void> {
    return this.http.delete<void>(this.reservationUrl(token, itemId), {
      headers: { 'X-Cancel-Code': cancelCode },
    });
  }

  private reservationUrl(token: string, itemId: string): string {
    return `/api/shared/${encodeURIComponent(token)}/items/${encodeURIComponent(itemId)}/reservation`;
  }
}
