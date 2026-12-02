-- Q3) TRG_VENDOR_GST_GUARD : stop duplicate GSTIN / email in SELLER_ACCOUNTS

drop table if exists SELLER_ACCOUNTS;

create table SELLER_ACCOUNTS (
    seller_id     int primary key,
    gstin         varchar(15),
    store_name    varchar(50),
    support_email varchar(50),
    city          varchar(30)
);

create or replace function fn_vendor_gst_guard()
returns trigger
language plpgsql
as $$
begin
    -- check GSTIN
    if exists (select 1 from SELLER_ACCOUNTS where gstin = new.gstin) then
        raise exception '-20102: Duplicate GSTIN: %', new.gstin;
    end if;

    -- check email (case ignored)
    if exists (select 1 from SELLER_ACCOUNTS
               where lower(support_email) = lower(new.support_email)) then
        raise exception '-20102: Duplicate support email: %', new.support_email;
    end if;

    return new;
end;
$$;

create trigger TRG_VENDOR_GST_GUARD
before insert on SELLER_ACCOUNTS
for each row
execute function fn_vendor_gst_guard();

-- valid inserts
insert into SELLER_ACCOUNTS values (1, '27AABCU9603R1ZM', 'Pune Electronics', 'help@puneelec.com', 'Pune');
insert into SELLER_ACCOUNTS values (2, '29AAGCB7383J1Z4', 'Blr Books',        'care@blrbooks.in',  'Bengaluru');

-- invalid : same GSTIN
insert into SELLER_ACCOUNTS values (3, '27AABCU9603R1ZM', 'Pune Gadgets', 'info@punegadgets.com', 'Pune');

-- invalid : same email in different case
insert into SELLER_ACCOUNTS values (4, '07AAACR5055K1Z1', 'Delhi Books', 'CARE@BLRBOOKS.IN', 'Delhi');

select * from SELLER_ACCOUNTS;
