-- Q19) TRG_ROUTE_DEL_GUARD : block deleting more than 2 routes at once

drop table if exists ACTIVE_ROUTES;

create table ACTIVE_ROUTES (
    route_id     int primary key,
    origin       varchar(30),
    destination  varchar(30),
    active_buses int
);

insert into ACTIVE_ROUTES values (1, 'Pune',   'Mumbai',     12);
insert into ACTIVE_ROUTES values (2, 'Pune',   'Nashik',     6);
insert into ACTIVE_ROUTES values (3, 'Pune',   'Kolhapur',   4);
insert into ACTIVE_ROUTES values (4, 'Mumbai', 'Goa',        8);
insert into ACTIVE_ROUTES values (5, 'Nagpur', 'Aurangabad', 3);

create or replace function fn_route_del_guard()
returns trigger
language plpgsql
as $$
declare
    v_count int;
begin
    select count(*) into v_count from deleted_rows;

    if v_count > 2 then
        raise exception '-20123: Cannot delete more than 2 routes in one statement';
    end if;

    return null;
end;
$$;

create trigger TRG_ROUTE_DEL_GUARD
after delete on ACTIVE_ROUTES
referencing old table as deleted_rows
for each statement
execute function fn_route_del_guard();

-- single-row delete : allowed
delete from ACTIVE_ROUTES where route_id = 5;

-- multi-row delete (3 Pune routes) : blocked
delete from ACTIVE_ROUTES where origin = 'Pune';

select * from ACTIVE_ROUTES;
