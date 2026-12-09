-- Tablas del MVP, tal como las dejó Hibernate hasta la Fase 7.
-- Desde acá cada cambio del modelo lleva su propia migración (V2__..., V3__...).

create table users (
    id            uuid         not null primary key,
    name          varchar(100) not null,
    email         varchar(254) not null unique,
    password_hash varchar(100) not null,
    created_at    timestamp(6) with time zone not null
);

create table exercises (
    id               uuid         not null primary key,
    owner_id         uuid         not null references users (id),
    title            varchar(150) not null,
    search_title     varchar(150) not null,
    sport            varchar(20)  not null check (sport in ('FIELD', 'ROLLER')),
    objective        varchar(20)  check (objective in ('PASSING', 'RECEIVING', 'DRIBBLING', 'FINISHING', 'PRESSING',
                                                       'DEFENDING', 'TACTICS', 'GOALKEEPING', 'WARM_UP')),
    category         varchar(20)  check (category in ('SCHOOL', 'U12', 'U14', 'U16', 'U19', 'FIRST_TEAM', 'VETERANS')),
    duration_minutes integer,
    description      varchar(2000),
    animation        jsonb        not null,
    thumbnail        text,
    created_at       timestamp(6) with time zone not null,
    updated_at       timestamp(6) with time zone not null
);

create index idx_exercises_owner_updated on exercises (owner_id, updated_at);

create table training_sessions (
    id         uuid         not null primary key,
    owner_id   uuid         not null references users (id),
    title      varchar(150) not null,
    date       date,
    sport      varchar(20)  check (sport in ('FIELD', 'ROLLER')),
    category   varchar(20)  check (category in ('SCHOOL', 'U12', 'U14', 'U16', 'U19', 'FIRST_TEAM', 'VETERANS')),
    created_at timestamp(6) with time zone not null,
    updated_at timestamp(6) with time zone not null
);

-- Al borrar una sesión o un ejercicio, la base borra sola sus apariciones.
create table training_session_items (
    id          uuid    not null primary key,
    session_id  uuid    not null references training_sessions (id) on delete cascade,
    exercise_id uuid    not null references exercises (id) on delete cascade,
    position    integer not null
);
