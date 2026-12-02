-- Q17) TRG_ORDER_PURGE_LIMIT : block deleting more than 3 completed orders at once

drop table if exists COMPLETED_ORDERS;

create table COMPLETED_ORDERS (
    order_id     int primary key,
    cust_id      int,
    total_amt    numeric(10,2),
    order_status varchar(15)
);

insert into COMPLETED_ORDERS values (1, 101, 2500, 'COMPLETED');
insert into COMPLETED_ORDERS values (2, 102, 1800, 'COMPLETED');
insert into COMPLETED_ORDERS values (3, 101, 4200, 'COMPLETED');
insert into COMPLETED_ORDERS values (4, 103, 999,  'COMPLETED');
insert into COMPLETED_ORDERS values (5, 104, 3100, 'COMPLETED');
insert into COMPLETED_ORDERS values (6, 102, 1500, 'CANCELLED');

create or replace function fn_order_purge_limit()
returns trigger
language plpgsql
as $$
declare
    v_count int;
begin
    select count(*) into v_count
    from deleted_rows
    where order_status = 'COMPLETED';

    if v_count > 3 then
        raise notice 'ALERT: tried to delete % completed orders in one query!', v_count;
        raise exception '-20122: Cannot delete more than 3 completed orders at once';
    end if;

    return null;
end;
$$;

create trigger TRG_ORDER_PURGE_LIMIT
after delete on COMPLETED_ORDERS
referencing old table as deleted_rows
for each statement
execute function fn_order_purge_limit();

-- allowed : 1 row
delete from COMPLETED_ORDERS where order_id = 6;

-- allowed : 2 rows
delete from COMPLETED_ORDERS where cust_id = 101;

-- blocked : 3 completed + 1 new = 4 completed rows
insert into COMPLETED_ORDERS values (7, 105, 2750, 'COMPLETED');
delete from COMPLETED_ORDERS;

select * from COMPLETED_ORDERS;
