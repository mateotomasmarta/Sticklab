package com.sticklab.repository;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Cuántos pedidos al asistente hizo cada usuario cada día (tabla assistant_usage, sin entidad). */
@Repository
public class AssistantUsageRepository {

    private final JdbcClient jdbc;

    public AssistantUsageRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Suma un pedido si todavía no llegó a {@code limit}, en una sola sentencia (dos pedidos a la vez no
     * pasan el límite). Devuelve los pedidos del día contando este, o vacío si ya estaba en el límite.
     */
    public Optional<Integer> tryIncrement(UUID userId, LocalDate day, int limit) {
        return jdbc.sql("""
                insert into assistant_usage (user_id, day, requests) values (:user, :day, 1)
                on conflict (user_id, day) do update set requests = assistant_usage.requests + 1
                where assistant_usage.requests < :limit
                returning requests""")
                .param("user", userId)
                .param("day", day)
                .param("limit", limit)
                .query(Integer.class)
                .optional();
    }

    /** Devuelve un pedido que no se pudo responder. */
    public void decrement(UUID userId, LocalDate day) {
        jdbc.sql("update assistant_usage set requests = requests - 1 where user_id = :user and day = :day and requests > 0")
                .param("user", userId)
                .param("day", day)
                .update();
    }

    public int count(UUID userId, LocalDate day) {
        return jdbc.sql("select requests from assistant_usage where user_id = :user and day = :day")
                .param("user", userId)
                .param("day", day)
                .query(Integer.class)
                .optional()
                .orElse(0);
    }
}
