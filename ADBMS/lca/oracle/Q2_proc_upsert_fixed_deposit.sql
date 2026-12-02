-- Q2) PROC_UPSERT_FIXED_DEPOSIT : new FD or top-up of an existing FD

set serveroutput on;

-- ignore error on first run
drop table FIXED_DEPOSITS;

create table FIXED_DEPOSITS (
    fd_id        number primary key,
    cust_id      number,
    principal    number(12,2),
    rate         number(5,2),
    maturity_amt number(12,2),
    status       varchar2(10)
);

create or replace procedure PROC_UPSERT_FIXED_DEPOSIT (
    p_fd_id     number,
    p_cust_id   number,
    p_principal number,
    p_rate      number
) as
    v_count     number;
    v_principal number;
    v_maturity  number;
begin
    select count(*) into v_count from FIXED_DEPOSITS where fd_id = p_fd_id;

    if v_count = 0 then
        -- FD not found -> insert
        v_maturity := round(p_principal * (1 + p_rate / 100), 2);

        insert into FIXED_DEPOSITS
        values (p_fd_id, p_cust_id, p_principal, p_rate, v_maturity, 'ACTIVE');

        dbms_output.put_line('FD ' || p_fd_id || ' created -> maturity: ' || v_maturity);
    else
        -- FD found -> add principal and recalculate maturity
        update FIXED_DEPOSITS
        set principal    = principal + p_principal,
            rate         = p_rate,
            maturity_amt = (principal + p_principal) * (1 + p_rate / 100)
        where fd_id = p_fd_id
        returning principal, maturity_amt into v_principal, v_maturity;

        dbms_output.put_line('FD ' || p_fd_id || ' updated -> principal: ' || v_principal
                             || ', maturity: ' || v_maturity);
    end if;
end;
/

-- insert
exec PROC_UPSERT_FIXED_DEPOSIT(101, 1, 50000, 7);
-- insert
exec PROC_UPSERT_FIXED_DEPOSIT(102, 2, 100000, 6.5);
-- update (top-up)
exec PROC_UPSERT_FIXED_DEPOSIT(101, 1, 25000, 7);

select * from FIXED_DEPOSITS;
