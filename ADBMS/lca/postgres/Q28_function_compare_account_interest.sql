-- Q28) FN_COMPARE_ACCOUNT_YIELD : which of two accounts earns more yearly interest

drop table if exists SAVINGS_PORTFOLIO;

create table SAVINGS_PORTFOLIO (
    acc_no        int primary key,
    holder_name   varchar(50),
    balance       numeric(12,2),
    interest_rate numeric(5,2)
);

insert into SAVINGS_PORTFOLIO values (101, 'Rahul Sharma', 500000, 3.5);   -- 17500 / year
insert into SAVINGS_PORTFOLIO values (102, 'Priya Patil',  300000, 6);     -- 18000 / year
insert into SAVINGS_PORTFOLIO values (103, 'Amit Joshi',   600000, 3);     -- 18000 / year

create or replace function FN_COMPARE_ACCOUNT_YIELD(p_acc1 int, p_acc2 int)
returns varchar
language plpgsql
as $$
declare
    v_bal1  numeric;
    v_rate1 numeric;
    v_bal2  numeric;
    v_rate2 numeric;
    v_int1  numeric;
    v_int2  numeric;
begin
    select balance, interest_rate into strict v_bal1, v_rate1 from SAVINGS_PORTFOLIO where acc_no = p_acc1;
    select balance, interest_rate into strict v_bal2, v_rate2 from SAVINGS_PORTFOLIO where acc_no = p_acc2;

    -- annual interest = balance * rate / 100
    v_int1 := round(v_bal1 * v_rate1 / 100, 2);
    v_int2 := round(v_bal2 * v_rate2 / 100, 2);

    if v_int1 > v_int2 then
        return 'Account ' || p_acc1 || ' yields more by Rs. ' || (v_int1 - v_int2);
    elsif v_int2 > v_int1 then
        return 'Account ' || p_acc2 || ' yields more by Rs. ' || (v_int2 - v_int1);
    else
        return 'Tie: both accounts earn Rs. ' || v_int1;
    end if;
exception
    when no_data_found then
        return 'Account not found';
end;
$$;

select FN_COMPARE_ACCOUNT_YIELD(101, 102) as result;   -- 102 more by 500
select FN_COMPARE_ACCOUNT_YIELD(102, 103) as result;   -- tie
select FN_COMPARE_ACCOUNT_YIELD(101, 999) as result;   -- not found
