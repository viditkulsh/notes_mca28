-- Q13) TRG_ROOM_TARIFF_CHK : minimum room rate and nights on HOTEL_BOOKINGS

drop table if exists HOTEL_BOOKINGS;

create table HOTEL_BOOKINGS (
    booking_id    int primary key,
    room_category varchar(20),
    nights        int,
    nightly_rate  numeric(10,2),
    tax_pct       numeric(5,2)
);

create or replace function fn_room_tariff_chk()
returns trigger
language plpgsql
as $$
begin
    if new.nights < 1 then
        raise exception '-20114: Nights must be at least 1';
    end if;

    if new.room_category = 'SUITE' and new.nightly_rate < 8000 then
        raise exception '-20114: SUITE rate must be at least 8000';
    end if;

    if new.room_category = 'DELUXE' and new.nightly_rate < 4000 then
        raise exception '-20114: DELUXE rate must be at least 4000';
    end if;

    return new;
end;
$$;

create trigger TRG_ROOM_TARIFF_CHK
before insert or update on HOTEL_BOOKINGS
for each row
execute function fn_room_tariff_chk();

-- valid
insert into HOTEL_BOOKINGS values (1, 'SUITE', 2, 9000, 18);
insert into HOTEL_BOOKINGS values (2, 'DELUXE', 3, 4500, 12);

-- invalid
insert into HOTEL_BOOKINGS values (3, 'SUITE', 1, 6000, 18);      -- suite too cheap
insert into HOTEL_BOOKINGS values (4, 'DELUXE', 2, 3000, 12);     -- deluxe too cheap
insert into HOTEL_BOOKINGS values (5, 'STANDARD', 0, 2000, 12);   -- 0 nights

-- invalid update
update HOTEL_BOOKINGS set nightly_rate = 3500 where booking_id = 2;

select * from HOTEL_BOOKINGS;
