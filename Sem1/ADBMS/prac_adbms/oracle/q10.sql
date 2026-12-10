-- Q10) copy_name_part : function that selects a part of a name (first, middle or surname) and copies it into another table's column

set serveroutput on;

-- ignore errors on first run
drop table name_part;
drop table person;

create table person (
    id        number primary key,
    full_name varchar2(100)
);

insert into person values (1, 'Rahul Kumar Sharma');
insert into person values (2, 'Priya Anil Patil');
insert into person values (3, 'Amit Suresh Joshi');
insert into person values (4, 'Sneha Ravi Kulkarni');
commit;

-- Second table: the selected part goes into the "part" column
create table name_part (
    id   number,
    part varchar2(50)
);

-- p_pos: 1 = first name, 2 = middle name, 3 = surname
-- Oracle has no split_part, so the part is cut out with INSTR + SUBSTR:
--   instr(s, ' ')        -> position of the 1st space
--   instr(s, ' ', 1, 2)  -> position of the 2nd space
--   instr(s, ' ', -1)    -> position of the last space (searches from the end)
create or replace function copy_name_part (p_pos in number)
return number
as
    v_rows number;
begin
    delete from name_part;               -- clear old copies first

    insert into name_part (id, part)
    select id,
           case p_pos
               when 1 then substr(full_name, 1, instr(full_name, ' ') - 1)
               when 2 then substr(full_name, instr(full_name, ' ') + 1,
                                  instr(full_name, ' ', 1, 2) - instr(full_name, ' ') - 1)
               when 3 then substr(full_name, instr(full_name, ' ', -1) + 1)
           end
    from person;

    v_rows := sql%rowcount;
    return v_rows;                       -- a function must return something
end;
/

-- A function that changes data cannot be used in a SELECT (ORA-14551),
-- so it is called from a PL/SQL block.
declare
    v_rows number;
begin
    v_rows := copy_name_part(3);         -- copy surnames
    dbms_output.put_line(v_rows || ' surnames copied');
end;
/

select * from name_part order by id;

declare
    v_rows number;
begin
    v_rows := copy_name_part(1);         -- copy first names
    dbms_output.put_line(v_rows || ' first names copied');
end;
/

select * from name_part order by id;

-- One-line alternative, same as PostgreSQL's split_part(full_name, ' ', p_pos):
--   regexp_substr(full_name, '[^ ]+', 1, p_pos)
