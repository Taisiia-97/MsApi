package com.example.taisiia.ms.domain.dto;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.Priority;
import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record ItemDto(
        UUID id,
        UUID wishlistId,
        String name,
        String url,
        BigDecimal price,
        Priority priority,
        String description,
        @Schema(description = "Whether a friend reserved this wish. Null when the list is in Surprise mode.")
        Boolean reserved,
        @Schema(description = "The name the friend gave. Null when not reserved or in Surprise mode.")
        String reservedBy,
        Instant createdAt
) {
    public static ItemDto from(Item item) {
        var wishlist = item.getWishlist();
        var wishlistId = wishlist != null ? wishlist.getId() : null;
        var hidden = wishlist != null && wishlist.isSurpriseMode();
        return new ItemDto(item.getId(), wishlistId, item.getName(), item.getUrl(), item.getPrice(),
                item.getPriority(), item.getDescription(),
                hidden ? null : item.getReservedAt() != null,
                hidden ? null : item.getReservedBy(),
                item.getCreatedAt());
    }
}
