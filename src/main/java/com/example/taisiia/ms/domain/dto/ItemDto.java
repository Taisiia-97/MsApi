package com.example.taisiia.ms.domain.dto;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.Priority;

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
        Instant createdAt
) {
    public static ItemDto from(Item item) {
        var wishlistId = item.getWishlist() != null ? item.getWishlist().getId() : null;
        return new ItemDto(item.getId(), wishlistId, item.getName(), item.getUrl(), item.getPrice(),
                item.getPriority(), item.getDescription(), item.getCreatedAt());
    }
}
