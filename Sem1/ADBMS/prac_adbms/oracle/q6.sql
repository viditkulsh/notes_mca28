-- Q6) idx_stud_marks : create an index and measure the performance of a query on students

set linesize 200;
set pagesize 100;

-- ignore error on first run
drop table students;

create table students (
    stud_id    number generated always as identity primary key,   -- like serial
    name       varchar2(100),
    department varchar2(50),
    city       varchar2(50),
    marks      number
);

-- 100 test rows. Oracle has no generate_series: CONNECT BY LEVEL <= 100 gives 1..100.
insert into students (name, department, city, marks)
select 'student' || level,
       case mod(level, 3) when 0 then 'MCA'   when 1 then 'MBA'    else 'Mtech' end,
       case mod(level, 3) when 0 then 'Delhi' when 1 then 'Mumbai' else 'Pune'  end,
       round(dbms_random.value(0, 100))
from dual
connect by level <= 100;
commit;

-- a sample of the generated data
select * from students fetch first 5 rows only;

exec dbms_stats.gather_table_stats(user, 'STUDENTS');

-- 1) BEFORE index : note the operation and the Cost column
explain plan for
select * from students where marks > 90;

select * from table(dbms_xplan.display);

-- 2) create the index
create index idx_stud_marks on students(marks);

-- 3) AFTER index
explain plan for
select * from students where marks > 90;

select * from table(dbms_xplan.display);

-- Result (cost numbers change a little on every machine, and marks are random):
--   Before index : TABLE ACCESS FULL                         Cost = 3
--   After index  : INDEX RANGE SCAN (IDX_STUD_MARKS)
--                  + TABLE ACCESS BY INDEX ROWID BATCHED      Cost = 2
--   With only 100 rows the gain is small; Q7 shows the same thing on 1,00,000 rows.
