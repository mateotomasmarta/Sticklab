-- Más objetivos de ejercicio (técnicos, tácticos y juego reducido): se reemplaza la restricción de valores.
-- Se borra cualquier restricción sobre objective (en las bases creadas antes de Flyway el nombre puede variar).
do $$
declare
    name text;
begin
    for name in
        select conname from pg_constraint
        where conrelid = 'exercises'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%objective%'
    loop
        execute format('alter table exercises drop constraint %I', name);
    end loop;
end $$;

alter table exercises add constraint exercises_objective_check check (objective in (
    'PASSING', 'RECEIVING', 'DRIBBLING', 'BALL_CONTROL', 'ONE_ON_ONE', 'SHOOTING', 'FINISHING', 'TACKLING',
    'AERIAL', 'SKATING',
    'TACTICS', 'BUILD_UP', 'POSITIONAL_ATTACK', 'COUNTER_ATTACK', 'TRANSITIONS', 'OVERLOAD', 'PRESSING',
    'DEFENDING', 'PENALTY_CORNER', 'SET_PIECES',
    'GOALKEEPING', 'SMALL_SIDED', 'WARM_UP'));
