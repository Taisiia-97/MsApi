package com.example.taisiia.ms.exception;

import java.util.UUID;

public class ItemNotFoundException extends RuntimeException {
    public ItemNotFoundException(UUID id) {
        super("Item " + id + " not found.");
    }
}
