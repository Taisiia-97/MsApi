package com.example.taisiia.ms.controller;

import com.example.taisiia.ms.domain.dto.ErrorDto;
import com.example.taisiia.ms.domain.dto.FieldErrorDto;
import com.example.taisiia.ms.exception.AlreadyReservedException;
import com.example.taisiia.ms.exception.InvalidSortException;
import com.example.taisiia.ms.exception.ItemNotFoundException;
import com.example.taisiia.ms.exception.NotReservedException;
import com.example.taisiia.ms.exception.WishlistNotFoundException;
import com.example.taisiia.ms.exception.WrongCancelCodeException;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.sql.SQLIntegrityConstraintViolationException;
import java.util.List;
import java.util.stream.Collectors;

@RestControllerAdvice
public class AdviceController {

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ErrorDto> handleJwtAuthenticationException(AuthenticationException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorDto(ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<List<FieldErrorDto>> handleMethodArgumentNotValidException(MethodArgumentNotValidException ex) {
        var fieldErrorDts = ex.getBindingResult().getAllErrors().stream()
                .map(error -> {
                    FieldError fieldError = (FieldError) error;
                    return new FieldErrorDto(fieldError.getField(), fieldError.getDefaultMessage());
                })
                .collect(Collectors.toList());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(fieldErrorDts);
    }

    @ExceptionHandler(ItemNotFoundException.class)
    public ResponseEntity<ErrorDto> handleItemNotFoundException(ItemNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ErrorDto(ex.getMessage()));
    }

    @ExceptionHandler(WishlistNotFoundException.class)
    public ResponseEntity<ErrorDto> handleWishlistNotFoundException(WishlistNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ErrorDto(ex.getMessage()));
    }

    @ExceptionHandler(NotReservedException.class)
    public ResponseEntity<ErrorDto> handleNotReservedException(NotReservedException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ErrorDto(ex.getMessage()));
    }

    @ExceptionHandler(AlreadyReservedException.class)
    public ResponseEntity<ErrorDto> handleAlreadyReservedException(AlreadyReservedException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorDto(ex.getMessage()));
    }

    @ExceptionHandler(WrongCancelCodeException.class)
    public ResponseEntity<ErrorDto> handleWrongCancelCodeException(WrongCancelCodeException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(new ErrorDto(ex.getMessage()));
    }

    @ExceptionHandler(InvalidSortException.class)
    public ResponseEntity<ErrorDto> handleInvalidSortException(InvalidSortException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ErrorDto(ex.getMessage()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorDto> handleHttpMessageNotReadableException(HttpMessageNotReadableException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ErrorDto("The request body is not valid JSON or has a value of the wrong type."));
    }

    @ExceptionHandler(SQLIntegrityConstraintViolationException.class)
    public ResponseEntity<ErrorDto> handleSQLIntegrityConstraintViolationException(SQLIntegrityConstraintViolationException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ErrorDto(ex.getMessage()));
    }
}
