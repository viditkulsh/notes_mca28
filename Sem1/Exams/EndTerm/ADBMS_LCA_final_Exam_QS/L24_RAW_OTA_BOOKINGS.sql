-- L24. RAW_OTA_BOOKINGS - split 'BKG3091~Kabir_Mehta~ExecutiveSuite~3'
-- Question: Parse each OTA booking record into booking reference, guest name, room type, and stay nights.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE raw_ota_bookings (row_id NUMBER PRIMARY KEY, ota_str VARCHAR2(100));
CREATE TABLE clean_reservations (
  booking_ref VARCHAR2(20), guest_name VARCHAR2(40), room_type VARCHAR2(30), stay_nights NUMBER);
INSERT INTO raw_ota_bookings VALUES (1, 'BKG3091~Kabir_Mehta~ExecutiveSuite~3');
INSERT INTO raw_ota_bookings VALUES (2, 'BKG52~Sana_Khan~DeluxeRoom~12');

DECLARE
  p1 NUMBER;
  p2 NUMBER;
  p3 NUMBER;
BEGIN
  FOR r IN (SELECT ota_str FROM raw_ota_bookings) LOOP
    p1 := INSTR(r.ota_str, '~', 1, 1);
    p2 := INSTR(r.ota_str, '~', 1, 2);
    p3 := INSTR(r.ota_str, '~', 1, 3);
    INSERT INTO clean_reservations VALUES (
      SUBSTR(r.ota_str, 1, p1 - 1),
      REPLACE(SUBSTR(r.ota_str, p1 + 1, p2 - p1 - 1), '_', ' '),
      SUBSTR(r.ota_str, p2 + 1, p3 - p2 - 1),
      TO_NUMBER(SUBSTR(r.ota_str, p3 + 1)));
  END LOOP;
  COMMIT;
END;
/
SELECT * FROM clean_reservations;

-- POSTGRESQL FORMAT
CREATE TABLE raw_ota_bookings (row_id NUMERIC PRIMARY KEY, ota_str VARCHAR(100));
CREATE TABLE clean_reservations (
  booking_ref VARCHAR(20), guest_name VARCHAR(40), room_type VARCHAR(30), stay_nights NUMERIC);
INSERT INTO raw_ota_bookings VALUES (1, 'BKG3091~Kabir_Mehta~ExecutiveSuite~3');
INSERT INTO raw_ota_bookings VALUES (2, 'BKG52~Sana_Khan~DeluxeRoom~12');

CREATE OR REPLACE PROCEDURE proc_parse_ota_bookings()
LANGUAGE plpgsql AS $$
DECLARE
  r RECORD;
  parts TEXT[];
BEGIN
  FOR r IN SELECT ota_str FROM raw_ota_bookings LOOP
    parts := string_to_array(r.ota_str, '~');
    INSERT INTO clean_reservations VALUES (
      parts[1], REPLACE(parts[2], '_', ' '), parts[3], parts[4]::NUMERIC);
  END LOOP;
END;
$$;
CALL proc_parse_ota_bookings();
SELECT * FROM clean_reservations;
