-- L23. RAW_TICKET_DUMP - split 'PNR65412:Ananya_Joshi/Pune-Nagpur'
-- Question: Parse each ticket record into PNR code, passenger name, and route sector fields.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE raw_ticket_dump (rec_id NUMBER PRIMARY KEY, ticket_blob VARCHAR2(100));
CREATE TABLE parsed_tickets (
  pnr_code VARCHAR2(20), passenger_name VARCHAR2(40), route_sector VARCHAR2(40));
INSERT INTO raw_ticket_dump VALUES (1, 'PNR65412:Ananya_Joshi/Pune-Nagpur');
INSERT INTO raw_ticket_dump VALUES (2, 'PNR7:Rahul_Das/Delhi-Goa');

DECLARE
  p1 NUMBER;
  p2 NUMBER;
BEGIN
  FOR r IN (SELECT ticket_blob FROM raw_ticket_dump) LOOP
    p1 := INSTR(r.ticket_blob, ':');
    p2 := INSTR(r.ticket_blob, '/');
    INSERT INTO parsed_tickets VALUES (
      SUBSTR(r.ticket_blob, 1, p1 - 1),
      REPLACE(SUBSTR(r.ticket_blob, p1 + 1, p2 - p1 - 1), '_', ' '),
      SUBSTR(r.ticket_blob, p2 + 1));
  END LOOP;
  COMMIT;
END;
/
SELECT * FROM parsed_tickets;

-- POSTGRESQL FORMAT
CREATE TABLE raw_ticket_dump (rec_id NUMERIC PRIMARY KEY, ticket_blob VARCHAR(100));
CREATE TABLE parsed_tickets (
  pnr_code VARCHAR(20), passenger_name VARCHAR(40), route_sector VARCHAR(40));
INSERT INTO raw_ticket_dump VALUES (1, 'PNR65412:Ananya_Joshi/Pune-Nagpur');
INSERT INTO raw_ticket_dump VALUES (2, 'PNR7:Rahul_Das/Delhi-Goa');

CREATE OR REPLACE PROCEDURE proc_parse_ticket_dump()
LANGUAGE plpgsql AS $$
DECLARE
  r RECORD;
  parts TEXT[];
BEGIN
  FOR r IN SELECT ticket_blob FROM raw_ticket_dump LOOP
    parts := regexp_match(r.ticket_blob, '^([^:]*):([^/]*)/(.*)$');
    INSERT INTO parsed_tickets VALUES (parts[1], REPLACE(parts[2], '_', ' '), parts[3]);
  END LOOP;
END;
$$;
CALL proc_parse_ticket_dump();
SELECT * FROM parsed_tickets;
