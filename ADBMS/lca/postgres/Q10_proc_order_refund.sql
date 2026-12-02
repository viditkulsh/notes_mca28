-- Q10) PROC_PROCESS_REFUND : refund with INOUT restock fee and OUT refund

drop table if exists ORDER_RETURNS;

create table ORDER_RETURNS (
    order_id      int primary key,
    order_amt     numeric(10,2),
    item_category varchar(20)
);

insert into ORDER_RETURNS values (1, 5000, 'ELECTRONICS');
insert into ORDER_RETURNS values (2, 3000, 'DEFECTIVE');
insert into ORDER_RETURNS values (3, 1200, 'CLOTHING');

create or replace procedure PROC_PROCESS_REFUND(
    p_order_id              int,
    inout p_restock_fee_pct numeric,
    out   p_refund_amt      numeric
)
language plpgsql
as $$
declare
    v_amt      numeric;
    v_category varchar(20);
begin
    select order_amt, item_category into strict v_amt, v_category
    from ORDER_RETURNS where order_id = p_order_id;

    if v_category = 'DEFECTIVE' then
        p_restock_fee_pct := 0;          -- fee waived
    end if;

    p_refund_amt := round(v_amt - (v_amt * p_restock_fee_pct / 100), 2);
exception
    when no_data_found then
        raise notice 'Order % not found', p_order_id;
        p_refund_amt := 0;
end;
$$;

-- pass null for the OUT parameter
call PROC_PROCESS_REFUND(1, 10, null);
call PROC_PROCESS_REFUND(2, 10, null);     -- DEFECTIVE -> fee 0
call PROC_PROCESS_REFUND(99, 10, null);    -- no_data_found
