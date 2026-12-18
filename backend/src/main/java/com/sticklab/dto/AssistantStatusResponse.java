package com.sticklab.dto;

/** Si el asistente está disponible y cuántos pedidos le quedan hoy al usuario. */
public record AssistantStatusResponse(boolean available, int remaining, int dailyLimit) {
}
