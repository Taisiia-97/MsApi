package com.example.taisiia.ms.domain.dto;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.Wishlist;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

public record WishlistDto(
        UUID id,
        String title,
        String occasion,
        LocalDate eventDate,
        String shareToken,
        boolean publicLink,
        int wishCount,
        BigDecimal totalPrice,
        Instant createdAt
) {
    public static WishlistDto from(Wishlist wishlist, List<Item> items) {
        var total = items.stream()
                .map(Item::getPrice)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new WishlistDto(wishlist.getId(), wishlist.getTitle(), wishlist.getOccasion(), wishlist.getEventDate(),
                wishlist.getShareToken(), wishlist.isPublicLink(), items.size(), total, wishlist.getCreatedAt());
    }
}
