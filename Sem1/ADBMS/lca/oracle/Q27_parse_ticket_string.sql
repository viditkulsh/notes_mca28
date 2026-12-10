-- Q27) RAW_TICKET_DUMP : split 'PNR:Name/Route' with INSTR + SUBSTR

-- ignore errors on first run
drop table RAW_TICKET_DUMP;
drop table PARSED_TICKETS;

create table RAW_TICKET_DUMP (
    rec_id      number primary key,
    ticket_blob varchar2(100)
);

create table PARSED_TICKETS (
    rec_id         number,
    pnr_code       varchar2(15),
    passenger_name varchar2(50),
    route_sector   varchar2(50)
);

insert into RAW_TICKET_DUMP values (1, 'PNR65412:Ananya_Joshi/Pune-Nagpur');
insert into RAW_TICKET_DUMP values (2, 'PNR1209:Rahul_Kumar_Sharma/Mumbai-Delhi');
insert into RAW_TICKET_DUMP values (3, 'PNR998877:Kabir_Mehta/Chennai-Bengaluru');
commit;

declare
    p1 number;      -- position of ':'
    p2 number;      -- position of '/'
begin
    for r in (select rec_id, ticket_blob from RAW_TICKET_DUMP) loop
        p1 := instr(r.ticket_blob, ':');
        p2 := instr(r.ticket_blob, '/');

        insert into PARSED_TICKETS values (
            r.rec_id,
            substr(r.ticket_blob, 1, p1 - 1),                                -- PNR code
            replace(substr(r.ticket_blob, p1 + 1, p2 - p1 - 1), '_', ' '),   -- passenger name
            substr(r.ticket_blob, p2 + 1)                                    -- route sector
        );
    end loop;

    commit;
end;
/

select * from PARSED_TICKETS;
