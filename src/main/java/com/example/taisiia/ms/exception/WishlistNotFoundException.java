package com.example.taisiia.ms.exception;

import java.util.UUID;

public class WishlistNotFoundException extends RuntimeException {
    private WishlistNotFoundException(String message) {
        super(message);
    }

    public static WishlistNotFoundException byId(UUID id) {
        return new WishlistNotFoundException("Wishlist " + id + " not found.");
    }

    public static WishlistNotFoundException shared() {
        return new WishlistNotFoundException("This wishlist is not available.");
    }
}
