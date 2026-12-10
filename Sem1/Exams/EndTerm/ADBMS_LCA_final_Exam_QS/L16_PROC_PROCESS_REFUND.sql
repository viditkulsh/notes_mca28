-- L16. PROC_PROCESS_REFUND - restocking fee and refund amount
-- Question: Write a procedure using IN, IN OUT, and OUT parameters to calculate an order refund and waive fees for defective items.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE order_returns (order_id NUMBER PRIMARY KEY, order_amt NUMBER, item_category VARCHAR2(20));
INSERT INTO order_returns VALUES (1, 1000, 'DEFECTIVE');
INSERT INTO order_returns VALUES (2, 2000, 'ELECTRONICS');

CREATE OR REPLACE PROCEDURE proc_process_refund (
  p_order_id IN NUMBER, p_restock_fee_pct IN OUT NUMBER, p_refund_amt OUT NUMBER) IS
  v_amt NUMBER;
  v_cat VARCHAR2(20);
BEGIN
  SELECT order_amt, item_category INTO v_amt, v_cat FROM order_returns WHERE order_id = p_order_id;
  IF v_cat = 'DEFECTIVE' THEN
    p_restock_fee_pct := 0;
  END IF;
  p_refund_amt := v_amt - (v_amt * p_restock_fee_pct / 100);
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    DBMS_OUTPUT.PUT_LINE('Order id not found');
    p_refund_amt := NULL;
END;
/
DECLARE
  v_fee NUMBER;
  v_refund NUMBER;
BEGIN
  v_fee := 10; proc_process_refund(1, v_fee, v_refund);
  DBMS_OUTPUT.PUT_LINE('Fee = ' || v_fee || '% Refund = ' || v_refund);
  v_fee := 10; proc_process_refund(2, v_fee, v_refund);
  DBMS_OUTPUT.PUT_LINE('Fee = ' || v_fee || '% Refund = ' || v_refund);
  v_fee := 10; proc_process_refund(99, v_fee, v_refund);
END;
/

-- POSTGRESQL FORMAT
CREATE TABLE order_returns (order_id NUMERIC PRIMARY KEY, order_amt NUMERIC, item_category VARCHAR(20));
INSERT INTO order_returns VALUES (1, 1000, 'DEFECTIVE');
INSERT INTO order_returns VALUES (2, 2000, 'ELECTRONICS');

CREATE OR REPLACE PROCEDURE proc_process_refund(
  IN p_order_id NUMERIC, INOUT p_restock_fee_pct NUMERIC, OUT p_refund_amt NUMERIC)
LANGUAGE plpgsql AS $$
DECLARE
  v_amt NUMERIC;
  v_cat VARCHAR(20);
BEGIN
  SELECT order_amt, item_category INTO v_amt, v_cat
  FROM order_returns WHERE order_id = p_order_id;
  IF NOT FOUND THEN
    RAISE NOTICE 'Order id not found';
    p_refund_amt := NULL;
    RETURN;
  END IF;
  IF v_cat = 'DEFECTIVE' THEN p_restock_fee_pct := 0; END IF;
  p_refund_amt := v_amt - (v_amt * p_restock_fee_pct / 100);
END;
$$;
CALL proc_process_refund(1, 10, NULL);
CALL proc_process_refund(2, 10, NULL);
CALL proc_process_refund(99, 10, NULL);
