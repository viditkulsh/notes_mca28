-- Q23) PROC_PARSE_NEFT_FEED : split 'UTR|IFSC|Name|Amount' with INSTR + SUBSTR

-- ignore errors on first run
drop table RAW_NEFT_FEED;
drop table CLEAN_NEFT_LOGS;

create table RAW_NEFT_FEED (
    feed_id number primary key,
    raw_msg varchar2(200)
);

create table CLEAN_NEFT_LOGS (
    feed_id          number,
    utr_no           varchar2(20),
    ifsc_code        varchar2(15),
    beneficiary_name varchar2(50),
    transfer_amt     number(12,2)
);

insert into RAW_NEFT_FEED values (1, 'NEFT99210|HDFC0001245|Vikram_Rao|45000');
insert into RAW_NEFT_FEED values (2, 'NEFT10457|SBIN0004521|priya_anil_patil|125000.50');
insert into RAW_NEFT_FEED values (3, 'NEFT7773|ICIC0000987|AMIT_JOSHI|8000');
commit;

create or replace procedure PROC_PARSE_NEFT_FEED as
    p1 number;
    p2 number;
    p3 number;
begin
    for r in (select feed_id, raw_msg from RAW_NEFT_FEED) loop
        p1 := instr(r.raw_msg, '|', 1, 1);       -- position of 1st '|'
        p2 := instr(r.raw_msg, '|', 1, 2);       -- position of 2nd '|'
        p3 := instr(r.raw_msg, '|', 1, 3);       -- position of 3rd '|'

        insert into CLEAN_NEFT_LOGS values (
            r.feed_id,
            substr(r.raw_msg, 1, p1 - 1),                                         -- utr_no
            substr(r.raw_msg, p1 + 1, p2 - p1 - 1),                               -- ifsc_code
            initcap(replace(substr(r.raw_msg, p2 + 1, p3 - p2 - 1), '_', ' ')),   -- beneficiary_name
            to_number(substr(r.raw_msg, p3 + 1))                                  -- transfer_amt
        );
    end loop;

    commit;
end;
/

exec PROC_PARSE_NEFT_FEED;

select * from CLEAN_NEFT_LOGS;
