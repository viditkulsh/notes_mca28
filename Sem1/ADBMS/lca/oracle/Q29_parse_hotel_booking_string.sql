-- Q29) RAW_OTA_BOOKINGS : split 'Ref~Guest~Room~Nights' with INSTR + SUBSTR

-- ignore errors on first run
drop table RAW_OTA_BOOKINGS;
drop table CLEAN_RESERVATIONS;

create table RAW_OTA_BOOKINGS (
    row_id  number primary key,
    ota_str varchar2(100)
);

create table CLEAN_RESERVATIONS (
    row_id      number,
    booking_ref varchar2(15),
    guest_name  varchar2(50),
    room_type   varchar2(30),
    stay_nights number
);

insert into RAW_OTA_BOOKINGS values (1, 'BKG3091~Kabir_Mehta~ExecutiveSuite~3');
insert into RAW_OTA_BOOKINGS values (2, 'BKG12~Priya_Patil~Deluxe~1');
insert into RAW_OTA_BOOKINGS values (3, 'BKG77801~Rahul_Kumar_Sharma~Standard~12');
commit;

declare
    p1 number;
    p2 number;
    p3 number;
begin
    for r in (select row_id, ota_str from RAW_OTA_BOOKINGS) loop
        p1 := instr(r.ota_str, '~', 1, 1);       -- 1st '~'
        p2 := instr(r.ota_str, '~', 1, 2);       -- 2nd '~'
        p3 := instr(r.ota_str, '~', 1, 3);       -- 3rd '~'

        insert into CLEAN_RESERVATIONS values (
            r.row_id,
            substr(r.ota_str, 1, p1 - 1),                                -- booking_ref
            replace(substr(r.ota_str, p1 + 1, p2 - p1 - 1), '_', ' '),   -- guest_name
            substr(r.ota_str, p2 + 1, p3 - p2 - 1),                      -- room_type
            to_number(substr(r.ota_str, p3 + 1))                         -- stay_nights
        );
    end loop;

    commit;
end;
/

select * from CLEAN_RESERVATIONS;
