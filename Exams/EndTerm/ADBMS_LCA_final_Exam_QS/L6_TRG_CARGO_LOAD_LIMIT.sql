-- L6. TRG_CARGO_LOAD_LIMIT - safety rules for vehicle load
-- Question: Write a row-level trigger to enforce cargo weight limits and hazardous-load approval rules.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE shipment_manifests (
  manifest_id NUMBER PRIMARY KEY, vehicle_type VARCHAR2(20),
  cargo_weight_kg NUMBER, hazardous_flag CHAR(1)); -- N = normal, Y = hazardous, A = hazardous approved

CREATE OR REPLACE TRIGGER trg_cargo_load_limit
BEFORE INSERT OR UPDATE ON shipment_manifests
FOR EACH ROW
BEGIN
  IF :NEW.vehicle_type = 'MINI_VAN' AND :NEW.cargo_weight_kg > 1200 THEN
    RAISE_APPLICATION_ERROR(-20113, 'MINI_VAN cannot carry more than 1200 kg');
  ELSIF :NEW.vehicle_type = 'HEAVY_TRUCK' AND :NEW.cargo_weight_kg > 18000 THEN
    RAISE_APPLICATION_ERROR(-20113, 'HEAVY_TRUCK cannot carry more than 18000 kg');
  ELSIF :NEW.vehicle_type = 'HEAVY_TRUCK' AND :NEW.hazardous_flag = 'Y' THEN
    RAISE_APPLICATION_ERROR(-20113, 'Hazardous cargo needs approval');
  END IF;
END;
/
INSERT INTO shipment_manifests VALUES (1, 'MINI_VAN', 1000, 'N');
INSERT INTO shipment_manifests VALUES (2, 'MINI_VAN', 1500, 'N');
INSERT INTO shipment_manifests VALUES (3, 'HEAVY_TRUCK', 20000, 'N');
INSERT INTO shipment_manifests VALUES (4, 'HEAVY_TRUCK', 15000, 'Y');
INSERT INTO shipment_manifests VALUES (5, 'HEAVY_TRUCK', 15000, 'A');

-- POSTGRESQL FORMAT
CREATE TABLE shipment_manifests (
  manifest_id NUMERIC PRIMARY KEY, vehicle_type VARCHAR(20),
  cargo_weight_kg NUMERIC, hazardous_flag CHAR(1));

CREATE OR REPLACE FUNCTION trg_cargo_load_limit_fn()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.vehicle_type = 'MINI_VAN' AND NEW.cargo_weight_kg > 1200 THEN
    RAISE EXCEPTION 'MINI_VAN cannot carry more than 1200 kg';
  ELSIF NEW.vehicle_type = 'HEAVY_TRUCK' AND NEW.cargo_weight_kg > 18000 THEN
    RAISE EXCEPTION 'HEAVY_TRUCK cannot carry more than 18000 kg';
  ELSIF NEW.vehicle_type = 'HEAVY_TRUCK' AND NEW.hazardous_flag = 'Y' THEN
    RAISE EXCEPTION 'Hazardous cargo needs approval';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_cargo_load_limit
BEFORE INSERT OR UPDATE ON shipment_manifests
FOR EACH ROW EXECUTE FUNCTION trg_cargo_load_limit_fn();
INSERT INTO shipment_manifests VALUES (1, 'MINI_VAN', 1000, 'N');
-- The next three rows fail validation; the approved hazardous load is allowed.
INSERT INTO shipment_manifests VALUES (2, 'MINI_VAN', 1500, 'N');
INSERT INTO shipment_manifests VALUES (3, 'HEAVY_TRUCK', 20000, 'N');
INSERT INTO shipment_manifests VALUES (4, 'HEAVY_TRUCK', 15000, 'Y');
INSERT INTO shipment_manifests VALUES (5, 'HEAVY_TRUCK', 15000, 'A');
