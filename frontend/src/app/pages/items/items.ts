import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { fieldErrors, isServerUnreachable } from '../../core/http-errors';
import { ItemsService } from '../../core/items.service';
import { Item } from '../../core/models';
import { Logo } from '../../shared/logo';

/** Same limit as @Size(max = 65535) on RegisterItemRequest.description. */
export const DESCRIPTION_MAX_LENGTH = 65535;

@Component({
  selector: 'app-items',
  imports: [Logo],
  templateUrl: './items.html',
  styleUrl: './items.scss',
})
export class Items implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly itemsService = inject(ItemsService);

  protected readonly descriptionMaxLength = DESCRIPTION_MAX_LENGTH;

  // List
  protected readonly items = signal<Item[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly search = signal('');

  protected readonly filteredItems = computed(() => {
    const query = this.search().trim().toLowerCase();
    const items = this.items();
    return query ? items.filter((item) => item.name.toLowerCase().includes(query)) : items;
  });

  protected readonly countLabel = computed(() => {
    const total = this.items().length;
    const shown = this.filteredItems().length;
    const word = (n: number) => (n === 1 ? 'item' : 'items');
    return shown === total ? `${total} ${word(total)}` : `${shown} of ${total} ${word(total)}`;
  });

  // Create form
  protected readonly name = signal('');
  protected readonly description = signal('');
  protected readonly nameTouched = signal(false);
  protected readonly saving = signal(false);
  protected readonly createError = signal<string | null>(null);
  protected readonly createdName = signal<string | null>(null);

  protected readonly nameMissing = computed(() => this.name().trim().length === 0);

  ngOnInit(): void {
    this.loadItems();
  }

  protected loadItems(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.itemsService.getItems().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.loadError.set(this.describeError(err, 'Could not load your items.'));
      },
    });
  }

  protected setName(value: string): void {
    this.name.set(value);
    this.createdName.set(null);
  }

  protected setDescription(value: string): void {
    this.description.set(value);
    this.createdName.set(null);
  }

  protected createItem(event: Event): void {
    event.preventDefault();
    this.nameTouched.set(true);
    if (this.nameMissing() || this.saving()) {
      return;
    }
    const name = this.name().trim();
    const description = this.description().trim();

    this.saving.set(true);
    this.createError.set(null);
    this.itemsService.createItem(description ? { name, description } : { name }).subscribe({
      next: () => {
        this.saving.set(false);
        this.name.set('');
        this.description.set('');
        this.nameTouched.set(false);
        this.createdName.set(name);
        this.loadItems();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const fields = fieldErrors(err);
        const firstFieldError = Object.entries(fields)[0];
        this.createError.set(
          firstFieldError
            ? `${firstFieldError[0]}: ${firstFieldError[1]}`
            : this.describeError(err, 'Could not create the item.'),
        );
      },
    });
  }

  private describeError(err: unknown, fallback: string): string {
    if (isServerUnreachable(err)) {
      return 'Cannot reach the server. Is the backend running on port 3000?';
    }
    if (err instanceof HttpErrorResponse && err.status === 401) {
      return 'Your session has expired. Please sign in again.';
    }
    return `${fallback} Please try again.`;
  }
}
