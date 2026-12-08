package com.example.taisiia.ms.exception;

public class NotReservedException extends RuntimeException {
    public NotReservedException() {
        super("This wish is not reserved.");
    }
}
