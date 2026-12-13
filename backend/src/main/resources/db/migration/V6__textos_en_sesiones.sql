-- Sesiones con bloques de texto entre los ejercicios y una nota en cada ejercicio.
-- Cada ítem es un ejercicio (con nota opcional) o un bloque de texto, nunca las dos cosas.
alter table training_session_items alter column exercise_id drop not null;
alter table training_session_items add column text varchar(1000);
alter table training_session_items add column note varchar(300);
alter table training_session_items add constraint ck_training_session_items_kind check (
    (exercise_id is not null and text is null) or (exercise_id is null and text is not null and note is null)
);
