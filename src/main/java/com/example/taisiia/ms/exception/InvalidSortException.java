package com.example.taisiia.ms.exception;

public class InvalidSortException extends RuntimeException {
    public InvalidSortException(String value) {
        super("Unknown sort '" + value + "'. Use priority, price or newest.");
    }
}
