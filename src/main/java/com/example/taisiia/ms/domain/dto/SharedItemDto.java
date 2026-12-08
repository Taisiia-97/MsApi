package com.example.taisiia.ms.domain.dto;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.Priority;
import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;
import java.util.UUID;

public record SharedItemDto(
        UUID id,
        String name,
        String url,
        BigDecimal price,
        Priority priority,
        String description,
        @Schema(description = "Whether someone reserved this wish. The name is never shown here.")
        boolean reserved
) {
    public static SharedItemDto from(Item item) {
        return new SharedItemDto(item.getId(), item.getName(), item.getUrl(), item.getPrice(),
                item.getPriority(), item.getDescription(), item.getReservedAt() != null);
    }
}
