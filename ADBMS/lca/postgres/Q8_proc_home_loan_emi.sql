-- Q8) PROC_COMPUTE_EMI : EMI with INOUT rate and OUT emi on HOME_LOANS

drop table if exists HOME_LOANS;

create table HOME_LOANS (
    loan_id       int primary key,
    principal     numeric(12,2),
    tenure_months int
);

insert into HOME_LOANS values (1, 2500000, 240);
insert into HOME_LOANS values (2, 1000000, 120);
insert into HOME_LOANS values (3, 500000, 0);      -- tenure 0 -> division by zero

create or replace procedure PROC_COMPUTE_EMI(
    p_loan_id           int,
    inout p_interest_rate numeric,
    out   p_monthly_emi   numeric
)
language plpgsql
as $$
declare
    v_principal numeric;
    v_months    int;
    r           numeric;      -- monthly rate
begin
    -- "strict" makes it raise no_data_found like Oracle
    select principal, tenure_months into strict v_principal, v_months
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
        raise notice 'Loan % not found', p_loan_id;
        p_monthly_emi := null;
    when division_by_zero then
        raise notice 'Loan % has 0 tenure, EMI cannot be calculated', p_loan_id;
        p_monthly_emi := null;
end;
$$;

-- pass null for the OUT parameter; result shows the new rate and EMI
call PROC_COMPUTE_EMI(1, 6.5, null);    -- rate 6.5 -> 7.5
call PROC_COMPUTE_EMI(2, 9, null);
call PROC_COMPUTE_EMI(99, 8, null);     -- no_data_found
call PROC_COMPUTE_EMI(3, 8, null);      -- division_by_zero
