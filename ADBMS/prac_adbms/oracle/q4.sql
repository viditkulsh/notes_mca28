-- Q4) trg_check_score : DML trigger that raises an error when score breaks the 0-100 check

-- ignore error on first run
drop table marks;

create table marks (
    stud_id   number primary key,
    stud_name varchar2(50),
    score     number
);

-- BEFORE INSERT OR UPDATE: the rule must hold however the value arrives
create or replace trigger trg_check_score
before insert or update on marks
for each row
begin
    -- "> 100", not ">= 100": 0 and 100 are both valid
    if :new.score < 0 or :new.score > 100 then
        raise_application_error(-20002, 'Score must be between 0 and 100, given ' || :new.score);
    end if;
end;
/

-- allowed (100 is the boundary, still valid)
insert into marks values (1, 'Sheldon Cooper',     100);
insert into marks values (2, 'Leonard Hofstadter',  85);

-- rejected: score above 100 -> ORA-20002
insert into marks values (3, 'Howard Wolowitz',    120);

-- rejected: the trigger also fires on UPDATE
update marks set score = -5 where stud_id = 2;

select * from marks order by stud_id;

-- The same rule as a constraint (the production answer):
--   alter table marks add constraint ck_marks_score check (score between 0 and 100);
