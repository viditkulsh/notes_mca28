-- Q19) TRG_ROUTE_DEL_GUARD : block deleting more than 2 routes at once

-- ignore error on first run
drop table ACTIVE_ROUTES;

create table ACTIVE_ROUTES (
    route_id     number primary key,
    origin       varchar2(30),
    destination  varchar2(30),
    active_buses number
);

insert into ACTIVE_ROUTES values (1, 'Pune',   'Mumbai',     12);
insert into ACTIVE_ROUTES values (2, 'Pune',   'Nashik',     6);
insert into ACTIVE_ROUTES values (3, 'Pune',   'Kolhapur',   4);
insert into ACTIVE_ROUTES values (4, 'Mumbai', 'Goa',        8);
insert into ACTIVE_ROUTES values (5, 'Nagpur', 'Aurangabad', 3);
commit;

create or replace trigger TRG_ROUTE_DEL_GUARD
for delete on ACTIVE_ROUTES
compound trigger

    v_count number := 0;

    before each row is
    begin
        v_count := v_count + 1;
    end before each row;

    after statement is
    begin
        if v_count > 2 then
            raise_application_error(-20123, 'Cannot delete more than 2 routes in one statement');
        end if;
    end after statement;

end TRG_ROUTE_DEL_GUARD;
/

-- single-row delete : allowed
delete from ACTIVE_ROUTES where route_id = 5;

-- multi-row delete (3 Pune routes) : blocked
delete from ACTIVE_ROUTES where origin = 'Pune';

select * from ACTIVE_ROUTES;
