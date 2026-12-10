-- Q9) TRG_COUPON_VALIDATOR : max 30% discount + auto net_payable on PROMO_ORDERS

-- ignore error on first run
drop table PROMO_ORDERS;

create table PROMO_ORDERS (
    order_id     number primary key,
    order_total  number(10,2),
    coupon_code  varchar2(20),
    discount_amt number(10,2),
    net_payable  number(10,2)
);

create or replace trigger TRG_COUPON_VALIDATOR
before insert or update on PROMO_ORDERS
for each row
begin
    -- all orders here are standard orders -> discount max 30%
    if :new.discount_amt > :new.order_total * 0.30 then
        raise_application_error(-20112, 'Discount cannot be more than 30% of order total');
    end if;

    :new.net_payable := :new.order_total - :new.discount_amt;
end;
/

-- valid (net_payable is filled by the trigger)
insert into PROMO_ORDERS (order_id, order_total, coupon_code, discount_amt) values (1, 2000, 'SAVE10', 200);
insert into PROMO_ORDERS (order_id, order_total, coupon_code, discount_amt) values (2, 5000, 'FLAT30', 1500);

-- invalid : 50% discount
insert into PROMO_ORDERS (order_id, order_total, coupon_code, discount_amt) values (3, 1000, 'MEGA50', 500);

-- invalid update : 45% discount
update PROMO_ORDERS set discount_amt = 900 where order_id = 1;

-- valid update : net_payable recalculated
update PROMO_ORDERS set discount_amt = 400 where order_id = 1;

select * from PROMO_ORDERS;
