package com.example.taisiia.ms.domain.dto;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.Wishlist;
import io.swagger.v3.oas.annotations.media.Schema;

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
        @Schema(description = "When true, the owner does not see which wishes are reserved.")
        boolean surpriseMode,
        int wishCount,
        @Schema(description = "How many wishes friends reserved. Null in Surprise mode.")
        Integer reservedCount,
        BigDecimal totalPrice,
        Instant createdAt
) {
    public static WishlistDto from(Wishlist wishlist, List<Item> items) {
        var total = items.stream()
                .map(Item::getPrice)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Integer reserved = wishlist.isSurpriseMode()
                ? null
                : (int) items.stream().filter(item -> item.getReservedAt() != null).count();
        return new WishlistDto(wishlist.getId(), wishlist.getTitle(), wishlist.getOccasion(), wishlist.getEventDate(),
                wishlist.getShareToken(), wishlist.isPublicLink(), wishlist.isSurpriseMode(), items.size(), reserved,
                total, wishlist.getCreatedAt());
    }
}
