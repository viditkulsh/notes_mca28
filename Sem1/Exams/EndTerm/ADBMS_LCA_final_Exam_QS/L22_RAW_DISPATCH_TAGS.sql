-- L22. RAW_DISPATCH_TAGS - split 'ORD78452#Mumbai_West@BlueDart'
-- Question: Parse each dispatch tag into order code, delivery hub, and courier partner fields.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE raw_dispatch_tags (tag_id NUMBER PRIMARY KEY, barcode_str VARCHAR2(100));
CREATE TABLE dispatch_tracker (
  order_code VARCHAR2(20), delivery_hub VARCHAR2(30), courier_partner VARCHAR2(30));
INSERT INTO raw_dispatch_tags VALUES (1, 'ORD78452#Mumbai_West@BlueDart');
INSERT INTO raw_dispatch_tags VALUES (2, 'ORD9#pune_east@dtdc');

DECLARE
  p1 NUMBER;
  p2 NUMBER;
BEGIN
  FOR r IN (SELECT barcode_str FROM raw_dispatch_tags) LOOP
    p1 := INSTR(r.barcode_str, '#');
    p2 := INSTR(r.barcode_str, '@');
    INSERT INTO dispatch_tracker VALUES (
      SUBSTR(r.barcode_str, 1, p1 - 1),
      INITCAP(REPLACE(SUBSTR(r.barcode_str, p1 + 1, p2 - p1 - 1), '_', ' ')),
      UPPER(SUBSTR(r.barcode_str, p2 + 1)));
  END LOOP;
  COMMIT;
END;
/
SELECT * FROM dispatch_tracker;

-- POSTGRESQL FORMAT
CREATE TABLE raw_dispatch_tags (tag_id NUMERIC PRIMARY KEY, barcode_str VARCHAR(100));
CREATE TABLE dispatch_tracker (
  order_code VARCHAR(20), delivery_hub VARCHAR(30), courier_partner VARCHAR(30));
INSERT INTO raw_dispatch_tags VALUES (1, 'ORD78452#Mumbai_West@BlueDart');
INSERT INTO raw_dispatch_tags VALUES (2, 'ORD9#pune_east@dtdc');

CREATE OR REPLACE PROCEDURE proc_parse_dispatch_tags()
LANGUAGE plpgsql AS $$
DECLARE
  r RECORD;
  parts TEXT[];
BEGIN
  FOR r IN SELECT barcode_str FROM raw_dispatch_tags LOOP
    parts := regexp_match(r.barcode_str, '^([^#]*)#([^@]*)@(.*)$');
    INSERT INTO dispatch_tracker VALUES (
      parts[1], INITCAP(REPLACE(parts[2], '_', ' ')), UPPER(parts[3]));
  END LOOP;
END;
$$;
CALL proc_parse_dispatch_tags();
SELECT * FROM dispatch_tracker;
