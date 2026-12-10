-- Q29) RAW_OTA_BOOKINGS : split 'Ref~Guest~Room~Nights' into columns
-- Postgres has no INSTR(str, '~', 1, n), so split_part(str, '~', n) does the same job

drop table if exists RAW_OTA_BOOKINGS;
drop table if exists CLEAN_RESERVATIONS;

create table RAW_OTA_BOOKINGS (
    row_id  int primary key,
    ota_str varchar(100)
);

create table CLEAN_RESERVATIONS (
    row_id      int,
    booking_ref varchar(15),
    guest_name  varchar(50),
    room_type   varchar(30),
    stay_nights int
);

insert into RAW_OTA_BOOKINGS values (1, 'BKG3091~Kabir_Mehta~ExecutiveSuite~3');
insert into RAW_OTA_BOOKINGS values (2, 'BKG12~Priya_Patil~Deluxe~1');
insert into RAW_OTA_BOOKINGS values (3, 'BKG77801~Rahul_Kumar_Sharma~Standard~12');

do $$
begin
    insert into CLEAN_RESERVATIONS
    select row_id,
           split_part(ota_str, '~', 1),                         -- booking_ref
           replace(split_part(ota_str, '~', 2), '_', ' '),      -- guest_name
           split_part(ota_str, '~', 3),                         -- room_type
           split_part(ota_str, '~', 4)::int                     -- stay_nights (number)
    from RAW_OTA_BOOKINGS;
end;
$$;

select * from CLEAN_RESERVATIONS;
