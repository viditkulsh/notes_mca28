-- Q8) copy_first_five : stored procedure that selects the first five records of staff and copies them into staff_copy

set serveroutput on;

-- ignore errors on first run
drop table staff_copy;
drop table staff;

create table staff (
    emp_id   number primary key,
    emp_name varchar2(50),
    salary   number
);

insert into staff values (1, 'Michael Scott',  80000);
insert into staff values (2, 'Dwight Schrute', 60000);
insert into staff values (3, 'Jim Halpert',    55000);
insert into staff values (4, 'Pam Beesly',     40000);
insert into staff values (5, 'Angela Martin',  45000);
insert into staff values (6, 'Kevin Malone',   42000);
insert into staff values (7, 'Oscar Martinez', 50000);
insert into staff values (8, 'Creed Bratton',  38000);
commit;

-- Second table with the same columns (empty)
create table staff_copy (
    emp_id   number primary key,
    emp_name varchar2(50),
    salary   number
);

create or replace procedure copy_first_five as
begin
    delete from staff_copy;              -- clear old copies first

    insert into staff_copy
    select * from staff
    order by emp_id
    fetch first 5 rows only;             -- PostgreSQL: LIMIT 5 (needs Oracle 12c or later)

    dbms_output.put_line(sql%rowcount || ' records copied');
end;
/

exec copy_first_five;

-- emp_id 1 to 5
select * from staff_copy order by emp_id;

-- Before Oracle 12c, sort first and then take ROWNUM <= 5:
--   insert into staff_copy
--   select * from (select * from staff order by emp_id) where rownum <= 5;
