-- Q25) RAW_DISPATCH_TAGS : split 'ORDER#Hub@Courier' with INSTR + SUBSTR + INITCAP/UPPER

-- ignore errors on first run
drop table RAW_DISPATCH_TAGS;
drop table DISPATCH_TRACKER;

create table RAW_DISPATCH_TAGS (
    tag_id      number primary key,
    barcode_str varchar2(100)
);

create table DISPATCH_TRACKER (
    tag_id          number,
    order_code      varchar2(20),
    delivery_hub    varchar2(40),
    courier_partner varchar2(30)
);

-- '#' and '@' are at different positions in every row
insert into RAW_DISPATCH_TAGS values (1, 'ORD78452#Mumbai_West@BlueDart');
insert into RAW_DISPATCH_TAGS values (2, 'ord9#pune@delhivery');
insert into RAW_DISPATCH_TAGS values (3, 'ORD123456#navi_mumbai_central@EcomExpress');
insert into RAW_DISPATCH_TAGS values (4, 'ORD5521#Bengaluru_South@XpressBees');
commit;

declare
    p1 number;      -- position of '#'
    p2 number;      -- position of '@'
begin
    for r in (select tag_id, barcode_str from RAW_DISPATCH_TAGS) loop
        p1 := instr(r.barcode_str, '#');
        p2 := instr(r.barcode_str, '@');

        insert into DISPATCH_TRACKER values (
            r.tag_id,
            upper(substr(r.barcode_str, 1, p1 - 1)),                                  -- order_code
            initcap(replace(substr(r.barcode_str, p1 + 1, p2 - p1 - 1), '_', ' ')),   -- delivery_hub
            upper(substr(r.barcode_str, p2 + 1))                                      -- courier_partner
        );
    end loop;

    commit;
end;
/

select * from DISPATCH_TRACKER;
