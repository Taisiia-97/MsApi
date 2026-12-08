package com.example.taisiia.ms.domain.dto;

import java.time.LocalDate;
import java.util.List;

public record SharedWishlistDto(
        String title,
        String occasion,
        LocalDate eventDate,
        List<SharedItemDto> items
) {
}
