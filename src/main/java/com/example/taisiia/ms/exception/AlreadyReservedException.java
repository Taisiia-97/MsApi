package com.example.taisiia.ms.exception;

public class AlreadyReservedException extends RuntimeException {
    public AlreadyReservedException() {
        super("Someone has already reserved this wish.");
    }
}
