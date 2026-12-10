-- L7. TRG_ROOM_TARIFF_CHK - hotel booking rate rules
-- Question: Write a row-level trigger to validate room rates and the minimum number of nights.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE hotel_bookings (
  booking_id NUMBER PRIMARY KEY, room_category VARCHAR2(20), nights NUMBER,
  nightly_rate NUMBER, tax_pct NUMBER);

CREATE OR REPLACE TRIGGER trg_room_tariff_chk
BEFORE INSERT OR UPDATE ON hotel_bookings
FOR EACH ROW
BEGIN
  IF :NEW.room_category = 'SUITE' AND :NEW.nightly_rate < 8000 THEN
    RAISE_APPLICATION_ERROR(-20114, 'SUITE rate must be at least 8000');
  ELSIF :NEW.room_category = 'DELUXE' AND :NEW.nightly_rate < 4000 THEN
    RAISE_APPLICATION_ERROR(-20114, 'DELUXE rate must be at least 4000');
  ELSIF :NEW.nights < 1 THEN
    RAISE_APPLICATION_ERROR(-20114, 'Nights must be at least 1');
  END IF;
END;
/
INSERT INTO hotel_bookings VALUES (1, 'SUITE', 2, 9000, 12);
INSERT INTO hotel_bookings VALUES (2, 'SUITE', 2, 7000, 12);
INSERT INTO hotel_bookings VALUES (3, 'DELUXE', 1, 3500, 12);
INSERT INTO hotel_bookings VALUES (4, 'DELUXE', 0, 5000, 12);

-- POSTGRESQL FORMAT
CREATE TABLE hotel_bookings (
  booking_id NUMERIC PRIMARY KEY, room_category VARCHAR(20), nights NUMERIC,
  nightly_rate NUMERIC, tax_pct NUMERIC);

CREATE OR REPLACE FUNCTION trg_room_tariff_chk_fn()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.room_category = 'SUITE' AND NEW.nightly_rate < 8000 THEN
    RAISE EXCEPTION 'SUITE rate must be at least 8000';
  ELSIF NEW.room_category = 'DELUXE' AND NEW.nightly_rate < 4000 THEN
    RAISE EXCEPTION 'DELUXE rate must be at least 4000';
  ELSIF NEW.nights < 1 THEN
    RAISE EXCEPTION 'Nights must be at least 1';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_room_tariff_chk
BEFORE INSERT OR UPDATE ON hotel_bookings
FOR EACH ROW EXECUTE FUNCTION trg_room_tariff_chk_fn();
INSERT INTO hotel_bookings VALUES (1, 'SUITE', 2, 9000, 12);
-- The following rows each violate one tariff rule.
INSERT INTO hotel_bookings VALUES (2, 'SUITE', 2, 7000, 12);
INSERT INTO hotel_bookings VALUES (3, 'DELUXE', 1, 3500, 12);
INSERT INTO hotel_bookings VALUES (4, 'DELUXE', 0, 5000, 12);
