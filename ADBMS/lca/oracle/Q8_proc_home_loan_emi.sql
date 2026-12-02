-- Q8) PROC_COMPUTE_EMI : EMI with IN OUT rate and OUT emi on HOME_LOANS

set serveroutput on;

-- ignore error on first run
drop table HOME_LOANS;

create table HOME_LOANS (
    loan_id       number primary key,
    principal     number(12,2),
    tenure_months number
);

insert into HOME_LOANS values (1, 2500000, 240);
insert into HOME_LOANS values (2, 1000000, 120);
-- tenure 0 -> ZERO_DIVIDE
insert into HOME_LOANS values (3, 500000, 0);

create or replace procedure PROC_COMPUTE_EMI (
    p_loan_id       in     number,
    p_interest_rate in out number,
    p_monthly_emi   out    number
) as
    v_principal number;
    v_months    number;
    r           number;      -- monthly rate
begin
    select principal, tenure_months into v_principal, v_months
    from HOME_LOANS where loan_id = p_loan_id;

    if p_interest_rate < 7.5 then
        p_interest_rate := 7.5;          -- floor rate
    end if;

    r := p_interest_rate / 12 / 100;

    -- EMI = P * r * (1+r)^n / ((1+r)^n - 1)
    p_monthly_emi := round(v_principal * r * power(1 + r, v_months)
                           / (power(1 + r, v_months) - 1), 2);
exception
    when no_data_found then
        dbms_output.put_line('Loan ' || p_loan_id || ' not found');
        p_monthly_emi := null;
    when zero_divide then
        dbms_output.put_line('Loan ' || p_loan_id || ' has 0 tenure, EMI cannot be calculated');
        p_monthly_emi := null;
end;
/

declare
    v_rate number;
    v_emi  number;
begin
    v_rate := 6.5;                          -- below 7.5 -> becomes 7.5
    PROC_COMPUTE_EMI(1, v_rate, v_emi);
    dbms_output.put_line('Loan 1 -> rate: ' || v_rate || '%, EMI: ' || v_emi);

    v_rate := 9;
    PROC_COMPUTE_EMI(2, v_rate, v_emi);
    dbms_output.put_line('Loan 2 -> rate: ' || v_rate || '%, EMI: ' || v_emi);

    v_rate := 8;
    PROC_COMPUTE_EMI(99, v_rate, v_emi);    -- NO_DATA_FOUND

    v_rate := 8;
    PROC_COMPUTE_EMI(3, v_rate, v_emi);     -- ZERO_DIVIDE
end;
/
