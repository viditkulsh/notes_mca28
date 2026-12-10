-- Q1) TRG_BANK_ACC_DUP : stop duplicate PAN / mobile in BANK_CUSTOMERS

-- ignore error on first run
drop table BANK_CUSTOMERS;

create table BANK_CUSTOMERS (
    cust_id     number primary key,
    pan_no      varchar2(15),
    mobile_no   varchar2(15),
    full_name   varchar2(50),
    branch_code varchar2(10)
);

create or replace trigger TRG_BANK_ACC_DUP
before insert on BANK_CUSTOMERS
for each row
declare
    v_count number;
begin
    -- PAN compared without spaces and in upper case
    select count(*) into v_count
    from BANK_CUSTOMERS
    where upper(replace(pan_no, ' ', '')) = upper(replace(:new.pan_no, ' ', ''))
       or mobile_no = :new.mobile_no;

    if v_count > 0 then
        raise_application_error(-20101, 'PAN or Mobile already registered');
    end if;
end;
/

-- valid inserts
insert into BANK_CUSTOMERS values (1, 'ABCDE1234F', '9876543210', 'Rahul Sharma', 'PUN01');
insert into BANK_CUSTOMERS values (2, 'PQRSX5678K', '9123456780', 'Priya Patil',  'MUM02');

-- invalid : same PAN written in lower case with spaces
insert into BANK_CUSTOMERS values (3, 'abcde 1234 f', '9000000001', 'Amit Joshi', 'PUN01');

-- invalid : same mobile number
insert into BANK_CUSTOMERS values (4, 'LMNOP4321Z', '9876543210', 'Sneha Kulkarni', 'NAG03');

select * from BANK_CUSTOMERS;
