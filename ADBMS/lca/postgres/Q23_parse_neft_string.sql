-- Q23) PROC_PARSE_NEFT_FEED : split 'UTR|IFSC|Name|Amount' into columns
-- Postgres has no INSTR(str, '|', 1, n), so split_part(str, '|', n) does the same job

drop table if exists RAW_NEFT_FEED;
drop table if exists CLEAN_NEFT_LOGS;

create table RAW_NEFT_FEED (
    feed_id int primary key,
    raw_msg varchar(200)
);

create table CLEAN_NEFT_LOGS (
    feed_id          int,
    utr_no           varchar(20),
    ifsc_code        varchar(15),
    beneficiary_name varchar(50),
    transfer_amt     numeric(12,2)
);

insert into RAW_NEFT_FEED values (1, 'NEFT99210|HDFC0001245|Vikram_Rao|45000');
insert into RAW_NEFT_FEED values (2, 'NEFT10457|SBIN0004521|priya_anil_patil|125000.50');
insert into RAW_NEFT_FEED values (3, 'NEFT7773|ICIC0000987|AMIT_JOSHI|8000');

create or replace procedure PROC_PARSE_NEFT_FEED()
language plpgsql
as $$
begin
    insert into CLEAN_NEFT_LOGS
    select feed_id,
           split_part(raw_msg, '|', 1),                                  -- utr_no
           split_part(raw_msg, '|', 2),                                  -- ifsc_code
           initcap(replace(split_part(raw_msg, '|', 3), '_', ' ')),      -- beneficiary_name
           split_part(raw_msg, '|', 4)::numeric                          -- transfer_amt
    from RAW_NEFT_FEED;
end;
$$;

call PROC_PARSE_NEFT_FEED();

select * from CLEAN_NEFT_LOGS;
