import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Item, ItemSort, NewItem } from './models';

@Injectable({ providedIn: 'root' })
export class ItemsService {
  private readonly http = inject(HttpClient);

  getItems(sort: ItemSort = 'priority'): Observable<Item[]> {
    return this.http.get<Item[]>('/api/items', { params: { sort } });
  }

  createItem(item: NewItem): Observable<void> {
    return this.http.post<void>('/api/items', item);
  }

  updateItem(id: string, item: NewItem): Observable<Item> {
    return this.http.put<Item>(`/api/items/${id}`, item);
  }

  deleteItem(id: string): Observable<void> {
    return this.http.delete<void>(`/api/items/${id}`);
  }
}
