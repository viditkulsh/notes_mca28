-- Q28) FN_COMPARE_ACCOUNT_YIELD : which of two accounts earns more yearly interest

-- ignore error on first run
drop table SAVINGS_PORTFOLIO;

create table SAVINGS_PORTFOLIO (
    acc_no        number primary key,
    holder_name   varchar2(50),
    balance       number(12,2),
    interest_rate number(5,2)
);

-- 17500 / year
insert into SAVINGS_PORTFOLIO values (101, 'Rahul Sharma', 500000, 3.5);
-- 18000 / year
insert into SAVINGS_PORTFOLIO values (102, 'Priya Patil',  300000, 6);
-- 18000 / year
insert into SAVINGS_PORTFOLIO values (103, 'Amit Joshi',   600000, 3);
commit;

create or replace function FN_COMPARE_ACCOUNT_YIELD (
    p_acc1 in number,
    p_acc2 in number
) return varchar2
as
    v_bal1  number;
    v_rate1 number;
    v_bal2  number;
    v_rate2 number;
    v_int1  number;
    v_int2  number;
begin
    select balance, interest_rate into v_bal1, v_rate1 from SAVINGS_PORTFOLIO where acc_no = p_acc1;
    select balance, interest_rate into v_bal2, v_rate2 from SAVINGS_PORTFOLIO where acc_no = p_acc2;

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
/

-- 102 more by 500
select FN_COMPARE_ACCOUNT_YIELD(101, 102) as result from dual;
-- tie
select FN_COMPARE_ACCOUNT_YIELD(102, 103) as result from dual;
-- not found
select FN_COMPARE_ACCOUNT_YIELD(101, 999) as result from dual;
