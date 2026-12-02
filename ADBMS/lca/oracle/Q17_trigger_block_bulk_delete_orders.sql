-- Q17) TRG_ORDER_PURGE_LIMIT : block deleting more than 3 completed orders at once

set serveroutput on;

-- ignore error on first run
drop table COMPLETED_ORDERS;

create table COMPLETED_ORDERS (
    order_id     number primary key,
    cust_id      number,
    total_amt    number(10,2),
    order_status varchar2(15)
);

insert into COMPLETED_ORDERS values (1, 101, 2500, 'COMPLETED');
insert into COMPLETED_ORDERS values (2, 102, 1800, 'COMPLETED');
insert into COMPLETED_ORDERS values (3, 101, 4200, 'COMPLETED');
insert into COMPLETED_ORDERS values (4, 103, 999,  'COMPLETED');
insert into COMPLETED_ORDERS values (5, 104, 3100, 'COMPLETED');
insert into COMPLETED_ORDERS values (6, 102, 1500, 'CANCELLED');
commit;

create or replace trigger TRG_ORDER_PURGE_LIMIT
for delete on COMPLETED_ORDERS
compound trigger

    v_count number := 0;

    before each row is
    begin
        if :old.order_status = 'COMPLETED' then
            v_count := v_count + 1;
        end if;
    end before each row;

    after statement is
    begin
        if v_count > 3 then
            dbms_output.put_line('ALERT: tried to delete ' || v_count || ' completed orders in one query!');
            raise_application_error(-20122, 'Cannot delete more than 3 completed orders at once');
        end if;
    end after statement;

end TRG_ORDER_PURGE_LIMIT;
/

-- allowed : 1 row
delete from COMPLETED_ORDERS where order_id = 6;

-- allowed : 2 rows
delete from COMPLETED_ORDERS where cust_id = 101;

-- blocked : 3 completed + 1 new = 4 completed rows
insert into COMPLETED_ORDERS values (7, 105, 2750, 'COMPLETED');
delete from COMPLETED_ORDERS;

select * from COMPLETED_ORDERS;
