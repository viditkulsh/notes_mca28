-- L14. PROC_LOG_VEHICLE_SERVICE - maintenance log with service due flag
-- Question: Write a procedure to log vehicle service, update cumulative mileage and expense, and flag service due.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE fleet_maintenance (
  veh_id NUMBER PRIMARY KEY, reg_no VARCHAR2(20), total_km NUMBER,
  cumulative_expense NUMBER, service_due VARCHAR2(3));

CREATE OR REPLACE PROCEDURE proc_log_vehicle_service (
  p_veh_id NUMBER, p_reg_no VARCHAR2, p_km_added NUMBER, p_cost NUMBER) IS
  v_km NUMBER;
BEGIN
  SELECT total_km INTO v_km FROM fleet_maintenance WHERE veh_id = p_veh_id;
  UPDATE fleet_maintenance
  SET total_km = v_km + p_km_added,
      cumulative_expense = cumulative_expense + p_cost,
      service_due = CASE WHEN v_km + p_km_added > 10000 THEN 'YES' ELSE 'NO' END
  WHERE veh_id = p_veh_id;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    INSERT INTO fleet_maintenance
    VALUES (p_veh_id, p_reg_no, p_km_added, p_cost,
            CASE WHEN p_km_added > 10000 THEN 'YES' ELSE 'NO' END);
END;
/
EXEC proc_log_vehicle_service(1, 'MH12AB1234', 6000, 2500);
EXEC proc_log_vehicle_service(1, 'MH12AB1234', 5000, 1500);
SELECT * FROM fleet_maintenance;

-- POSTGRESQL FORMAT
CREATE TABLE fleet_maintenance (
  veh_id NUMERIC PRIMARY KEY, reg_no VARCHAR(20), total_km NUMERIC,
  cumulative_expense NUMERIC, service_due VARCHAR(3));

CREATE OR REPLACE PROCEDURE proc_log_vehicle_service(
  p_veh_id NUMERIC, p_reg_no VARCHAR, p_km_added NUMERIC, p_cost NUMERIC)
LANGUAGE plpgsql AS $$
DECLARE
  v_km NUMERIC;
BEGIN
  SELECT total_km INTO v_km FROM fleet_maintenance WHERE veh_id = p_veh_id;
  IF FOUND THEN
    UPDATE fleet_maintenance
    SET total_km = v_km + p_km_added,
        cumulative_expense = cumulative_expense + p_cost,
        service_due = CASE WHEN v_km + p_km_added > 10000 THEN 'YES' ELSE 'NO' END
    WHERE veh_id = p_veh_id;
  ELSE
    INSERT INTO fleet_maintenance VALUES
      (p_veh_id, p_reg_no, p_km_added, p_cost,
       CASE WHEN p_km_added > 10000 THEN 'YES' ELSE 'NO' END);
  END IF;
END;
$$;
CALL proc_log_vehicle_service(1, 'MH12AB1234', 6000, 2500);
CALL proc_log_vehicle_service(1, 'MH12AB1234', 5000, 1500);
SELECT * FROM fleet_maintenance;
