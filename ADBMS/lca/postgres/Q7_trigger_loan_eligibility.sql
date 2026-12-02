-- Q7) TRG_LOAN_ELIGIBILITY : lending policy check on LOAN_APPLICATIONS

drop table if exists LOAN_APPLICATIONS;

create table LOAN_APPLICATIONS (
    app_id         int primary key,
    applicant_name varchar(50),
    credit_score   int,
    loan_amt       numeric(12,2),
    tenure_yrs     int
);

create or replace function fn_loan_eligibility()
returns trigger
language plpgsql
as $$
begin
    if new.credit_score < 650 and new.loan_amt > 200000 then
        raise exception '-20111: Credit score below 650 cannot apply for loan above 200000';
    end if;

    if new.tenure_yrs < 1 or new.tenure_yrs > 20 then
        raise exception '-20111: Tenure must be between 1 and 20 years';
    end if;

    return new;
end;
$$;

create trigger TRG_LOAN_ELIGIBILITY
before insert or update on LOAN_APPLICATIONS
for each row
execute function fn_loan_eligibility();

-- valid
insert into LOAN_APPLICATIONS values (1, 'Rahul Sharma', 720, 500000, 15);
insert into LOAN_APPLICATIONS values (2, 'Priya Patil',  600, 150000, 5);   -- low score, small loan

-- invalid : low score + big loan
insert into LOAN_APPLICATIONS values (3, 'Amit Joshi', 620, 300000, 10);

-- invalid : tenure 25 years
insert into LOAN_APPLICATIONS values (4, 'Sneha Kulkarni', 780, 400000, 25);

-- invalid update : Priya (score 600) asks for 250000
update LOAN_APPLICATIONS set loan_amt = 250000 where app_id = 2;

select * from LOAN_APPLICATIONS;
