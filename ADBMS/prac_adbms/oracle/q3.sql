-- Q3) trg_duplicate_email : DML trigger that raises an error on inserting a duplicate email into friends

-- ignore error on first run
drop table friends;

create table friends (
    id    number primary key,
    name  varchar2(50),
    email varchar2(50)
);

insert into friends values (1, 'Ross Geller',  'ross@friends.com');
insert into friends values (2, 'Rachel Green', 'rachel@friends.com');
commit;

-- In Oracle the code is written inside the trigger itself
-- (PostgreSQL needs a separate trigger function).
create or replace trigger trg_duplicate_email
before insert on friends
for each row
declare
    v_count number;
begin
    select count(*) into v_count
    from friends
    where email = :new.email;

    if v_count > 0 then
        raise_application_error(-20001, 'Duplicate email not allowed: ' || :new.email);
    end if;
end;
/

-- allowed
insert into friends values (3, 'Chandler Bing', 'chandler@friends.com');

-- rejected: email already present -> ORA-20001
insert into friends values (4, 'Joey Tribbiani', 'ross@friends.com');

select * from friends order by id;

-- Reading FRIENDS inside its own row trigger works here only because each
-- INSERT ... VALUES adds one row. An INSERT ... SELECT would fail with
-- ORA-04091 (table is mutating). PostgreSQL has no such restriction.
-- The production answer is a constraint:
--   alter table friends add constraint uq_friends_email unique (email);
