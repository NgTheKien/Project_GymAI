package com.gymai.common;

public class GymAiException extends RuntimeException {
    private final ErrorCode errorCode;

    public GymAiException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }
}
