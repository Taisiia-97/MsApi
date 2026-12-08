package com.example.taisiia.ms.domain.dto;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.exception.InvalidSortException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Arrays;
import java.util.Comparator;

/**
 * Orders for GET /items?sort=priority|price|newest. Applied in memory: a user's list is small, and
 * "no price last" is not supported by Spring Data's derived queries.
 */
public enum ItemSort {
    /** Must have first, then newest. */
    PRIORITY(Comparator.comparing(Item::getPriority, Comparator.nullsLast(Comparator.naturalOrder()))),
    /** Cheapest first, wishes without a price last, then newest. */
    PRICE(Comparator.comparing(Item::getPrice, Comparator.nullsLast(Comparator.<BigDecimal>naturalOrder()))),
    NEWEST((a, b) -> 0);

    private final Comparator<Item> primary;

    ItemSort(Comparator<Item> primary) {
        this.primary = primary;
    }

    /** The sort's own order, ties broken by newest first. */
    public Comparator<Item> comparator() {
        return primary.thenComparing(Holder.NEWEST_FIRST);
    }

    // Enum constructors can't read the enum's own static fields, so the shared tie-breaker lives here.
    private static final class Holder {
        private static final Comparator<Item> NEWEST_FIRST =
                Comparator.comparing(Item::getCreatedAt, Comparator.nullsLast(Comparator.<Instant>reverseOrder()));
    }

    public static ItemSort from(String value) {
        return Arrays.stream(values())
                .filter(option -> option.name().equalsIgnoreCase(value))
                .findFirst()
                .orElseThrow(() -> new InvalidSortException(value));
    }
}
