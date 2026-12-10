-- L20. PROC_FLAG_DELAYED_SHIPMENTS - top 5 most delayed shipments
-- Question: Use an explicit cursor to flag the 5 most delayed shipments with delays over 12 hours.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE active_deliveries (
  shipment_id NUMBER PRIMARY KEY, destination VARCHAR2(20), delay_hours NUMBER);
CREATE TABLE sla_breach_escalations (
  shipment_id NUMBER, destination VARCHAR2(20), delay_hours NUMBER);
INSERT INTO active_deliveries VALUES (1, 'Pune', 5);
INSERT INTO active_deliveries VALUES (2, 'Mumbai', 14);
INSERT INTO active_deliveries VALUES (3, 'Delhi', 30);
INSERT INTO active_deliveries VALUES (4, 'Nagpur', 20);
INSERT INTO active_deliveries VALUES (5, 'Goa', 13);
INSERT INTO active_deliveries VALUES (6, 'Surat', 50);
INSERT INTO active_deliveries VALUES (7, 'Indore', 8);
INSERT INTO active_deliveries VALUES (8, 'Jaipur', 40);

CREATE OR REPLACE PROCEDURE proc_flag_delayed_shipments IS
  CURSOR c_del IS
    SELECT shipment_id, destination, delay_hours
    FROM active_deliveries
    WHERE delay_hours > 12
    ORDER BY delay_hours DESC;
  r c_del%ROWTYPE;
BEGIN
  OPEN c_del;
  LOOP
    FETCH c_del INTO r;
    EXIT WHEN c_del%NOTFOUND OR c_del%ROWCOUNT > 5;
    INSERT INTO sla_breach_escalations VALUES (r.shipment_id, r.destination, r.delay_hours);
  END LOOP;
  CLOSE c_del;
  COMMIT;
END;
/
EXEC proc_flag_delayed_shipments;
SELECT * FROM sla_breach_escalations;

-- POSTGRESQL FORMAT
CREATE TABLE active_deliveries (
  shipment_id NUMERIC PRIMARY KEY, destination VARCHAR(20), delay_hours NUMERIC);
CREATE TABLE sla_breach_escalations (
  shipment_id NUMERIC, destination VARCHAR(20), delay_hours NUMERIC);
INSERT INTO active_deliveries VALUES (1, 'Pune', 5);
INSERT INTO active_deliveries VALUES (2, 'Mumbai', 14);
INSERT INTO active_deliveries VALUES (3, 'Delhi', 30);
INSERT INTO active_deliveries VALUES (4, 'Nagpur', 20);
INSERT INTO active_deliveries VALUES (5, 'Goa', 13);
INSERT INTO active_deliveries VALUES (6, 'Surat', 50);
INSERT INTO active_deliveries VALUES (7, 'Indore', 8);
INSERT INTO active_deliveries VALUES (8, 'Jaipur', 40);

CREATE OR REPLACE PROCEDURE proc_flag_delayed_shipments()
LANGUAGE plpgsql AS $$
DECLARE
  c_del CURSOR FOR
    SELECT shipment_id, destination, delay_hours FROM active_deliveries
    WHERE delay_hours > 12 ORDER BY delay_hours DESC;
  r RECORD;
  v_count INTEGER := 0;
BEGIN
  OPEN c_del;
  LOOP
    FETCH c_del INTO r;
    EXIT WHEN NOT FOUND;
    v_count := v_count + 1;
    EXIT WHEN v_count > 5;
    INSERT INTO sla_breach_escalations VALUES (r.shipment_id, r.destination, r.delay_hours);
  END LOOP;
  CLOSE c_del;
END;
$$;
CALL proc_flag_delayed_shipments();
SELECT * FROM sla_breach_escalations;
