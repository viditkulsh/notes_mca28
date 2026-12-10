-- L21. RAW_NEFT_FEED - split 'NEFT99210|HDFC0001245|Vikram_Rao|45000'
-- Question: Parse each pipe-delimited NEFT record into UTR, IFSC, beneficiary name, and transfer amount fields.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE raw_neft_feed (feed_id NUMBER PRIMARY KEY, raw_msg VARCHAR2(100));
CREATE TABLE clean_neft_logs (
  utr_no VARCHAR2(20), ifsc_code VARCHAR2(15), beneficiary_name VARCHAR2(50), transfer_amt NUMBER);
INSERT INTO raw_neft_feed VALUES (1, 'NEFT99210|HDFC0001245|Vikram_Rao|45000');
INSERT INTO raw_neft_feed VALUES (2, 'NEFT10555|SBIN0004321|anita_shah|120000');

CREATE OR REPLACE PROCEDURE proc_parse_neft IS
  p1 NUMBER;
  p2 NUMBER;
  p3 NUMBER;
BEGIN
  FOR r IN (SELECT raw_msg FROM raw_neft_feed) LOOP
    p1 := INSTR(r.raw_msg, '|', 1, 1);
    p2 := INSTR(r.raw_msg, '|', 1, 2);
    p3 := INSTR(r.raw_msg, '|', 1, 3);
    INSERT INTO clean_neft_logs VALUES (
      SUBSTR(r.raw_msg, 1, p1 - 1),
      SUBSTR(r.raw_msg, p1 + 1, p2 - p1 - 1),
      INITCAP(REPLACE(SUBSTR(r.raw_msg, p2 + 1, p3 - p2 - 1), '_', ' ')),
      TO_NUMBER(SUBSTR(r.raw_msg, p3 + 1)));
  END LOOP;
  COMMIT;
END;
/
EXEC proc_parse_neft;
SELECT * FROM clean_neft_logs;

-- POSTGRESQL FORMAT
CREATE TABLE raw_neft_feed (feed_id NUMERIC PRIMARY KEY, raw_msg VARCHAR(100));
CREATE TABLE clean_neft_logs (
  utr_no VARCHAR(20), ifsc_code VARCHAR(15), beneficiary_name VARCHAR(50), transfer_amt NUMERIC);
INSERT INTO raw_neft_feed VALUES (1, 'NEFT99210|HDFC0001245|Vikram_Rao|45000');
INSERT INTO raw_neft_feed VALUES (2, 'NEFT10555|SBIN0004321|anita_shah|120000');

CREATE OR REPLACE PROCEDURE proc_parse_neft()
LANGUAGE plpgsql AS $$
DECLARE
  r RECORD;
  parts TEXT[];
BEGIN
  FOR r IN SELECT raw_msg FROM raw_neft_feed LOOP
    parts := string_to_array(r.raw_msg, '|');
    INSERT INTO clean_neft_logs VALUES (
      parts[1], parts[2], INITCAP(REPLACE(parts[3], '_', ' ')), parts[4]::NUMERIC);
  END LOOP;
END;
$$;
CALL proc_parse_neft();
SELECT * FROM clean_neft_logs;
