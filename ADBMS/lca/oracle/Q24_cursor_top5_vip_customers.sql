-- Q24) PROC_ARCHIVE_VIP_CUSTOMERS : explicit cursor -> top 5 spenders into VIP_REWARDS_TIER

set serveroutput on;

-- ignore errors on first run
drop table CUSTOMER_LIFETIME_VALUE;
drop table VIP_REWARDS_TIER;

create table CUSTOMER_LIFETIME_VALUE (
    cust_id     number primary key,
    cust_name   varchar2(50),
    total_spend number(12,2)
);

create table VIP_REWARDS_TIER (
    cust_id     number,
    cust_name   varchar2(50),
    total_spend number(12,2)
);

insert into CUSTOMER_LIFETIME_VALUE values (1, 'Rahul Sharma',   185000);
insert into CUSTOMER_LIFETIME_VALUE values (2, 'Priya Patil',    420000);
insert into CUSTOMER_LIFETIME_VALUE values (3, 'Amit Joshi',      95000);
insert into CUSTOMER_LIFETIME_VALUE values (4, 'Sneha Kulkarni', 310000);
insert into CUSTOMER_LIFETIME_VALUE values (5, 'Kabir Mehta',    560000);
insert into CUSTOMER_LIFETIME_VALUE values (6, 'Ananya Rao',      72000);
insert into CUSTOMER_LIFETIME_VALUE values (7, 'Vikram Desai',   275000);
insert into CUSTOMER_LIFETIME_VALUE values (8, 'Neha Gupta',     150000);
commit;

create or replace procedure PROC_ARCHIVE_VIP_CUSTOMERS as
    cursor c_cust is
        select cust_id, cust_name, total_spend
        from CUSTOMER_LIFETIME_VALUE
        order by total_spend desc;

    v_cust c_cust%rowtype;
begin
    open c_cust;

    loop
        fetch c_cust into v_cust;
        exit when c_cust%notfound or c_cust%rowcount > 5;    -- only top 5

        insert into VIP_REWARDS_TIER
        values (v_cust.cust_id, v_cust.cust_name, v_cust.total_spend);

        dbms_output.put_line('ID: ' || v_cust.cust_id || ' | Name: ' || v_cust.cust_name
                             || ' | Spend: ' || v_cust.total_spend);
    end loop;

    close c_cust;
    commit;
end;
/

exec PROC_ARCHIVE_VIP_CUSTOMERS;

select * from VIP_REWARDS_TIER;
