-- Q1) insert_stud / update_stud : stored procedures for inserting and updating rows of student

set serveroutput on;

-- ignore error on first run
drop table student;

create table student (
    stud_id   number primary key,
    stud_name varchar2(50),
    course    varchar2(50),
    marks     number
);

-- Procedure 1: insert a student
-- Parameter types have no size in Oracle: varchar2, not varchar2(50).
create or replace procedure insert_stud (
    p_stud_id   in number,
    p_stud_name in varchar2,
    p_course    in varchar2,
    p_marks     in number
) as
begin
    insert into student (stud_id, stud_name, course, marks)
    values (p_stud_id, p_stud_name, p_course, p_marks);

    dbms_output.put_line('Inserted student ' || p_stud_id);
end;
/

-- Procedure 2: update a student
create or replace procedure update_stud (
    p_stud_id in number,       -- which row (the key)
    p_course  in varchar2,     -- what changes
    p_marks   in number
) as
begin
    update student
    set course = p_course,
        marks  = p_marks
    where stud_id = p_stud_id;

    dbms_output.put_line(sql%rowcount || ' row(s) updated');
end;
/

-- exec is short for begin ... end; (PostgreSQL uses CALL)
exec insert_stud(1, 'Jake Peralta', 'MCA', 78);
exec insert_stud(2, 'Amy Santiago', 'MCA', 98);
exec insert_stud(3, 'Rosa Diaz',    'MBA', 85);

exec update_stud(1, 'MCA', 88);

select * from student order by stud_id;
