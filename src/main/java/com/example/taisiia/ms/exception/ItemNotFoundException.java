package com.example.taisiia.ms.exception;

import java.util.UUID;

/**
 * Thrown when an item does not exist or belongs to another user, so other users' ids are not revealed.
 */
public class ItemNotFoundException extends RuntimeException {
    public ItemNotFoundException(UUID id) {
        super("Item " + id + " not found.");
    }
}
