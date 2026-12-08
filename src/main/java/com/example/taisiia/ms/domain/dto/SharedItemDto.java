package com.example.taisiia.ms.domain.dto;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.Priority;

import java.math.BigDecimal;
import java.util.UUID;

public record SharedItemDto(
        UUID id,
        String name,
        String url,
        BigDecimal price,
        Priority priority,
        String description
) {
    public static SharedItemDto from(Item item) {
        return new SharedItemDto(item.getId(), item.getName(), item.getUrl(), item.getPrice(),
                item.getPriority(), item.getDescription());
    }
}
