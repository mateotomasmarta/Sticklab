-- Quién aceptó los términos y la política de privacidad, cuándo y qué versión.
-- Las cuentas que ya existían quedan sin aceptar: se les pide al entrar.
alter table users add column terms_accepted_at timestamp(6) with time zone;
alter table users add column terms_version varchar(20);
