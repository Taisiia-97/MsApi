package com.example.taisiia.ms.domain.dto;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.exception.InvalidSortException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Arrays;
import java.util.Comparator;

public enum ItemSort {
    PRIORITY(Comparator.comparing(Item::getPriority, Comparator.nullsLast(Comparator.naturalOrder()))),
    PRICE(Comparator.comparing(Item::getPrice, Comparator.nullsLast(Comparator.<BigDecimal>naturalOrder()))),
    NEWEST((a, b) -> 0);

    private final Comparator<Item> primary;

    ItemSort(Comparator<Item> primary) {
        this.primary = primary;
    }

    public Comparator<Item> comparator() {
        return primary.thenComparing(Holder.NEWEST_FIRST);
    }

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
