package com.example.taisiia.ms.exception;

public class WrongCancelCodeException extends RuntimeException {
    public WrongCancelCodeException() {
        super("The cancel code does not match this reservation.");
    }
}
