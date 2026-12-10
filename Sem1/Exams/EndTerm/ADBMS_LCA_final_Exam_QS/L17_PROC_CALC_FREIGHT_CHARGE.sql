-- L17. PROC_CALC_FREIGHT_CHARGE - fuel surcharge and total tariff
-- Question: Write a procedure using IN, IN OUT, and OUT parameters to calculate freight tariff with a distance-based fuel surcharge.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE cargo_orders (ship_id NUMBER PRIMARY KEY, distance_km NUMBER, weight_tons NUMBER);
INSERT INTO cargo_orders VALUES (1, 600, 2);
INSERT INTO cargo_orders VALUES (2, 300, 4);

CREATE OR REPLACE PROCEDURE proc_calc_freight_charge (
  p_ship_id IN NUMBER, p_fuel_surcharge IN OUT NUMBER, p_total_tariff OUT NUMBER) IS
  v_km NUMBER;
  v_ton NUMBER;
  v_base NUMBER;
BEGIN
  SELECT distance_km, weight_tons INTO v_km, v_ton FROM cargo_orders WHERE ship_id = p_ship_id;
  IF v_km > 500 THEN p_fuel_surcharge := p_fuel_surcharge + 2; END IF;
  v_base := v_km * v_ton * 10;
  p_total_tariff := v_base + (v_base * p_fuel_surcharge / 100);
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    DBMS_OUTPUT.PUT_LINE('Invalid shipment id: ' || p_ship_id);
    p_total_tariff := NULL;
END;
/
DECLARE
  v_sur NUMBER;
  v_tot NUMBER;
BEGIN
  v_sur := 5; proc_calc_freight_charge(1, v_sur, v_tot);
  DBMS_OUTPUT.PUT_LINE('Surcharge = ' || v_sur || '% Tariff = ' || v_tot);
  v_sur := 5; proc_calc_freight_charge(2, v_sur, v_tot);
  DBMS_OUTPUT.PUT_LINE('Surcharge = ' || v_sur || '% Tariff = ' || v_tot);
  v_sur := 5; proc_calc_freight_charge(99, v_sur, v_tot);
END;
/

-- POSTGRESQL FORMAT
CREATE TABLE cargo_orders (ship_id NUMERIC PRIMARY KEY, distance_km NUMERIC, weight_tons NUMERIC);
INSERT INTO cargo_orders VALUES (1, 600, 2);
INSERT INTO cargo_orders VALUES (2, 300, 4);

CREATE OR REPLACE PROCEDURE proc_calc_freight_charge(
  IN p_ship_id NUMERIC, INOUT p_fuel_surcharge NUMERIC, OUT p_total_tariff NUMERIC)
LANGUAGE plpgsql AS $$
DECLARE
  v_km NUMERIC;
  v_ton NUMERIC;
  v_base NUMERIC;
BEGIN
  SELECT distance_km, weight_tons INTO v_km, v_ton
  FROM cargo_orders WHERE ship_id = p_ship_id;
  IF NOT FOUND THEN
    RAISE NOTICE 'Invalid shipment id: %', p_ship_id;
    p_total_tariff := NULL;
    RETURN;
  END IF;
  IF v_km > 500 THEN p_fuel_surcharge := p_fuel_surcharge + 2; END IF;
  v_base := v_km * v_ton * 10;
  p_total_tariff := v_base + (v_base * p_fuel_surcharge / 100);
END;
$$;
CALL proc_calc_freight_charge(1, 5, NULL);
CALL proc_calc_freight_charge(2, 5, NULL);
CALL proc_calc_freight_charge(99, 5, NULL);
