-- Q30) FN_SELLER_PERFORMANCE_BAND : PLATINUM / GOLD / PROBATION from VENDOR_SCORECARD

drop table if exists VENDOR_SCORECARD;

create table VENDOR_SCORECARD (
    seller_id        int primary key,
    seller_name      varchar(50),
    fulfillment_rate numeric(5,2),
    return_rate      numeric(5,2)
);

insert into VENDOR_SCORECARD values (1, 'Pune Electronics', 99.2, 1.1);   -- PLATINUM
insert into VENDOR_SCORECARD values (2, 'Blr Books',        98.5, 2.5);   -- GOLD (returns not < 2)
insert into VENDOR_SCORECARD values (3, 'Delhi Fashion',    93.0, 4.0);   -- GOLD
insert into VENDOR_SCORECARD values (4, 'Mumbai Mart',      85.0, 6.0);   -- PROBATION
insert into VENDOR_SCORECARD values (5, 'Chennai Spices',   91.9, 1.0);   -- PROBATION

create or replace function FN_SELLER_PERFORMANCE_BAND(p_seller_id int)
returns varchar
language plpgsql
as $$
declare
    v_fulfil numeric;
    v_return numeric;
begin
    select fulfillment_rate, return_rate into strict v_fulfil, v_return
    from VENDOR_SCORECARD where seller_id = p_seller_id;

    if v_fulfil >= 98 and v_return < 2 then
        return 'PLATINUM PARTNER';
    elsif v_fulfil >= 92 then
        return 'GOLD PARTNER';
    else
        return 'PROBATION';
    end if;
exception
    when no_data_found then
        return 'SELLER NOT FOUND';
end;
$$;

-- function used inline inside SELECT
select seller_id, seller_name, fulfillment_rate, return_rate,
       FN_SELLER_PERFORMANCE_BAND(seller_id) as performance_band
from VENDOR_SCORECARD;
