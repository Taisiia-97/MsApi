import { Component, computed, input } from '@angular/core';
import { formatPrice, shopDomain } from '../../core/format';
import { Priority } from '../../core/models';

/** What a card shows; both Item (owner) and SharedItem (friend) fit. */
export interface WishCardData {
  name: string;
  url: string | null;
  price: number | null;
  priority: Priority;
  description: string | null;
}

const TINTS = ['#fdeee4', '#f5e8f6', '#e6f4ec', '#e8eefc', '#fbf3dc', '#e3f3f4'];
const NO_SHOP_TINT = '#eef0f3';

/** Same shop, same colour: a small stable hash of the domain picks one of the pastels. */
export function cardTint(domain: string | null): string {
  if (!domain) {
    return NO_SHOP_TINT;
  }
  let hash = 0;
  for (const char of domain) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return TINTS[hash % TINTS.length];
}

/**
 * One wish as a card: coloured top with priority and shop, then name, price, note.
 * Pages put the status line in [status] and their buttons in [actions]; anything else goes under the card body.
 */
@Component({
  selector: 'app-wish-card',
  templateUrl: './wish-card.html',
  styleUrl: './wish-card.scss',
  host: { class: 'wish-card' },
})
export class WishCard {
  readonly wish = input.required<WishCardData>();
  /** Shown when the wish has no note, e.g. "No note" for the owner; nothing when null. */
  readonly emptyNote = input<string | null>(null);

  protected readonly domain = computed(() => {
    const url = this.wish().url;
    return url ? shopDomain(url) : null;
  });
  protected readonly tint = computed(() => cardTint(this.domain()));
  protected readonly price = computed(() => {
    const price = this.wish().price;
    return price === null ? null : formatPrice(price);
  });
}
