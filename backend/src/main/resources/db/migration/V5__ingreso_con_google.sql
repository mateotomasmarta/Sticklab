-- Ingreso con Google: una cuenta puede no tener contraseña (solo Google) y guarda el id de su cuenta
-- de Google ("sub" del token), que no cambia aunque cambie el email.
alter table users alter column password_hash drop not null;
alter table users add column google_id varchar(255);
alter table users add constraint uk_users_google_id unique (google_id);
