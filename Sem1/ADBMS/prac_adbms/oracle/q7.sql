-- Q7) idx_emp_name : compare a query's plan before and after indexing a sample table of 1,00,000 rows

set linesize 200;
set pagesize 100;

-- ignore error on first run
drop table employees;

create table employees (
    emp_id   number primary key,
    emp_name varchar2(50),
    salary   number
);

-- 1,00,000 rows so the difference is easy to see
insert into employees
select level, 'Employee_' || level, 30000 + level
from dual
connect by level <= 100000;
commit;

exec dbms_stats.gather_table_stats(user, 'EMPLOYEES');

-- BEFORE indexing: TABLE ACCESS FULL (checks every row)
explain plan for
select * from employees where emp_name = 'Employee_50000';

select * from table(dbms_xplan.display);

create index idx_emp_name on employees(emp_name);

-- AFTER indexing: INDEX RANGE SCAN (goes straight to the row)
explain plan for
select * from employees where emp_name = 'Employee_50000';

select * from table(dbms_xplan.display);

-- Result (cost numbers change a little on every machine):
--   Before index : TABLE ACCESS FULL                         Cost = 136
--   After index  : INDEX RANGE SCAN (IDX_EMP_NAME)
--                  + TABLE ACCESS BY INDEX ROWID BATCHED      Cost = 2
--   Compare the Cost column of both plans.
--
-- EXPLAIN PLAN shows the optimizer's estimate without running the query.
-- PostgreSQL's EXPLAIN ANALYZE also runs it and prints the real time; in
-- SQL*Plus, run "set timing on" and then the SELECT to see elapsed time.
