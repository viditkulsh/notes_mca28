-- Q3) TRG_VENDOR_GST_GUARD : stop duplicate GSTIN / email in SELLER_ACCOUNTS

-- ignore error on first run
drop table SELLER_ACCOUNTS;

create table SELLER_ACCOUNTS (
    seller_id     number primary key,
    gstin         varchar2(15),
    store_name    varchar2(50),
    support_email varchar2(50),
    city          varchar2(30)
);

create or replace trigger TRG_VENDOR_GST_GUARD
before insert on SELLER_ACCOUNTS
for each row
declare
    v_count number;
begin
    -- check GSTIN
    select count(*) into v_count from SELLER_ACCOUNTS where gstin = :new.gstin;

    if v_count > 0 then
        raise_application_error(-20102, 'Duplicate GSTIN: ' || :new.gstin);
    end if;

    -- check email (case ignored)
    select count(*) into v_count from SELLER_ACCOUNTS
    where lower(support_email) = lower(:new.support_email);

    if v_count > 0 then
        raise_application_error(-20102, 'Duplicate support email: ' || :new.support_email);
    end if;
end;
/

-- valid inserts
insert into SELLER_ACCOUNTS values (1, '27AABCU9603R1ZM', 'Pune Electronics', 'help@puneelec.com', 'Pune');
insert into SELLER_ACCOUNTS values (2, '29AAGCB7383J1Z4', 'Blr Books',        'care@blrbooks.in',  'Bengaluru');

-- invalid : same GSTIN
insert into SELLER_ACCOUNTS values (3, '27AABCU9603R1ZM', 'Pune Gadgets', 'info@punegadgets.com', 'Pune');

-- invalid : same email in different case
insert into SELLER_ACCOUNTS values (4, '07AAACR5055K1Z1', 'Delhi Books', 'CARE@BLRBOOKS.IN', 'Delhi');

select * from SELLER_ACCOUNTS;
