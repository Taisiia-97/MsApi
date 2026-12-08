import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Wishlist, WishlistRequest } from './models';

@Injectable({ providedIn: 'root' })
export class WishlistsService {
  private readonly http = inject(HttpClient);

  getWishlists(): Observable<Wishlist[]> {
    return this.http.get<Wishlist[]>('/api/wishlists');
  }

  createWishlist(request: WishlistRequest): Observable<Wishlist> {
    return this.http.post<Wishlist>('/api/wishlists', request);
  }

  updateWishlist(id: string, request: WishlistRequest): Observable<Wishlist> {
    return this.http.put<Wishlist>(`/api/wishlists/${id}`, request);
  }

  deleteWishlist(id: string): Observable<void> {
    return this.http.delete<void>(`/api/wishlists/${id}`);
  }

  newShareLink(id: string): Observable<Wishlist> {
    return this.http.post<Wishlist>(`/api/wishlists/${id}/share-token`, null);
  }
}
