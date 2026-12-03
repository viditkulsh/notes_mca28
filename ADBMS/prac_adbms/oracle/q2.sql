-- Q2) update_salary / update_dept : procedures that accept the new values as parameters and update employee

set serveroutput on;

-- ignore error on first run
drop table employee;

create table employee (
    emp_id   number primary key,
    emp_name varchar2(50),
    dept     varchar2(50),
    salary   number
);

insert into employee values (1, 'Ted Mosby',         'Architect', 50000);
insert into employee values (2, 'Marshall Eriksen',  'Legal',     60000);
insert into employee values (3, 'Barney Stinson',    'Please',    90000);
insert into employee values (4, 'Robin Scherbatsky', 'News',      55000);
commit;

-- Parameter in the WHERE on the primary key -> changes ONE row
create or replace procedure update_salary (
    p_emp_id in number,
    p_salary in number
) as
begin
    update employee
    set salary = p_salary
    where emp_id = p_emp_id;

    if sql%rowcount = 0 then
        dbms_output.put_line('No employee with id ' || p_emp_id);
    else
        dbms_output.put_line('Salary of employee ' || p_emp_id || ' set to ' || p_salary);
    end if;
end;
/

-- Parameter in the WHERE on a non-key column -> one CALL can change MANY rows
create or replace procedure update_dept (
    p_old_dept in varchar2,
    p_new_dept in varchar2
) as
begin
    update employee
    set dept = p_new_dept
    where dept = p_old_dept;

    dbms_output.put_line(sql%rowcount || ' employee(s) moved from ' || p_old_dept || ' to ' || p_new_dept);
end;
/

-- Ted: 50000 -> 65000
exec update_salary(1, 65000);

-- every 'Please' row -> 'Marketing'
exec update_dept('Please', 'Marketing');

-- no such employee: no error, 0 rows changed
exec update_salary(9, 10000);

select * from employee order by emp_id;

-- Why the p_ prefix: if a parameter were named emp_id, Oracle would read
-- "where emp_id = emp_id" as column = column, which is true for every row,
-- and the whole table would be updated without any error.
-- (PostgreSQL refuses it instead: "column reference emp_id is ambiguous".)
