-- L19. PROC_ESCALATE_HIGH_VALUE_TXNS - top 5 wire transfers above Rs.5,00,000
-- Question: Use an explicit cursor to escalate the top 5 wire transfers above Rs. 5,00,000.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE daily_wire_transfers (
  transfer_id NUMBER PRIMARY KEY, sender_name VARCHAR2(30), transfer_amt NUMBER);
CREATE TABLE rbi_compliance_audit (
  transfer_id NUMBER, sender_name VARCHAR2(30), transfer_amt NUMBER);
INSERT INTO daily_wire_transfers VALUES (1, 'Ravi', 900000);
INSERT INTO daily_wire_transfers VALUES (2, 'Anita', 450000);
INSERT INTO daily_wire_transfers VALUES (3, 'Kiran', 700000);
INSERT INTO daily_wire_transfers VALUES (4, 'Meera', 1200000);
INSERT INTO daily_wire_transfers VALUES (5, 'Sunil', 550000);
INSERT INTO daily_wire_transfers VALUES (6, 'Pooja', 600000);
INSERT INTO daily_wire_transfers VALUES (7, 'Dev', 800000);
INSERT INTO daily_wire_transfers VALUES (8, 'Asha', 300000);

CREATE OR REPLACE PROCEDURE proc_escalate_high_value_txns IS
  CURSOR c_wire IS
    SELECT transfer_id, sender_name, transfer_amt
    FROM daily_wire_transfers
    WHERE transfer_amt > 500000
    ORDER BY transfer_amt DESC;
  r c_wire%ROWTYPE;
BEGIN
  OPEN c_wire;
  LOOP
    FETCH c_wire INTO r;
    EXIT WHEN c_wire%NOTFOUND OR c_wire%ROWCOUNT > 5;
    INSERT INTO rbi_compliance_audit VALUES (r.transfer_id, r.sender_name, r.transfer_amt);
    DBMS_OUTPUT.PUT_LINE('Escalated #' || c_wire%ROWCOUNT || ': ' || r.sender_name || ' - ' || r.transfer_amt);
  END LOOP;
  IF c_wire%ISOPEN THEN CLOSE c_wire; END IF;
  COMMIT;
END;
/
EXEC proc_escalate_high_value_txns;
SELECT * FROM rbi_compliance_audit;

-- POSTGRESQL FORMAT
CREATE TABLE daily_wire_transfers (
  transfer_id NUMERIC PRIMARY KEY, sender_name VARCHAR(30), transfer_amt NUMERIC);
CREATE TABLE rbi_compliance_audit (
  transfer_id NUMERIC, sender_name VARCHAR(30), transfer_amt NUMERIC);
INSERT INTO daily_wire_transfers VALUES (1, 'Ravi', 900000);
INSERT INTO daily_wire_transfers VALUES (2, 'Anita', 450000);
INSERT INTO daily_wire_transfers VALUES (3, 'Kiran', 700000);
INSERT INTO daily_wire_transfers VALUES (4, 'Meera', 1200000);
INSERT INTO daily_wire_transfers VALUES (5, 'Sunil', 550000);
INSERT INTO daily_wire_transfers VALUES (6, 'Pooja', 600000);
INSERT INTO daily_wire_transfers VALUES (7, 'Dev', 800000);
INSERT INTO daily_wire_transfers VALUES (8, 'Asha', 300000);

CREATE OR REPLACE PROCEDURE proc_escalate_high_value_txns()
LANGUAGE plpgsql AS $$
DECLARE
  c_wire CURSOR FOR
    SELECT transfer_id, sender_name, transfer_amt FROM daily_wire_transfers
    WHERE transfer_amt > 500000 ORDER BY transfer_amt DESC;
  r RECORD;
  v_count INTEGER := 0;
BEGIN
  OPEN c_wire;
  LOOP
    FETCH c_wire INTO r;
    EXIT WHEN NOT FOUND;
    v_count := v_count + 1;
    EXIT WHEN v_count > 5;
    INSERT INTO rbi_compliance_audit VALUES (r.transfer_id, r.sender_name, r.transfer_amt);
    RAISE NOTICE 'Escalated #%: % - %', v_count, r.sender_name, r.transfer_amt;
  END LOOP;
  CLOSE c_wire;
END;
$$;
CALL proc_escalate_high_value_txns();
SELECT * FROM rbi_compliance_audit;
