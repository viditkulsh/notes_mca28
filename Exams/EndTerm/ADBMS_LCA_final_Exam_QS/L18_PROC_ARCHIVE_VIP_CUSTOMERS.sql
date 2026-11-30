-- L18. PROC_ARCHIVE_VIP_CUSTOMERS - top 5 spenders to VIP table (your assignment)
-- Question: Use an explicit cursor to archive the top 5 highest-spending customers into the VIP rewards table.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE customer_lifetime_value (
  customer_id NUMBER PRIMARY KEY, customer_name VARCHAR2(50), total_spend NUMBER);
CREATE TABLE vip_rewards_tier (
  customer_id NUMBER PRIMARY KEY, customer_name VARCHAR2(50), total_spend NUMBER);
INSERT INTO customer_lifetime_value VALUES (1, 'Amit', 25000);
INSERT INTO customer_lifetime_value VALUES (2, 'Neha', 90000);
INSERT INTO customer_lifetime_value VALUES (3, 'Raj', 45000);
INSERT INTO customer_lifetime_value VALUES (4, 'Sara', 70000);
INSERT INTO customer_lifetime_value VALUES (5, 'Vikas', 15000);
INSERT INTO customer_lifetime_value VALUES (6, 'Priya', 60000);
INSERT INTO customer_lifetime_value VALUES (7, 'Karan', 82000);

CREATE OR REPLACE PROCEDURE proc_archive_vip_customers IS
  CURSOR c_vip IS
    SELECT customer_id, customer_name, total_spend
    FROM customer_lifetime_value
    ORDER BY total_spend DESC;
  r c_vip%ROWTYPE;
BEGIN
  OPEN c_vip;
  LOOP
    FETCH c_vip INTO r;
    EXIT WHEN c_vip%NOTFOUND OR c_vip%ROWCOUNT > 5;
    INSERT INTO vip_rewards_tier VALUES (r.customer_id, r.customer_name, r.total_spend);
    DBMS_OUTPUT.PUT_LINE('ID: ' || r.customer_id || ', Name: ' || r.customer_name || ', Spend: ' || r.total_spend);
  END LOOP;
  CLOSE c_vip;
  COMMIT;
END;
/
EXEC proc_archive_vip_customers;
SELECT * FROM vip_rewards_tier; -- 5 rows

-- POSTGRESQL FORMAT
CREATE TABLE customer_lifetime_value (
  customer_id NUMERIC PRIMARY KEY, customer_name VARCHAR(50), total_spend NUMERIC);
CREATE TABLE vip_rewards_tier (
  customer_id NUMERIC PRIMARY KEY, customer_name VARCHAR(50), total_spend NUMERIC);
INSERT INTO customer_lifetime_value VALUES (1, 'Amit', 25000);
INSERT INTO customer_lifetime_value VALUES (2, 'Neha', 90000);
INSERT INTO customer_lifetime_value VALUES (3, 'Raj', 45000);
INSERT INTO customer_lifetime_value VALUES (4, 'Sara', 70000);
INSERT INTO customer_lifetime_value VALUES (5, 'Vikas', 15000);
INSERT INTO customer_lifetime_value VALUES (6, 'Priya', 60000);
INSERT INTO customer_lifetime_value VALUES (7, 'Karan', 82000);

CREATE OR REPLACE PROCEDURE proc_archive_vip_customers()
LANGUAGE plpgsql AS $$
DECLARE
  c_vip CURSOR FOR
    SELECT customer_id, customer_name, total_spend
    FROM customer_lifetime_value ORDER BY total_spend DESC;
  r RECORD;
  v_count INTEGER := 0;
BEGIN
  OPEN c_vip;
  LOOP
    FETCH c_vip INTO r;
    EXIT WHEN NOT FOUND;
    v_count := v_count + 1;
    EXIT WHEN v_count > 5;
    INSERT INTO vip_rewards_tier VALUES (r.customer_id, r.customer_name, r.total_spend);
    RAISE NOTICE 'ID: %, Name: %, Spend: %', r.customer_id, r.customer_name, r.total_spend;
  END LOOP;
  CLOSE c_vip;
END;
$$;
CALL proc_archive_vip_customers();
SELECT * FROM vip_rewards_tier;
