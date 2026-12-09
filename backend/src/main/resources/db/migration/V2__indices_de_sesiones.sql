-- Índices para las claves de los ejercicios de una sesión: leer una sesión
-- y borrar un ejercicio (que la base quita de todas las sesiones) no recorren la tabla entera.
create index idx_training_session_items_session on training_session_items (session_id);
create index idx_training_session_items_exercise on training_session_items (exercise_id);
