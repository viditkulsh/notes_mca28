-- L3. TRG_VEHICLE_REG_CHK - block duplicate plate or chassis
-- Question: Write a row-level trigger to block duplicate vehicle plates or chassis numbers.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE fleet_vehicles (
  veh_id NUMBER PRIMARY KEY, reg_plate VARCHAR2(20), chassis_no VARCHAR2(30),
  model_name VARCHAR2(30), depot VARCHAR2(20));

CREATE OR REPLACE TRIGGER trg_vehicle_reg_chk
BEFORE INSERT ON fleet_vehicles
FOR EACH ROW
DECLARE
  v_cnt NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM fleet_vehicles
  WHERE REGEXP_REPLACE(UPPER(reg_plate), '[^A-Z0-9]') = REGEXP_REPLACE(UPPER(:NEW.reg_plate), '[^A-Z0-9]')
     OR REGEXP_REPLACE(UPPER(chassis_no), '[^A-Z0-9]') = REGEXP_REPLACE(UPPER(:NEW.chassis_no), '[^A-Z0-9]');
  IF v_cnt > 0 THEN
    RAISE_APPLICATION_ERROR(-20103, 'Vehicle already registered (plate or chassis)');
  END IF;
END;
/
INSERT INTO fleet_vehicles VALUES (1, 'MH12 AB 1234', 'CH-1001', 'Swift', 'Pune');
INSERT INTO fleet_vehicles VALUES (2, 'mh12ab1234', 'CH-2002', 'Alto', 'Mumbai');
INSERT INTO fleet_vehicles VALUES (3, 'MH14XY0001', 'ch1001', 'i20', 'Delhi');
INSERT INTO fleet_vehicles VALUES (4, 'MH14XY0001', 'CH-3003', 'Nexon', 'Nagpur');

-- POSTGRESQL FORMAT
CREATE TABLE fleet_vehicles (
  veh_id NUMERIC PRIMARY KEY, reg_plate VARCHAR(20), chassis_no VARCHAR(30),
  model_name VARCHAR(30), depot VARCHAR(20));

CREATE OR REPLACE FUNCTION trg_vehicle_reg_chk_fn()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM fleet_vehicles
    WHERE REGEXP_REPLACE(UPPER(reg_plate), '[^A-Z0-9]', '', 'g') =
          REGEXP_REPLACE(UPPER(NEW.reg_plate), '[^A-Z0-9]', '', 'g')
       OR REGEXP_REPLACE(UPPER(chassis_no), '[^A-Z0-9]', '', 'g') =
          REGEXP_REPLACE(UPPER(NEW.chassis_no), '[^A-Z0-9]', '', 'g')
  ) THEN
    RAISE EXCEPTION 'Vehicle already registered (plate or chassis)';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_vehicle_reg_chk
BEFORE INSERT ON fleet_vehicles
FOR EACH ROW EXECUTE FUNCTION trg_vehicle_reg_chk_fn();
INSERT INTO fleet_vehicles VALUES (1, 'MH12 AB 1234', 'CH-1001', 'Swift', 'Pune');
-- Expected: duplicate plate and chassis inserts fail; final insert succeeds.
INSERT INTO fleet_vehicles VALUES (2, 'mh12ab1234', 'CH-2002', 'Alto', 'Mumbai');
INSERT INTO fleet_vehicles VALUES (3, 'MH14XY0001', 'ch1001', 'i20', 'Delhi');
INSERT INTO fleet_vehicles VALUES (4, 'MH14XY0001', 'CH-3003', 'Nexon', 'Nagpur');
