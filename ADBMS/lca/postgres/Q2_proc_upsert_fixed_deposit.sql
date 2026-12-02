-- Q2) PROC_UPSERT_FIXED_DEPOSIT : new FD or top-up of an existing FD

drop table if exists FIXED_DEPOSITS;

create table FIXED_DEPOSITS (
    fd_id        int primary key,
    cust_id      int,
    principal    numeric(12,2),
    rate         numeric(5,2),
    maturity_amt numeric(12,2),
    status       varchar(10)
);

create or replace procedure PROC_UPSERT_FIXED_DEPOSIT(
    p_fd_id     int,
    p_cust_id   int,
    p_principal numeric,
    p_rate      numeric
)
language plpgsql
as $$
declare
    v_principal numeric;
    v_maturity  numeric;
begin
    if not exists (select 1 from FIXED_DEPOSITS where fd_id = p_fd_id) then
        -- FD not found -> insert
        v_maturity := round(p_principal * (1 + p_rate / 100), 2);

        insert into FIXED_DEPOSITS
        values (p_fd_id, p_cust_id, p_principal, p_rate, v_maturity, 'ACTIVE');

        raise notice 'FD % created -> maturity: %', p_fd_id, v_maturity;
    else
        -- FD found -> add principal and recalculate maturity
        update FIXED_DEPOSITS
        set principal    = principal + p_principal,
            rate         = p_rate,
            maturity_amt = (principal + p_principal) * (1 + p_rate / 100)
        where fd_id = p_fd_id
        returning principal, maturity_amt into v_principal, v_maturity;

        raise notice 'FD % updated -> principal: %, maturity: %', p_fd_id, v_principal, v_maturity;
    end if;
end;
$$;

call PROC_UPSERT_FIXED_DEPOSIT(101, 1, 50000, 7);       -- insert
call PROC_UPSERT_FIXED_DEPOSIT(102, 2, 100000, 6.5);    -- insert
call PROC_UPSERT_FIXED_DEPOSIT(101, 1, 25000, 7);       -- update (top-up)

select * from FIXED_DEPOSITS;
