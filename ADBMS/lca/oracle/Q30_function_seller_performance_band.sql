-- Q30) FN_SELLER_PERFORMANCE_BAND : PLATINUM / GOLD / PROBATION from VENDOR_SCORECARD

-- ignore error on first run
drop table VENDOR_SCORECARD;

create table VENDOR_SCORECARD (
    seller_id        number primary key,
    seller_name      varchar2(50),
    fulfillment_rate number(5,2),
    return_rate      number(5,2)
);

-- PLATINUM
insert into VENDOR_SCORECARD values (1, 'Pune Electronics', 99.2, 1.1);
-- GOLD (returns not < 2)
insert into VENDOR_SCORECARD values (2, 'Blr Books',        98.5, 2.5);
-- GOLD
insert into VENDOR_SCORECARD values (3, 'Delhi Fashion',    93.0, 4.0);
-- PROBATION
insert into VENDOR_SCORECARD values (4, 'Mumbai Mart',      85.0, 6.0);
-- PROBATION
insert into VENDOR_SCORECARD values (5, 'Chennai Spices',   91.9, 1.0);
commit;

create or replace function FN_SELLER_PERFORMANCE_BAND (p_seller_id in number)
return varchar2
as
    v_fulfil number;
    v_return number;
begin
    select fulfillment_rate, return_rate into v_fulfil, v_return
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
/

-- function used inline inside SELECT
select seller_id, seller_name, fulfillment_rate, return_rate,
       FN_SELLER_PERFORMANCE_BAND(seller_id) as performance_band
from VENDOR_SCORECARD;
