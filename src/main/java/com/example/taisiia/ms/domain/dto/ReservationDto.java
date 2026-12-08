package com.example.taisiia.ms.domain.dto;

import io.swagger.v3.oas.annotations.media.Schema;

public record ReservationDto(
        @Schema(description = "Secret code needed to cancel this reservation. Returned only once; keep it.")
        String cancelCode) {
}
