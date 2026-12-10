-- Q4) PROC_UPDATE_SELLER_RATING : add seller or update weighted average rating

drop table if exists SELLER_METRICS;

create table SELLER_METRICS (
    seller_id    int primary key,
    store_name   varchar(50),
    rating       numeric(4,2),
    total_orders int
);

create or replace procedure PROC_UPDATE_SELLER_RATING(
    p_seller_id  int,
    p_store_name varchar,
    p_new_score  numeric,
    p_orders_cnt int
)
language plpgsql
as $$
begin
    if not exists (select 1 from SELLER_METRICS where seller_id = p_seller_id) then
        insert into SELLER_METRICS values (p_seller_id, p_store_name, p_new_score, p_orders_cnt);
        raise notice 'Seller % added with rating %', p_seller_id, p_new_score;
    else
        -- weighted average = (old_rating*old_orders + new_score*orders_cnt) / (old_orders + orders_cnt)
        update SELLER_METRICS
        set rating       = round((rating * total_orders + p_new_score * p_orders_cnt)
                                 / (total_orders + p_orders_cnt), 2),
            total_orders = total_orders + p_orders_cnt
        where seller_id = p_seller_id;

        raise notice 'Seller % rating updated', p_seller_id;
    end if;
end;
$$;

call PROC_UPDATE_SELLER_RATING(1, 'Pune Electronics', 4.5, 100);   -- insert
call PROC_UPDATE_SELLER_RATING(2, 'Blr Books', 3.8, 40);           -- insert
call PROC_UPDATE_SELLER_RATING(1, 'Pune Electronics', 3.0, 50);    -- update -> (4.5*100 + 3*50)/150 = 4

select * from SELLER_METRICS;
