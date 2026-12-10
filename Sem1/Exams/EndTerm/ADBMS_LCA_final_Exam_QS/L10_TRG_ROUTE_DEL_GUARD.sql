-- L10. TRG_ROUTE_DEL_GUARD - block deleting more than 2 routes
-- Question: Write a compound trigger that blocks deleting more than 2 routes in one statement.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE active_routes (
  route_id NUMBER PRIMARY KEY, origin VARCHAR2(20), destination VARCHAR2(20), active_buses NUMBER);
INSERT INTO active_routes VALUES (1, 'Pune', 'Mumbai', 10);
INSERT INTO active_routes VALUES (2, 'Pune', 'Nashik', 6);
INSERT INTO active_routes VALUES (3, 'Pune', 'Nagpur', 4);
INSERT INTO active_routes VALUES (4, 'Pune', 'Goa', 5);

CREATE OR REPLACE TRIGGER trg_route_del_guard
FOR DELETE ON active_routes
COMPOUND TRIGGER
  v_cnt NUMBER := 0;
  BEFORE EACH ROW IS
  BEGIN
    v_cnt := v_cnt + 1;
  END BEFORE EACH ROW;
  AFTER STATEMENT IS
  BEGIN
    IF v_cnt > 2 THEN
      RAISE_APPLICATION_ERROR(-20123, 'Cannot delete more than 2 routes in one statement');
    END IF;
  END AFTER STATEMENT;
END trg_route_del_guard;
/
DELETE FROM active_routes WHERE route_id = 1; -- single row: allowed
DELETE FROM active_routes WHERE route_id > 1; -- 3 rows: blocked
SELECT * FROM active_routes; -- routes 2, 3, 4 still present

-- POSTGRESQL FORMAT
CREATE TABLE active_routes (
  route_id NUMERIC PRIMARY KEY, origin VARCHAR(20), destination VARCHAR(20), active_buses NUMERIC);
INSERT INTO active_routes VALUES (1, 'Pune', 'Mumbai', 10);
INSERT INTO active_routes VALUES (2, 'Pune', 'Nashik', 6);
INSERT INTO active_routes VALUES (3, 'Pune', 'Nagpur', 4);
INSERT INTO active_routes VALUES (4, 'Pune', 'Goa', 5);

CREATE OR REPLACE FUNCTION trg_route_del_guard_fn()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_cnt INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM deleted_rows;
  IF v_cnt > 2 THEN
    RAISE EXCEPTION 'Cannot delete more than 2 routes in one statement';
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER trg_route_del_guard
AFTER DELETE ON active_routes
REFERENCING OLD TABLE AS deleted_rows
FOR EACH STATEMENT EXECUTE FUNCTION trg_route_del_guard_fn();
DELETE FROM active_routes WHERE route_id = 1; -- allowed
DELETE FROM active_routes WHERE route_id > 1; -- blocked; delete is rolled back
SELECT * FROM active_routes;
