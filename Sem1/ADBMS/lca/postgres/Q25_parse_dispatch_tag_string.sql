-- Q25) RAW_DISPATCH_TAGS : split 'ORDER#Hub@Courier' with STRPOS (= INSTR) + SUBSTR + INITCAP/UPPER

drop table if exists RAW_DISPATCH_TAGS;
drop table if exists DISPATCH_TRACKER;

create table RAW_DISPATCH_TAGS (
    tag_id      int primary key,
    barcode_str varchar(100)
);

create table DISPATCH_TRACKER (
    tag_id          int,
    order_code      varchar(20),
    delivery_hub    varchar(40),
    courier_partner varchar(30)
);

-- '#' and '@' are at different positions in every row
insert into RAW_DISPATCH_TAGS values (1, 'ORD78452#Mumbai_West@BlueDart');
insert into RAW_DISPATCH_TAGS values (2, 'ord9#pune@delhivery');
insert into RAW_DISPATCH_TAGS values (3, 'ORD123456#navi_mumbai_central@EcomExpress');
insert into RAW_DISPATCH_TAGS values (4, 'ORD5521#Bengaluru_South@XpressBees');

do $$
declare
    r  record;
    p1 int;         -- position of '#'
    p2 int;         -- position of '@'
begin
    for r in select tag_id, barcode_str from RAW_DISPATCH_TAGS loop
        p1 := strpos(r.barcode_str, '#');
        p2 := strpos(r.barcode_str, '@');

        insert into DISPATCH_TRACKER values (
            r.tag_id,
            upper(substr(r.barcode_str, 1, p1 - 1)),                                  -- order_code
            initcap(replace(substr(r.barcode_str, p1 + 1, p2 - p1 - 1), '_', ' ')),   -- delivery_hub
            upper(substr(r.barcode_str, p2 + 1))                                      -- courier_partner
        );
    end loop;
end;
$$;

select * from DISPATCH_TRACKER;
