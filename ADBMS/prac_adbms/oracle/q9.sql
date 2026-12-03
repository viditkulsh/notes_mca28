-- Q9) higher_salaried : function that prints the people earning more than the employee whose emp_id and name are given

set serveroutput on;

-- ignore error on first run
drop table emp;

create table emp (
    emp_id   number primary key,
    emp_name varchar2(50),
    salary   number
);

insert into emp values (1, 'Harvey Specter',  150000);
insert into emp values (2, 'Mike Ross',        70000);
insert into emp values (3, 'Louis Litt',      120000);
insert into emp values (4, 'Donna Paulsen',    90000);
insert into emp values (5, 'Rachel Zane',      65000);
insert into emp values (6, 'Jessica Pearson', 200000);
commit;

-- An Oracle function must RETURN a value (there is no "returns void"),
-- so this one prints the names and returns how many people it printed.
create or replace function higher_salaried (
    p_id   in number,
    p_name in varchar2
) return number
as
    v_salary number;
    v_count  number := 0;
begin
    -- salary of the given employee
    select salary into v_salary
    from emp
    where emp_id = p_id and emp_name = p_name;

    -- print everyone who earns more
    for r in (select emp_name, salary from emp where salary > v_salary order by salary desc) loop
        dbms_output.put_line(r.emp_name || ' earns ' || r.salary);
        v_count := v_count + 1;
    end loop;

    return v_count;
exception
    when no_data_found then              -- SELECT INTO found no such employee
        dbms_output.put_line('Employee not found');
        return 0;
end;
/

-- Call it from a PL/SQL block so the printed lines always show
declare
    v_n number;
begin
    v_n := higher_salaried(2, 'Mike Ross');      -- prints 4 people
    dbms_output.put_line(v_n || ' people earn more than Mike Ross');

    v_n := higher_salaried(1, 'Mike Ross');      -- Employee not found
end;
/

-- It also works inside a SELECT, because it only reads data
select higher_salaried(5, 'Rachel Zane') as earn_more from dual;
