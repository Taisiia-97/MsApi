package com.example.taisiia.ms.domain.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterItemRequest(
        @NotBlank
        String name,
        @Size(max = 65535)
        String description) {
}
