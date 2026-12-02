-- Q21) TRG_GUEST_HIST_PROTECT : block deleting more than 4 guest stays at once

drop table if exists GUEST_STAYS;

create table GUEST_STAYS (
    stay_id       int primary key,
    guest_name    varchar(50),
    room_no       int,
    checkout_date date
);

insert into GUEST_STAYS values (1, 'Rahul Sharma',   101, date '2026-11-01');
insert into GUEST_STAYS values (2, 'Priya Patil',    102, date '2026-11-03');
insert into GUEST_STAYS values (3, 'Amit Joshi',     201, date '2026-11-05');
insert into GUEST_STAYS values (4, 'Sneha Kulkarni', 202, date '2026-11-08');
insert into GUEST_STAYS values (5, 'Kabir Mehta',    301, date '2026-11-10');
insert into GUEST_STAYS values (6, 'Ananya Rao',     302, date '2026-11-25');
insert into GUEST_STAYS values (7, 'Vikram Desai',   401, date '2026-11-28');

create or replace function fn_guest_hist_protect()
returns trigger
language plpgsql
as $$
declare
    v_count int;
begin
    select count(*) into v_count from deleted_rows;

    if v_count > 4 then
        raise exception '-20124: Cannot delete more than 4 guest stay records at once';
    end if;

    return null;
end;
$$;

create trigger TRG_GUEST_HIST_PROTECT
after delete on GUEST_STAYS
referencing old table as deleted_rows
for each statement
execute function fn_guest_hist_protect();

-- allowed : 1 row
delete from GUEST_STAYS where stay_id = 7;

-- blocked : 5 rows (checkout before 15-Nov)
delete from GUEST_STAYS where checkout_date < date '2026-11-15';

-- allowed : 3 rows
delete from GUEST_STAYS where room_no between 101 and 201;

select * from GUEST_STAYS;
