-- Pedidos al asistente de IA de cada usuario por día, para el límite diario.
create table assistant_usage (
    user_id  uuid    not null references users (id) on delete cascade,
    day      date    not null,
    requests integer not null,
    primary key (user_id, day)
);
