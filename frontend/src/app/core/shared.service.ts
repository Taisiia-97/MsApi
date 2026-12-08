import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ItemSort, SharedWishlist } from './models';

@Injectable({ providedIn: 'root' })
export class SharedService {
  private readonly http = inject(HttpClient);

  getSharedWishlist(token: string, sort: ItemSort = 'priority'): Observable<SharedWishlist> {
    return this.http.get<SharedWishlist>(`/api/shared/${encodeURIComponent(token)}`, {
      params: { sort },
    });
  }
}
