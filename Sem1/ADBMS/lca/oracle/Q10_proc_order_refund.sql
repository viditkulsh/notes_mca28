-- Q10) PROC_PROCESS_REFUND : refund with IN OUT restock fee and OUT refund

set serveroutput on;

-- ignore error on first run
drop table ORDER_RETURNS;

create table ORDER_RETURNS (
    order_id      number primary key,
    order_amt     number(10,2),
    item_category varchar2(20)
);

insert into ORDER_RETURNS values (1, 5000, 'ELECTRONICS');
insert into ORDER_RETURNS values (2, 3000, 'DEFECTIVE');
insert into ORDER_RETURNS values (3, 1200, 'CLOTHING');

create or replace procedure PROC_PROCESS_REFUND (
    p_order_id        in     number,
    p_restock_fee_pct in out number,
    p_refund_amt      out    number
) as
    v_amt      number;
    v_category varchar2(20);
begin
    select order_amt, item_category into v_amt, v_category
    from ORDER_RETURNS where order_id = p_order_id;

    if v_category = 'DEFECTIVE' then
        p_restock_fee_pct := 0;          -- fee waived
    end if;

    p_refund_amt := round(v_amt - (v_amt * p_restock_fee_pct / 100), 2);
exception
    when no_data_found then
        dbms_output.put_line('Order ' || p_order_id || ' not found');
        p_refund_amt := 0;
end;
/

declare
    v_fee    number;
    v_refund number;
begin
    v_fee := 10;
    PROC_PROCESS_REFUND(1, v_fee, v_refund);
    dbms_output.put_line('Order 1 -> fee: ' || v_fee || '%, refund: ' || v_refund);

    v_fee := 10;
    PROC_PROCESS_REFUND(2, v_fee, v_refund);      -- DEFECTIVE -> fee 0
    dbms_output.put_line('Order 2 -> fee: ' || v_fee || '%, refund: ' || v_refund);

    v_fee := 10;
    PROC_PROCESS_REFUND(99, v_fee, v_refund);     -- NO_DATA_FOUND
end;
/
