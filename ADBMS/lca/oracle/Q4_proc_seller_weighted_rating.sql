-- Q4) PROC_UPDATE_SELLER_RATING : add seller or update weighted average rating

set serveroutput on;

-- ignore error on first run
drop table SELLER_METRICS;

create table SELLER_METRICS (
    seller_id    number primary key,
    store_name   varchar2(50),
    rating       number(4,2),
    total_orders number
);

create or replace procedure PROC_UPDATE_SELLER_RATING (
    p_seller_id  number,
    p_store_name varchar2,
    p_new_score  number,
    p_orders_cnt number
) as
    v_count number;
begin
    select count(*) into v_count from SELLER_METRICS where seller_id = p_seller_id;

    if v_count = 0 then
        insert into SELLER_METRICS values (p_seller_id, p_store_name, p_new_score, p_orders_cnt);
        dbms_output.put_line('Seller ' || p_seller_id || ' added with rating ' || p_new_score);
    else
        -- weighted average = (old_rating*old_orders + new_score*orders_cnt) / (old_orders + orders_cnt)
        update SELLER_METRICS
        set rating       = round((rating * total_orders + p_new_score * p_orders_cnt)
                                 / (total_orders + p_orders_cnt), 2),
            total_orders = total_orders + p_orders_cnt
        where seller_id = p_seller_id;

        dbms_output.put_line('Seller ' || p_seller_id || ' rating updated');
    end if;
end;
/

-- insert
exec PROC_UPDATE_SELLER_RATING(1, 'Pune Electronics', 4.5, 100);
-- insert
exec PROC_UPDATE_SELLER_RATING(2, 'Blr Books', 3.8, 40);
-- update -> (4.5*100 + 3*50)/150 = 4
exec PROC_UPDATE_SELLER_RATING(1, 'Pune Electronics', 3.0, 50);

select * from SELLER_METRICS;
