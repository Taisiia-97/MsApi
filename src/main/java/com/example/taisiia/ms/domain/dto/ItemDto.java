package com.example.taisiia.ms.domain.dto;

import java.util.UUID;

public record ItemDto(
        UUID id,
        String name,
        String description
) {
}
