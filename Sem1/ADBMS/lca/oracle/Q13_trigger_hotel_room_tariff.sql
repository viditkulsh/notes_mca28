-- Q13) TRG_ROOM_TARIFF_CHK : minimum room rate and nights on HOTEL_BOOKINGS

-- ignore error on first run
drop table HOTEL_BOOKINGS;

create table HOTEL_BOOKINGS (
    booking_id    number primary key,
    room_category varchar2(20),
    nights        number,
    nightly_rate  number(10,2),
    tax_pct       number(5,2)
);

create or replace trigger TRG_ROOM_TARIFF_CHK
before insert or update on HOTEL_BOOKINGS
for each row
begin
    if :new.nights < 1 then
        raise_application_error(-20114, 'Nights must be at least 1');
    end if;

    if :new.room_category = 'SUITE' and :new.nightly_rate < 8000 then
        raise_application_error(-20114, 'SUITE rate must be at least 8000');
    end if;

    if :new.room_category = 'DELUXE' and :new.nightly_rate < 4000 then
        raise_application_error(-20114, 'DELUXE rate must be at least 4000');
    end if;
end;
/

-- valid
insert into HOTEL_BOOKINGS values (1, 'SUITE', 2, 9000, 18);
insert into HOTEL_BOOKINGS values (2, 'DELUXE', 3, 4500, 12);

-- invalid
-- suite too cheap
insert into HOTEL_BOOKINGS values (3, 'SUITE', 1, 6000, 18);
-- deluxe too cheap
insert into HOTEL_BOOKINGS values (4, 'DELUXE', 2, 3000, 12);
-- 0 nights
insert into HOTEL_BOOKINGS values (5, 'STANDARD', 0, 2000, 12);

-- invalid update
update HOTEL_BOOKINGS set nightly_rate = 3500 where booking_id = 2;

select * from HOTEL_BOOKINGS;
