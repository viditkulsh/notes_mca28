-- Q24) PROC_ARCHIVE_VIP_CUSTOMERS : explicit cursor -> top 5 spenders into VIP_REWARDS_TIER

drop table if exists CUSTOMER_LIFETIME_VALUE;
drop table if exists VIP_REWARDS_TIER;

create table CUSTOMER_LIFETIME_VALUE (
    cust_id     int primary key,
    cust_name   varchar(50),
    total_spend numeric(12,2)
);

create table VIP_REWARDS_TIER (
    cust_id     int,
    cust_name   varchar(50),
    total_spend numeric(12,2)
);

insert into CUSTOMER_LIFETIME_VALUE values (1, 'Rahul Sharma',   185000);
insert into CUSTOMER_LIFETIME_VALUE values (2, 'Priya Patil',    420000);
insert into CUSTOMER_LIFETIME_VALUE values (3, 'Amit Joshi',      95000);
insert into CUSTOMER_LIFETIME_VALUE values (4, 'Sneha Kulkarni', 310000);
insert into CUSTOMER_LIFETIME_VALUE values (5, 'Kabir Mehta',    560000);
insert into CUSTOMER_LIFETIME_VALUE values (6, 'Ananya Rao',      72000);
insert into CUSTOMER_LIFETIME_VALUE values (7, 'Vikram Desai',   275000);
insert into CUSTOMER_LIFETIME_VALUE values (8, 'Neha Gupta',     150000);

create or replace procedure PROC_ARCHIVE_VIP_CUSTOMERS()
language plpgsql
as $$
declare
    c_cust cursor for
        select cust_id, cust_name, total_spend
        from CUSTOMER_LIFETIME_VALUE
        order by total_spend desc;

    v_cust  record;
    v_count int := 0;
begin
    open c_cust;

    loop
        fetch c_cust into v_cust;
        exit when not found or v_count = 5;      -- only top 5

        v_count := v_count + 1;

        insert into VIP_REWARDS_TIER
        values (v_cust.cust_id, v_cust.cust_name, v_cust.total_spend);

        raise notice 'ID: % | Name: % | Spend: %', v_cust.cust_id, v_cust.cust_name, v_cust.total_spend;
    end loop;

    close c_cust;
end;
$$;

call PROC_ARCHIVE_VIP_CUSTOMERS();

select * from VIP_REWARDS_TIER;
