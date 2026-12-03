-- Q5) trg_delete_limit : DML trigger that raises an error when more than one row of waitress is deleted

-- ignore error on first run
drop table waitress;

create table waitress (
    id   number primary key,
    name varchar2(50),
    city varchar2(50)
);

insert into waitress values (1, 'Max Black',         'Brooklyn');
insert into waitress values (2, 'Caroline Channing', 'Brooklyn');
insert into waitress values (3, 'Han Lee',           'Brooklyn');
insert into waitress values (4, 'Oleg Golishevsky',  'Manhattan');
commit;

-- Oracle has no transition tables (PostgreSQL's REFERENCING OLD TABLE).
-- A COMPOUND trigger counts the rows in BEFORE EACH ROW and checks the
-- total once, in AFTER STATEMENT. v_count starts at 0 for every statement.
create or replace trigger trg_delete_limit
for delete on waitress
compound trigger

    v_count number := 0;

    before each row is
    begin
        v_count := v_count + 1;          -- one more row being deleted
    end before each row;

    after statement is
    begin
        if v_count > 1 then
            raise_application_error(-20003, 'Cannot delete more than 1 record at a time');
        end if;
    end after statement;

end trg_delete_limit;
/

-- allowed: deletes one row
delete from waitress where id = 4;

-- rejected: deletes three rows -> ORA-20003, the whole delete is rolled back
delete from waitress where city = 'Brooklyn';

-- all three Brooklyn rows are still there
select * from waitress order by id;

-- TRUNCATE is not a DELETE, so it does not fire this trigger.
