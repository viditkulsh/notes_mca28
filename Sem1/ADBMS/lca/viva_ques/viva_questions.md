# ADBMS LCA — Viva Questions

Viva questions with short answers for the 30 lab programs in [../oracle/](../oracle/) and [../postgres/](../postgres/). Sections 1–11 cover the concepts behind each type of program. Section 12 asks about each program by number. Section 13 has tricky and output-based questions.

> Student-prepared, not an official question bank. The answers are short on purpose: say them in your own words, then expand if the examiner asks.

## Contents

- [1. PL/SQL Basics](#1-plsql-basics)
- [2. Row-Level Triggers](#2-row-level-triggers) — Q1, Q3, Q5, Q7, Q9, Q11, Q13
- [3. Statement-Level and Compound Triggers](#3-statement-level-and-compound-triggers) — Q15, Q17, Q19, Q21
- [4. Stored Procedures and Parameter Modes](#4-stored-procedures-and-parameter-modes) — Q2, Q4, Q6, Q8, Q10, Q12
- [5. Exception Handling](#5-exception-handling) — Q8, Q10, Q12, Q26, Q28, Q30
- [6. Explicit Cursors](#6-explicit-cursors) — Q22, Q24, Q26
- [7. String Functions and Parsing](#7-string-functions-and-parsing) — Q23, Q25, Q27, Q29
- [8. User-Defined Functions](#8-user-defined-functions) — Q28, Q30
- [9. Indexes and EXPLAIN PLAN](#9-indexes-and-explain-plan) — Q14, Q16
- [10. Optimizer, Statistics and Histograms](#10-optimizer-statistics-and-histograms) — Q18, Q20
- [11. Oracle vs PostgreSQL](#11-oracle-vs-postgresql)
- [12. Questions on Each Program](#12-questions-on-each-program)
- [13. Tricky and Output-Based Questions](#13-tricky-and-output-based-questions)

---

## 1. PL/SQL Basics

**1. What is PL/SQL?**

Oracle's procedural extension of SQL. It adds variables, IF/LOOP, exception handling, and lets you store code in the database as procedures, functions, triggers and packages. The PostgreSQL equivalent is PL/pgSQL.

**2. What is the structure of a PL/SQL block?**

`DECLARE` (optional: variables, cursors) → `BEGIN` (mandatory: statements) → `EXCEPTION` (optional: error handlers) → `END;`

**3. Anonymous block vs named block?**

An anonymous block has no name, is not stored, and runs once (the test block in Q8, the parsing scripts in Q25, Q27, Q29). A named block (procedure, function, trigger) is compiled, stored in the data dictionary and reused.

**4. Difference between SQL and PL/SQL?**

SQL is declarative and runs one statement at a time. PL/SQL is procedural: a whole block with many statements goes to the server in one call, so there are fewer network round trips.

**5. Why do we write `set serveroutput on`?**

`DBMS_OUTPUT.PUT_LINE` only writes into a buffer. SQL*Plus / SQL Developer shows that buffer only when `serveroutput` is on.

**6. What is `DBMS_OUTPUT.PUT_LINE`?**

A procedure in the built-in `DBMS_OUTPUT` package that prints a line of text, used for messages and debugging. PostgreSQL uses `RAISE NOTICE`.

**7. What is the `/` after a PL/SQL block?**

It tells SQL*Plus to run the block in the buffer. Semicolons inside the block do not end it, because they end PL/SQL statements, not the block.

**8. What does `exec` do?**

It is SQL*Plus shorthand for `BEGIN proc(...); END;`.

**9. What are `%TYPE` and `%ROWTYPE`?**

`%TYPE` copies the datatype of a column or variable, e.g. `v_amt ORDER_RETURNS.order_amt%TYPE`. `%ROWTYPE` declares a record with all columns of a table or cursor, e.g. `v_txn c_txn%ROWTYPE` in Q22. If the column type changes later, the code still works.

**10. What are the rules of `SELECT ... INTO`?**

The query must return exactly one row. 0 rows raises `NO_DATA_FOUND`; more than 1 raises `TOO_MANY_ROWS`.

**11. Difference between `:=` and `=`?**

`:=` assigns a value; `=` compares.

**12. What is `DUAL`?**

A one-row, one-column dummy table in Oracle, used to `SELECT` an expression or function, e.g. `select FN_COMPARE_ACCOUNT_YIELD(101, 102) from dual;` PostgreSQL does not need a `FROM` clause.

**13. What loops are there in PL/SQL?**

Basic `LOOP ... EXIT WHEN ... END LOOP`, `WHILE` loop, numeric `FOR i IN 1..n` (Q14 data load), and cursor `FOR r IN (select ...)` loop (Q23, Q25).

**14. What is `RETURNING ... INTO` (Q2, Q6)?**

It returns column values of the row just updated or inserted, so no extra `SELECT` is needed: `update ... returning principal, maturity_amt into v_principal, v_maturity;`

**15. Where did you use `COMMIT`, and why not in triggers?**

After bulk loads and inside the cursor procedures, to save the rows. A trigger cannot `COMMIT` or `ROLLBACK` (ORA-04092), because it is part of the triggering statement's transaction.

**16. What does `dbms_random.value(1, 1001)` return?**

A random decimal ≥ 1 and < 1001. `trunc()` makes it a whole number from 1 to 1000. PostgreSQL's `random()` returns 0 ≤ x < 1.

**17. What is a package?**

A group of related procedures, functions, variables and cursors with a specification (public part) and a body (code). `DBMS_OUTPUT`, `DBMS_STATS` and `DBMS_RANDOM` are built-in packages.

**18. What is statement-level atomicity?**

If one SQL statement fails, Oracle undoes only that statement's changes; earlier statements in the transaction stay. That is why rows from valid inserts remain after an invalid insert fails.

---

## 2. Row-Level Triggers

Programs: Q1, Q3, Q5 (duplicate checks), Q7, Q9, Q11, Q13 (business rules).

**1. What is a trigger?**

A named PL/SQL block stored in the database that runs automatically when an event happens on a table: `INSERT`, `UPDATE` or `DELETE` (also DDL and database events). You cannot call it directly.

**2. Trigger vs procedure?**

| Trigger | Procedure |
| --- | --- |
| Fires automatically on an event | Called explicitly (`EXEC`, `CALL`) |
| No parameters | Can take IN / OUT / IN OUT parameters |
| Cannot `COMMIT` | Can `COMMIT` |

**3. What are the types of triggers?**

- Timing: `BEFORE`, `AFTER`, `INSTEAD OF` (on views)
- Level: row-level (`FOR EACH ROW`) and statement-level
- Event: `INSERT`, `UPDATE`, `DELETE`, or a combination
- Others: compound triggers, DDL triggers (`CREATE`, `DROP`), system triggers (`LOGON`, `STARTUP`)

**4. Row-level vs statement-level trigger?**

A row-level trigger fires once for every affected row. A statement-level trigger fires once per statement, even if it affects 0 rows.

**5. BEFORE vs AFTER trigger?**

A `BEFORE` trigger runs before the row is written, so it can validate and change `:NEW` (Q9 sets `net_payable`). An `AFTER` trigger runs after the change and is used for auditing and logging; it cannot change `:NEW` (ORA-04084).

**6. What are `:NEW` and `:OLD`?**

Pseudo-records holding the row's new and old values.
| Event | `:NEW` | `:OLD` |
| --- | --- | --- |
| INSERT | new row | NULL |
| UPDATE | new values | old values |
| DELETE | NULL | deleted row |

PostgreSQL writes them as `NEW` and `OLD`, without the colon.

**7. Why is there a colon before `NEW`?**

Inside the trigger body they work like bind variables. In the trigger's `WHEN` clause they are written without the colon.

**8. What is `RAISE_APPLICATION_ERROR`?**

A built-in procedure that raises your own error with a number from -20000 to -20999 and a message (up to 2048 bytes). It stops the statement and rolls back its changes, and the client sees `ORA-20101: PAN or Mobile already registered`.

**9. Why must the number be between -20000 and -20999?**

Oracle reserves that range for user-defined application errors. All other numbers belong to Oracle's own errors.

**10. What happens to the row when the trigger raises an error?**

The whole triggering statement fails and is rolled back, including anything the trigger did. Earlier successful statements stay.

**11. Can a trigger contain COMMIT?**

No (ORA-04092). The only exception is a trigger declared with `PRAGMA AUTONOMOUS_TRANSACTION`, which runs in its own separate transaction (used for error logging).

**12. What is a mutating table error (ORA-04091)?**

A row-level trigger tries to read or change the same table that its statement is changing, so the table is in an inconsistent state mid-statement. Fixes: compound trigger, statement-level trigger, or a constraint.

**13. Q1 queries `BANK_CUSTOMERS` inside a trigger on `BANK_CUSTOMERS`. Why no mutating error?**

Oracle allows a `BEFORE INSERT` row trigger to query its own table when the statement is a single-row `INSERT ... VALUES`. With `INSERT ... SELECT` (multi-row) it would raise ORA-04091.

**14. What is the `WHEN` clause in a trigger?**

A condition that decides whether the row trigger body runs at all, e.g. `WHEN (NEW.credit_score < 650)`.

**15. In an `INSERT OR UPDATE` trigger, how do you know which event fired it?**

Oracle: the predicates `INSERTING`, `UPDATING` (or `UPDATING('col')`) and `DELETING`. PostgreSQL: the variable `TG_OP` (`'INSERT'`, `'UPDATE'`, `'DELETE'`).

**16. What is `BEFORE UPDATE OF column`?**

It fires only when that column appears in the `SET` list, e.g. `before update of loan_amt on LOAN_APPLICATIONS`.

**17. How do you disable, enable or drop a trigger?**

`ALTER TRIGGER trg DISABLE;` / `ENABLE;` / `ALTER TABLE t DISABLE ALL TRIGGERS;` / `DROP TRIGGER trg;` In PostgreSQL: `ALTER TABLE t DISABLE TRIGGER trg;` and `DROP TRIGGER trg ON t;`

**18. Where can you see triggers?**

Oracle: `USER_TRIGGERS` (name, event, status, body). PostgreSQL: `information_schema.triggers` or `pg_trigger`.

**19. In what order do triggers fire?**

BEFORE statement → BEFORE row → row is changed and constraints checked → AFTER row → AFTER statement. For two triggers of the same type, use `FOLLOWS` / `PRECEDES` (Oracle 11g+).

**20. What is an INSTEAD OF trigger?**

A trigger on a view that runs instead of the DML, used to make complex (join) views updatable.

**21. Q1, Q3, Q5 check duplicates with a trigger. Is a UNIQUE constraint better?**

Yes. A constraint is declarative, faster, and safe under concurrency. Use a trigger only when the rule cannot be written as a constraint. Even the "ignore spaces and case" rule can be a function-based unique index:
`create unique index ux_pan on BANK_CUSTOMERS(upper(replace(pan_no, ' ', '')));`

**22. Is the trigger's duplicate check safe if two users insert the same PAN at the same time?**

No. Each session cannot see the other's uncommitted row, so both checks pass and both rows are saved. Only a unique index or constraint guarantees no duplicates.

**23. Could Q7, Q11, Q13 use CHECK constraints instead?**

Mostly yes, e.g. `check (tenure_yrs between 1 and 20)` or `check (not (credit_score < 650 and loan_amt > 200000))`. Triggers were used because the question asks for them, and they give custom error numbers and messages and can hold more complex logic.

**24. What restrictions does a trigger have?**

No `COMMIT` / `ROLLBACK` / `SAVEPOINT`, no parameters, cannot be called directly, body size ≤ 32 KB, and an AFTER trigger cannot change `:NEW`.

**25. Why does a PostgreSQL trigger need two objects?**

PostgreSQL first needs a trigger function (`returns trigger`) that contains the logic. Then `CREATE TRIGGER ... EXECUTE FUNCTION fn()` only says when to call it.

**26. What does `return new` mean in a PostgreSQL trigger?**

In a BEFORE row trigger, the returned row is what actually gets inserted or updated. `return null` silently skips that row. In AFTER triggers the return value is ignored, so we write `return null`.

---

## 3. Statement-Level and Compound Triggers

Programs: Q15, Q17, Q19, Q21 (block bulk deletes).

**1. What is a compound trigger?**

An Oracle 11g+ trigger with up to four timing sections in one object: `BEFORE STATEMENT`, `BEFORE EACH ROW`, `AFTER EACH ROW` and `AFTER STATEMENT`. Variables declared at the top are shared by all sections for the duration of one statement.

**2. Why did you use a compound trigger for the delete guards?**

Counting rows needs a row-level section (`v_count := v_count + 1`), and deciding once needs a statement-level section (`if v_count > 2 then raise...`). A compound trigger gives both, with a shared counter.

**3. Can a plain statement-level trigger count the deleted rows?**

No. It cannot see `:OLD` or individual rows. Before 11g you needed three objects: a package variable, a row trigger and a statement trigger.

**4. Where does the counter reset to 0?**

Compound trigger variables are created when each triggering statement starts and destroyed when it ends. Every `DELETE` starts with `v_count = 0`.

**5. Why raise the error in `AFTER STATEMENT` and not in the row section?**

Both work. `AFTER STATEMENT` knows the full count, which is useful for the message. Raising inside the row section as soon as the count crosses the limit stops earlier, which is more efficient.

**6. When the delete is blocked, are only the extra rows kept?**

No. The whole `DELETE` statement is rolled back, so no row is deleted. Rows deleted by earlier statements stay deleted.

**7. What is a transition table in PostgreSQL?**

`REFERENCING OLD TABLE AS deleted_rows` gives a statement-level `AFTER` trigger a temporary table of all rows the statement deleted (PostgreSQL 10+). We count them with `select count(*) from deleted_rows`.

**8. Why is the PostgreSQL delete guard an AFTER trigger?**

Transition tables are only available in `AFTER` triggers. Raising an exception there still aborts the statement and undoes the delete.

**9. Q17 counts only rows where `order_status = 'COMPLETED'`. Why?**

The rule limits deleting completed orders. Cancelled orders do not count towards the limit of 3.

**10. Q17 prints an alert and then raises an error. Is the alert still shown?**

Yes. SQL*Plus prints the `DBMS_OUTPUT` buffer even when the statement fails (tested). In PostgreSQL the `NOTICE` appears just before the `ERROR`.

**11. Does a statement-level DELETE trigger fire when the DELETE matches 0 rows?**

Yes, statement-level triggers always fire once. The count is 0, so the delete is allowed. A row-level trigger would not fire at all.

**12. Can someone get around your delete guard?**

Yes: `TRUNCATE` (DDL, does not fire DELETE triggers), disabling the trigger, or deleting 2 rows at a time in a loop. Real protection also needs privileges (no DELETE grant) and auditing.

**13. DELETE vs TRUNCATE vs DROP?**

| DELETE | TRUNCATE | DROP |
| --- | --- | --- |
| DML, can use WHERE | DDL, removes all rows | DDL, removes the table itself |
| Fires DELETE triggers | No DELETE triggers | No DELETE triggers |
| Can be rolled back | Cannot be rolled back in Oracle (auto-commit) | Table goes to recycle bin in Oracle |
| Slower (logs every row) | Fast, resets the high-water mark | — |

---

## 4. Stored Procedures and Parameter Modes

Programs: Q2, Q4, Q6 (insert-or-update), Q8, Q10, Q12 (IN OUT / OUT parameters).

**1. What is a stored procedure?**

A named PL/SQL block that is compiled and stored in the database and performs an action. It is called with `EXEC`, `CALL` or from another block.

**2. What are the advantages of stored procedures?**

Reuse, speed (compiled once, fewer round trips), security (grant `EXECUTE` without giving table access), and one place to maintain business logic.

**3. What are the parameter modes?**

| Mode | Inside the procedure | Caller passes |
| --- | --- | --- |
| IN (default) | Read-only | Value, literal or variable |
| OUT | Starts as NULL, write the result | Variable only |
| IN OUT | Has the caller's value, can change it | Variable only |

**4. Why is `p_interest_rate` IN OUT in Q8?**

The caller sends a rate, the procedure may raise it to 7.5, and the caller must see the new value. That needs both directions.

**5. Can you pass a literal to an OUT or IN OUT parameter?**

Not in Oracle; it needs a variable to write back into, which is why the Q8, Q10, Q12 tests use a `DECLARE` block. In PostgreSQL you write `call PROC_COMPUTE_EMI(1, 6.5, null);` and the OUT values come back as a result row.

**6. How are parameters passed internally?**

IN is passed by reference. OUT and IN OUT are passed by value: copied back to the caller only when the procedure ends successfully. The `NOCOPY` hint asks for pass-by-reference.

**7. What is an upsert? Which programs do it?**

Insert the row if it does not exist, otherwise update it. Q2 (fixed deposit), Q4 (seller rating), Q6 (vehicle service).

**8. What is a better way to write an upsert in one statement?**

Oracle `MERGE`:
```sql
merge into FIXED_DEPOSITS f
using (select 101 as fd_id from dual) s
on (f.fd_id = s.fd_id)
when matched then
    update set principal = principal + 25000
when not matched then
    insert values (101, 1, 25000, 7, 26750, 'ACTIVE');
```
PostgreSQL: `insert ... on conflict (fd_id) do update set principal = FIXED_DEPOSITS.principal + excluded.principal;`

**9. Why use `count(*)` to check if the row exists?**

`count(*)` always returns exactly one row (0 if nothing matches), so it never raises `NO_DATA_FOUND`. Other ways: `SELECT INTO` with a `NO_DATA_FOUND` handler, or `UPDATE` first and `if sql%rowcount = 0 then insert`.

**10. What are `SQL%ROWCOUNT`, `SQL%FOUND`, `SQL%NOTFOUND`?**

Implicit cursor attributes after the last DML: number of rows affected, TRUE if at least one row was affected, TRUE if none.

**11. In `set principal = principal + p, maturity_amt = (principal + p) * ...`, which `principal` does the second expression use?**

The old value. Every expression in `SET` sees the row as it was before the update, which is why we wrote `(principal + p_principal)` again.

**12. Why a weighted average in Q4 and not a simple average?**

100 orders at 4.5 and 50 new orders at 3.0: the simple average is 3.75, but the weighted average `(4.5×100 + 3×50) / 150 = 4.0` respects that more orders had the higher rating.

**13. Can Q4 divide by zero?**

Yes, if `total_orders + p_orders_cnt = 0`. It should check that `p_orders_cnt > 0` first.

**14. What is the EMI formula used in Q8?**

`EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)`, where `r = annual rate / 12 / 100` and `n` = months. For ₹25,00,000 at 7.5% for 240 months, EMI = ₹20,139.83.

**15. Why does tenure = 0 cause `ZERO_DIVIDE` in Q8?**

`(1 + r)^0 = 1`, so the denominator `1 − 1 = 0`.

**16. What if the interest rate were 0?**

`r = 0` makes the denominator 0, so it also raises `ZERO_DIVIDE` (the correct EMI would be `P / n`). The 7.5% floor in Q8 prevents this.

**17. Procedure vs function?**

| Procedure | Function |
| --- | --- |
| Performs an action | Must `RETURN` one value |
| Called as a statement | Can be used inside SQL (`SELECT`, `WHERE`) |
| Returns values through OUT parameters | Returns through `RETURN` |
| Can do DML freely | Should not do DML if called from SQL |

**18. How do you see a procedure's code or compile errors?**

`USER_SOURCE` (code), `USER_OBJECTS` (status VALID / INVALID), `SHOW ERRORS` (or `USER_ERRORS`) after a failed compile.

**19. When does a procedure become INVALID?**

When an object it depends on changes, e.g. its table is altered or dropped. Oracle recompiles it on the next call, or you run `ALTER PROCEDURE p COMPILE;`.

**20. Why `CREATE OR REPLACE` and not `DROP` then `CREATE`?**

It replaces the code in one step and keeps existing grants.

**21. How do you allow another user to run your procedure?**

`GRANT EXECUTE ON PROC_UPSERT_FIXED_DEPOSIT TO user_name;`

**22. PostgreSQL procedure vs function?**

Procedures (PostgreSQL 11+) are run with `CALL` and can `COMMIT` inside. Functions are used in `SELECT`. OUT parameters in procedures need PostgreSQL 14+.

**23. Why `select ... into strict` in PostgreSQL?**

Without `STRICT`, a `SELECT INTO` that finds no row just sets the variables to NULL. `STRICT` raises `NO_DATA_FOUND` / `TOO_MANY_ROWS`, like Oracle.

---

## 5. Exception Handling

Programs: Q8 (`NO_DATA_FOUND`, `ZERO_DIVIDE`), Q10, Q12, Q28, Q30 (`NO_DATA_FOUND`), Q26 (`WHEN OTHERS` + re-raise).

**1. What is an exception?**

A runtime error. When it happens, control jumps to the `EXCEPTION` section of the block.

**2. What are the types of exceptions?**

- Predefined: have names, e.g. `NO_DATA_FOUND`, `TOO_MANY_ROWS`, `ZERO_DIVIDE`
- Non-predefined: Oracle errors without a name, named with `PRAGMA EXCEPTION_INIT`
- User-defined: declared by you and raised with `RAISE`

**3. Common predefined exceptions and their errors?**

| Exception | Error | When |
| --- | --- | --- |
| `NO_DATA_FOUND` | ORA-01403 | `SELECT INTO` returns 0 rows |
| `TOO_MANY_ROWS` | ORA-01422 | `SELECT INTO` returns > 1 row |
| `ZERO_DIVIDE` | ORA-01476 | Division by zero |
| `DUP_VAL_ON_INDEX` | ORA-00001 | Duplicate in a unique column |
| `VALUE_ERROR` | ORA-06502 | Conversion or size error in PL/SQL |
| `INVALID_NUMBER` | ORA-01722 | Bad string-to-number conversion in SQL |
| `CURSOR_ALREADY_OPEN` | ORA-06511 | Opening an open cursor |
| `INVALID_CURSOR` | ORA-01001 | Fetching from or closing a closed cursor |

**4. What are `SQLCODE` and `SQLERRM`?**

The number and message of the current error, mostly used inside `WHEN OTHERS`, e.g. `dbms_output.put_line(SQLCODE || ' ' || SQLERRM);`

**5. What is `WHEN OTHERS`?**

A handler that catches every exception. It must come last. Good practice: log the error and re-raise it with `RAISE;` (as Q26 does) instead of hiding it.

**6. `RAISE` vs `RAISE_APPLICATION_ERROR`?**

`RAISE` raises a named exception (or re-raises the current one inside a handler). `RAISE_APPLICATION_ERROR` sends your own error number and message to the caller.

**7. How do you write a user-defined exception?**

```sql
declare
    e_low_score exception;
begin
    if v_score < 650 then
        raise e_low_score;
    end if;
exception
    when e_low_score then
        dbms_output.put_line('Score too low');
end;
```

**8. What is `PRAGMA EXCEPTION_INIT`?**

It gives a name to an Oracle error number so you can catch it by name, e.g. `pragma exception_init(e_mutating, -4091);`

**9. What happens if an exception is not handled?**

It passes to the enclosing block, then to the caller. At the top level the error is shown and that statement's work is rolled back.

**10. Why does a cursor `FETCH` not raise `NO_DATA_FOUND`?**

Running out of rows is normal for a cursor, so `FETCH` just sets `%NOTFOUND` to TRUE. Only `SELECT INTO` raises `NO_DATA_FOUND`.

**11. Why handle `NO_DATA_FOUND` in Q28 and Q30, which are called from SELECT?**

If a function called from SQL raises an unhandled `NO_DATA_FOUND`, Oracle quietly returns NULL instead of an error. The handler returns a clear message ('Account not found').

**12. In Q8, does the caller get the changed rate if an exception happens?**

If the exception is handled inside the procedure, the procedure ends normally and OUT / IN OUT values are copied back. If it is unhandled, the caller's variables keep their old values.

**13. If an error happens in the DECLARE section, does the same block's handler catch it?**

No. Errors while declaring variables go to the enclosing block's handler.

**14. PostgreSQL equivalents?**

`division_by_zero`, `no_data_found`, `too_many_rows`, `unique_violation`. Raise with `RAISE EXCEPTION 'msg'`; get details with `SQLSTATE`, `SQLERRM` or `GET STACKED DIAGNOSTICS`.

---

## 6. Explicit Cursors

Programs: Q22 (top 5 wire transfers), Q24 (top 5 VIP customers), Q26 (top 5 delayed shipments).

**1. What is a cursor?**

A pointer to the memory area (context area) that holds a query's result set, so the rows can be processed one by one.

**2. Implicit vs explicit cursor?**

Oracle creates an implicit cursor for every DML statement and `SELECT INTO`; its attributes are `SQL%FOUND`, `SQL%NOTFOUND`, `SQL%ROWCOUNT` (and `SQL%ISOPEN`, always FALSE). An explicit cursor is declared by you for a multi-row query and controlled with OPEN, FETCH, CLOSE.

**3. What are the steps of an explicit cursor?**

DECLARE (`cursor c_txn is select ...`) → OPEN (runs the query) → FETCH (one row into variables, in a loop) → CLOSE (frees memory).

**4. What are the cursor attributes?**

| Attribute | Meaning |
| --- | --- |
| `%ISOPEN` | TRUE if the cursor is open |
| `%FOUND` | TRUE if the last fetch returned a row |
| `%NOTFOUND` | TRUE if the last fetch returned no row |
| `%ROWCOUNT` | Number of rows fetched so far |

**5. In Q22, what does `%ROWCOUNT` count?**

Rows fetched so far, not the total rows of the query. After the 6th successful fetch it is 6, so `exit when c_txn%rowcount > 5` stops after 5 rows are copied.

**6. Why is the `EXIT WHEN` placed right after `FETCH`?**

When a fetch finds no row, the variable still holds the previous row. If the exit came later, the last row would be inserted twice.

**7. Why check `%ISOPEN` before `CLOSE`?**

Closing a cursor that is already closed raises `INVALID_CURSOR` (ORA-01001).

**8. What happens if you open a cursor that is already open?**

`CURSOR_ALREADY_OPEN` (ORA-06511).

**9. Why close cursors at all?**

To free memory. Too many open cursors raises ORA-01000 (maximum open cursors exceeded).

**10. Why does Q26 close the cursor in the exception handler?**

If an error happens mid-loop, the normal `CLOSE` is skipped and the cursor stays open. The handler closes it (if `%ISOPEN`) and then re-raises the error.

**11. Cursor FOR loop vs OPEN / FETCH / CLOSE?**

A cursor FOR loop opens, fetches and closes automatically, with less code (Q23, Q25). Explicit OPEN / FETCH / CLOSE gives more control, like stopping after 5 rows or using the attributes, which the questions require.

**12. What is a parameterised cursor?**

A cursor that takes values when opened: `cursor c(p_min number) is select ... where transfer_amt > p_min;` then `open c(500000);`

**13. Other ways to get the top 5 rows?**

`fetch first 5 rows only` (Oracle 12c+), `select * from (select ... order by amt desc) where rownum <= 5`, `LIMIT 5` in PostgreSQL.

**14. Why is `where rownum <= 5 order by amt desc` wrong?**

`ROWNUM` is assigned before `ORDER BY`, so it takes any 5 rows and then sorts them. The sort must happen in an inner query first.

**15. What if the 5th and 6th rows have the same amount?**

The cursor picks one of them arbitrarily. If ties must be included, use `RANK()` or `DENSE_RANK()`.

**16. What is a REF cursor / `SYS_REFCURSOR`?**

A cursor variable whose query is decided at runtime. It can be passed between procedures or returned to an application.

**17. What is `BULK COLLECT`?**

Fetching many rows into a collection in one call (`fetch c bulk collect into v_tab limit 100;`), much faster than row by row. `FORALL` does the same for DML.

**18. What is `FOR UPDATE` and `WHERE CURRENT OF`?**

`cursor c is select ... for update;` locks the selected rows. `update ... where current of c;` updates the row just fetched.

**19. How are cursors different in PostgreSQL?**

Declared as `c_txn cursor for select ...`. The `FOUND` variable replaces `%NOTFOUND`. There is no `%ROWCOUNT` or `%ISOPEN`, so a counter variable does that job.

---

## 7. String Functions and Parsing

Programs: Q23 (NEFT `|`), Q25 (dispatch `#` and `@`), Q27 (ticket `:` and `/`), Q29 (OTA `~`).

**1. What does `INSTR(str, sub, start, n)` do?**

Returns the position of the n-th occurrence of `sub` in `str`, searching from `start`. Returns 0 if not found. A negative `start` searches backwards from the end.

**2. What does `SUBSTR(str, start, length)` do?**

Returns `length` characters starting at `start`. If `length` is left out, it returns everything to the end. A negative `start` counts from the end.

**3. How do you extract the field between two delimiters?**

`substr(s, p1 + 1, p2 - p1 - 1)`: start just after the first delimiter; the length is the gap between the two delimiters minus 1.

**4. What does "handling variable delimiter positions dynamically" mean?**

The positions are calculated with `INSTR` for every row, so it works whatever the field lengths are (`ORD9` and `ORD123456` both parse correctly).

**5. What does `INITCAP` do?**

Capitalises the first letter of each word and lowercases the rest. Any non-alphanumeric character separates words, so `INITCAP('vikram_rao')` gives `'Vikram_Rao'`. That is why we `REPLACE` the `_` with a space first.

**6. Why UPPER for the courier partner in Q25 and not INITCAP?**

`INITCAP('BlueDart')` gives `'Bluedart'`, breaking the brand's capitals. `UPPER` gives a consistent code like `BLUEDART`.

**7. REPLACE vs TRANSLATE?**

`REPLACE('a_b', '_', ' ')` replaces a whole substring. `TRANSLATE(s, '_-', '  ')` replaces character by character (each `_` and `-` becomes a space).

**8. What does `TO_NUMBER` do? What if the text is not a number?**

Converts text to a number, e.g. `'45000'` → 45000. Invalid text raises ORA-01722 (invalid number).

**9. What happens if a delimiter is missing in a row?**

`INSTR` returns 0, the length becomes negative, and `SUBSTR` returns NULL or a wrong part. Validate first: `if p1 = 0 then` log and skip the row.

**10. Which other string functions do you know?**

`LENGTH`, `TRIM` / `LTRIM` / `RTRIM`, `LPAD` / `RPAD`, `CONCAT` or `||`, `LOWER`, `REGEXP_SUBSTR`, `REGEXP_REPLACE`.

**11. How can REGEXP_SUBSTR do the same job?**

`regexp_substr(raw_msg, '[^|]+', 1, 2)` returns the 2nd field (one or more characters that are not `|`).

**12. What are the PostgreSQL equivalents?**

`strpos(str, sub)` or `position(sub in str)` = `INSTR` (first occurrence only), `substr`, `split_part(str, delim, n)`, `initcap`, `string_to_array`, `regexp_split_to_array`.

**13. Why does the PostgreSQL code use `split_part` in Q23 and Q29?**

PostgreSQL has no `INSTR` with an occurrence number. `split_part(raw_msg, '|', 3)` returns the 3rd field directly.

**14. Why store the parsed values in a separate table?**

First normal form: each column holds one atomic value with the right datatype (amount as NUMBER), so it can be queried, indexed and validated.

**15. Why is Q23 a procedure but Q25, Q27, Q29 anonymous blocks?**

The question wording. A procedure is stored and reusable (can be scheduled daily); an anonymous block is a one-time script.

**16. Can this be done without a PL/SQL loop?**

Yes, with one `INSERT INTO ... SELECT substr(...), instr(...) FROM raw_table`. Set-based SQL is faster than row-by-row loops.

**17. What kind of process is this in data warehousing?**

ETL (Extract, Transform, Load), specifically the cleansing / transform step.

---

## 8. User-Defined Functions

Programs: Q28 (compare account interest), Q30 (seller performance band).

**1. What is a user-defined function?**

A named PL/SQL block that must return exactly one value with `RETURN`. It can be called from SQL (`SELECT`, `WHERE`) or from PL/SQL.

**2. What is a scalar function?**

A function that returns a single value per call; in a `SELECT` it is called once for each row.

**3. What rules must a function follow to be called from SQL?**

Only IN parameters, returns a SQL datatype (BOOLEAN only from 23ai), no DML (ORA-14551) and no `COMMIT`.

**4. How does Q28 handle a tie?**

If both annual interests are equal, neither `>` branch is true, so `ELSE` returns 'Tie: both accounts earn Rs. ...'.

**5. Why does the order of IF conditions matter in Q30?**

A PLATINUM seller (≥ 98%) also meets the GOLD rule (≥ 92%). IF / ELSIF stops at the first true condition, so PLATINUM must be checked first.

**6. What is the performance problem of calling a function in SELECT?**

It runs once per row, with a switch between the SQL and PL/SQL engines each time. Q30's function also runs a query per row. For big tables, a `CASE` expression in plain SQL is faster:
```sql
select seller_id,
       case when fulfillment_rate >= 98 and return_rate < 2 then 'PLATINUM PARTNER'
            when fulfillment_rate >= 92 then 'GOLD PARTNER'
            else 'PROBATION' end as performance_band
from VENDOR_SCORECARD;
```

**7. What do `DETERMINISTIC` and `RESULT_CACHE` mean?**

`DETERMINISTIC` promises the same input always gives the same output, so Oracle can reuse results. `RESULT_CACHE` stores results in memory across calls.

**8. Can a function have OUT parameters?**

Yes, but then it cannot be used in SQL. Normally a function returns through `RETURN`.

**9. How is a function written in PostgreSQL?**

`create function f(p int) returns varchar language plpgsql as $$ ... $$;` Its volatility can be marked `IMMUTABLE`, `STABLE` or `VOLATILE` (default).

**10. Where do you see functions in Oracle?**

`USER_OBJECTS where object_type = 'FUNCTION'`, and the code in `USER_SOURCE`.

---

## 9. Indexes and EXPLAIN PLAN

Programs: Q14 (bank ledger, composite index), Q16 (clickstream, I/O cost).

**1. What is an index?**

A separate structure holding column values in sorted order with ROWIDs pointing to the rows, so the database finds rows without reading the whole table.

**2. Explain the B-tree index structure.**

A balanced tree: root block → branch blocks → leaf blocks. Leaf blocks hold the sorted keys with ROWIDs and are linked to each other for range scans. All leaves are at the same depth, so a lookup takes about log(n) block reads.

**3. What is a composite index?**

An index on more than one column, e.g. `(branch_id, txn_type)` in Q14 or `(user_segment, event_type)` in Q16.

**4. Does column order in a composite index matter?**

Yes. Index `(branch_id, txn_type)` helps `WHERE branch_id = ?` and `WHERE branch_id = ? AND txn_type = ?`. For `WHERE txn_type = ?` alone, Oracle can only use an INDEX SKIP SCAN or a full index scan, usually not efficient.

**5. What is a ROWID?**

The physical address of a row: data object number, file number, block number and row number. It is the fastest way to reach a single row.

**6. What is EXPLAIN PLAN?**

It shows the plan the optimizer would use for a query, without running it. Oracle stores it in `PLAN_TABLE`, and `select * from table(dbms_xplan.display);` shows it.

**7. EXPLAIN PLAN vs the real plan?**

EXPLAIN PLAN is an estimate. The real plan comes from `DBMS_XPLAN.DISPLAY_CURSOR` or `AUTOTRACE`. PostgreSQL's `EXPLAIN ANALYZE` actually runs the query and shows real times.

**8. What do the columns in `DBMS_XPLAN` output mean?**

Id (step), Operation (access method), Name (table or index), Rows (estimated rows = cardinality), Bytes, Cost (%CPU), Time. Below it, the predicate section shows `access` and `filter` conditions.

**9. Access predicate vs filter predicate?**

`access` is used to navigate the index, so only matching rows are read. `filter` is applied after rows are read, and non-matching rows are thrown away.

**10. What is "cost"?**

The optimizer's estimate of work (mainly I/O plus CPU), as a relative number for comparing plans. It is not seconds.

**11. What are IO_COST and CPU_COST in PLAN_TABLE (Q16)?**

`IO_COST` is the estimated number of blocks read. `CPU_COST` is estimated CPU cycles. `COST` combines both. In Q16 the I/O cost fell from 68 to 21.

**12. What access paths have you seen?**

TABLE ACCESS FULL, INDEX UNIQUE SCAN, INDEX RANGE SCAN, INDEX FULL SCAN, INDEX FAST FULL SCAN, INDEX SKIP SCAN, TABLE ACCESS BY INDEX ROWID (BATCHED).

**13. What does TABLE ACCESS BY INDEX ROWID BATCHED mean?**

The index range scan returns ROWIDs; Oracle groups them by block so each table block is read once (12c+).

**14. Why gather statistics before EXPLAIN PLAN in Q14?**

The CBO needs row counts, blocks and distinct values to estimate cost. Row-by-row inserts in a loop do not gather statistics automatically.

**15. Why did the cost drop from 68 to 17 in Q14?**

The full scan reads all blocks of the 50,000 rows. The index finds the ~17 matching rows directly: about 1 index block plus ~17 table block visits.

**16. How did Oracle estimate 17 rows?**

Selectivity = 1/1000 branches × 1/3 transaction types; 50,000 × 1/3000 ≈ 17.

**17. Why did you use 1000 random branch IDs?**

So each (branch, type) combination is rare (~17 rows) and the index is clearly cheaper. With only a few branches, each combination matches thousands of rows and the optimizer keeps the full scan.

**18. When will the index NOT be used?**

- Query returns a large share of rows (low selectivity)
- A function on the column (`upper(col)`) without a function-based index
- Implicit datatype conversion
- `LIKE '%abc'` (leading wildcard), `!=`, `NOT IN`
- `IS NULL` (single-column B-tree indexes do not store all-NULL keys)
- Very small tables, stale statistics, or the leading column missing from WHERE

**19. What are the disadvantages of indexes?**

Extra storage, and slower `INSERT` / `UPDATE` / `DELETE`, because every index must also be updated.

**20. What types of indexes are there?**

Oracle: B-tree, bitmap, function-based, unique, composite, reverse key, index-organised table. PostgreSQL: B-tree (default), hash, GIN, GiST, BRIN.

**21. When is a bitmap index better than a B-tree?**

For low-cardinality columns (like `default_flag` Y/N) in read-mostly data warehouses. It is bad for OLTP with many concurrent updates, because one bitmap entry locks many rows.

**22. What is the clustering factor?**

How closely the table's row order matches the index order. Low (close to the number of blocks) is good; high (close to the number of rows) means matching rows are scattered and an index range scan costs more.

**23. Selectivity vs cardinality?**

Selectivity is the fraction of rows that match (1/NDV for an equality without a histogram). Cardinality is the estimated number of rows = selectivity × num_rows.

**24. How do you force a plan?**

Hints: `select /*+ INDEX(t IDX_BRANCH_TXNTYPE) */ ...` or `/*+ FULL(t) */`.

**25. What scans does PostgreSQL show?**

Seq Scan (full table), Index Scan, Index Only Scan, and Bitmap Index Scan + Bitmap Heap Scan (builds a bitmap of matching pages from the index, then reads those pages in physical order; good for a medium number of rows).

**26. What does `cost=4.45..58.63` mean in PostgreSQL?**

Startup cost .. total cost, in arbitrary units (one sequential page read = 1.0). Followed by estimated `rows` and average row `width` in bytes.

**27. What does `EXPLAIN (ANALYZE, BUFFERS)` show in Q16?**

It runs the query and shows actual time and rows, plus Buffers: `shared hit` (pages from memory) and `read` (pages from disk). That is the real I/O: 338 pages before the index, about 20 after.

---

## 10. Optimizer, Statistics and Histograms

Programs: Q18 (loan default Y/N), Q20 (flight ON_TIME / CANCELLED).

**1. What is the optimizer? RBO vs CBO?**

The part of the database that chooses the execution plan. The rule-based optimizer (RBO) used fixed priority rules and is obsolete since Oracle 10g. The cost-based optimizer (CBO) uses statistics to estimate the cost of each plan and picks the cheapest.

**2. What statistics does the CBO use?**

- Table: number of rows, blocks, average row length
- Column: number of distinct values (NDV), nulls, low and high value, histogram
- Index: B-tree level, leaf blocks, distinct keys, clustering factor
- System: CPU speed and I/O speed

**3. What do the parameters of `DBMS_STATS.GATHER_TABLE_STATS` mean?**

`ownname` (schema), `tabname` (table), `method_opt` (which columns and how many histogram buckets), `estimate_percent` (sample size), `cascade => true` (also gather index statistics), `degree` (parallelism).

**4. What does `method_opt => 'FOR ALL COLUMNS SIZE 254'` mean?**

Gather column statistics for every column with up to 254 histogram buckets. `SIZE 1` means no histogram. `SIZE AUTO` (the default) lets Oracle decide from column usage and skew. 12c+ allows up to 2048 buckets.

**5. Why not `ANALYZE TABLE ... COMPUTE STATISTICS`?**

It is the old way and deprecated for optimizer statistics. Oracle recommends `DBMS_STATS`.

**6. What is a histogram?**

Statistics about how values are distributed in a column. It tells the CBO the data is skewed, so it can estimate rows per value correctly.

**7. What types of histograms are there?**

FREQUENCY (one bucket per distinct value; our `default_flag` and `delay_status`), TOP-FREQUENCY, HEIGHT-BALANCED (older), and HYBRID (12c+, seen on `loan_id`).

**8. What is data skew?**

Values are not evenly spread: 96% 'N' and only 4% 'Y' in Q18, 91% 'ON_TIME' and 9% 'CANCELLED' in Q20.

**9. Without a histogram, what would the CBO assume in Q18?**

Uniform data: 1/NDV = 50% for each value, so it estimates 15,000 rows for both 'Y' and 'N' and picks the same plan for both. That is wrong for 'Y'.

**10. Why an index for 'Y' but a full scan for 'N'?**

'Y' is 1,200 rows (4%): reaching them through the index touches few blocks, cost 10. 'N' is 28,800 rows (96%): going through the index would visit almost every block one at a time, while a full scan reads every block once with multi-block reads, cost 23. The optimizer picks the cheaper plan for each value.

**11. At what percentage does the index stop being useful?**

No fixed number. It is usually only a few percent of rows, and depends on the clustering factor and row size.

**12. Which dictionary views show statistics?**

`USER_TAB_STATISTICS` (table rows, blocks, last analysed, stale), `USER_TAB_COL_STATISTICS` (NDV, histogram type), `USER_TAB_HISTOGRAMS` (bucket values), `USER_IND_STATISTICS` (index statistics).

**13. What are stale statistics?**

Statistics that no longer match the data. Oracle's automatic job regathers them in the nightly maintenance window when more than 10% of rows have changed. `USER_TAB_STATISTICS.STALE_STATS` shows YES / NO.

**14. Why did you put the cancelled flights first in Q20?**

With cancelled rows spread through every block, the index cost (24) was almost the same as the full scan (25), so the plan could flip on another machine. Keeping them together gives a low clustering factor, and the index wins clearly (16 vs 25). This shows clustering factor matters, not only selectivity.

**15. What happens with bind variables, e.g. `where default_flag = :b`?**

Oracle peeks at the first value and may reuse that plan for all values. Adaptive cursor sharing (11g+) notices the skew and creates separate plans for 'Y' and 'N'.

**16. How does PostgreSQL keep statistics?**

`ANALYZE` gathers them, and autovacuum runs it automatically. `pg_class` has `reltuples` and `relpages`. `pg_stats` has `most_common_vals` / `most_common_freqs` (the MCV list), `histogram_bounds` and `correlation`. `default_statistics_target` is 100.

**17. In PostgreSQL Q20, why an Index Scan rather than a Bitmap Scan for 'CANCELLED'?**

The cancelled rows are physically together (correlation = 1 in `pg_stats`), so reading them in index order means sequential page reads, which is cheap.

---

## 11. Oracle vs PostgreSQL

**1. What are the main differences you met while writing both versions?**

| Topic | Oracle | PostgreSQL |
| --- | --- | --- |
| Language | PL/SQL | PL/pgSQL |
| Trigger | Body written inside the trigger | Trigger function (`returns trigger`) + `CREATE TRIGGER ... EXECUTE FUNCTION` |
| Row values | `:NEW`, `:OLD` | `NEW`, `OLD` |
| Custom error | `RAISE_APPLICATION_ERROR(-20101, 'msg')` | `RAISE EXCEPTION 'msg'` |
| Print | `DBMS_OUTPUT.PUT_LINE` | `RAISE NOTICE` |
| Count deleted rows | Compound trigger | Statement trigger + transition table |
| Run a procedure | `EXEC p(...)` / `BEGIN p(...); END;` | `CALL p(...)` |
| OUT parameter | Pass a variable | Pass `NULL`; values come back as a row |
| `SELECT INTO` no row | Raises `NO_DATA_FOUND` | Sets NULL unless `INTO STRICT` |
| Divide by zero | `ZERO_DIVIDE` | `division_by_zero` |
| Cursor attributes | `%ROWCOUNT`, `%ISOPEN`, `%NOTFOUND` | `FOUND` + counter variable |
| n-th delimiter | `INSTR(s, '\|', 1, n)` | `split_part(s, '\|', n)` |
| Types | `NUMBER`, `VARCHAR2` | `numeric`, `int`, `varchar` |
| Dummy table | `FROM dual` needed | No `FROM` needed |
| Plan | `EXPLAIN PLAN FOR` + `DBMS_XPLAN` | `EXPLAIN [ANALYZE]` |
| Statistics | `DBMS_STATS.GATHER_TABLE_STATS` | `ANALYZE` |
| Statistics views | `USER_TAB_STATISTICS` | `pg_class`, `pg_stats` |
| Random | `dbms_random.value` | `random()` |
| Anonymous block | `DECLARE ... BEGIN ... END; /` | `DO $$ ... $$;` |
| `DROP TABLE IF EXISTS` | Only 23ai+ | Supported |

**2. Why do Oracle dictionary queries use `'LOAN_DEFAULT_CBO'` but PostgreSQL uses `'loan_default_cbo'`?**

Unquoted names are stored in uppercase in Oracle and lowercase in PostgreSQL.

**3. What is `$$` in PostgreSQL?**

Dollar quoting: it marks the start and end of the function body as one string, so single quotes inside do not need escaping.

**4. Why is there `%%` in the Q9 PostgreSQL message?**

In `RAISE`, `%` is a placeholder for a value. `%%` prints a literal `%`.

**5. How do Oracle and PostgreSQL treat DDL in transactions?**

Oracle commits automatically before and after every DDL statement. PostgreSQL DDL is transactional and can be rolled back.

**6. How do they behave after an error inside a transaction?**

Oracle rolls back only the failed statement. PostgreSQL marks the whole transaction as failed; further commands are refused until `ROLLBACK` (psql's default autocommit makes each statement its own transaction).

---

## 12. Questions on Each Program

### Q1 — Duplicate PAN / mobile trigger
Files: [Oracle](../oracle/Q1_trigger_bank_duplicate_pan_mobile.sql) · [PostgreSQL](../postgres/Q1_trigger_bank_duplicate_pan_mobile.sql)

**1. Why BEFORE INSERT and not AFTER INSERT?** To reject the row before it is stored.

**2. Why `upper(replace(pan_no, ' ', ''))` on both sides?** To normalise: 'abcde 1234 f' and 'ABCDE1234F' are the same PAN. Stored rows are normalised too, in case old data has spaces.

**3. What is the PAN format?** 5 letters + 4 digits + 1 letter, e.g. ABCDE1234F.

**4. What if someone UPDATEs a PAN to an existing one?** The trigger only fires on INSERT, so it is allowed. It needs `BEFORE INSERT OR UPDATE`, and the check must skip the row's own `cust_id`.

**5. A better solution?** A function-based unique index on the normalised PAN and a unique constraint on mobile (see section 2, Q21).

### Q2 — Upsert fixed deposit
Files: [Oracle](../oracle/Q2_proc_upsert_fixed_deposit.sql) · [PostgreSQL](../postgres/Q2_proc_upsert_fixed_deposit.sql)

**1. Walk through the output.** FD 101: 50,000 at 7% → maturity 53,500. Top-up 25,000 → principal 75,000, maturity 80,250.

**2. Is `P × (1 + r/100)` the real FD formula?** It is simple interest for one year. Real FDs compound: `P × (1 + r/n)^(n×t)`.

**3. What if the FD exists but `p_cust_id` is a different customer?** Not checked. It should raise an error if the stored `cust_id` differs.

**4. Why update `rate` as well?** The latest rate applies to the new total. It could also keep the old rate; that is a business decision.

### Q3 — Duplicate GSTIN / email trigger
Files: [Oracle](../oracle/Q3_trigger_seller_duplicate_gst_email.sql) · [PostgreSQL](../postgres/Q3_trigger_seller_duplicate_gst_email.sql)

**1. Why two separate SELECTs?** So the error says which field conflicted (GSTIN or email), as the question asks.

**2. Why `lower()` on both sides?** Emails are case-insensitive: CARE@BLRBOOKS.IN equals care@blrbooks.in.

**3. What is the GSTIN format?** 15 characters: 2-digit state code + 10-character PAN + entity number + 'Z' + check digit.

**4. Which error wins if both GSTIN and email are duplicates?** The GSTIN error, because it is checked first and `RAISE_APPLICATION_ERROR` stops the trigger.

### Q4 — Seller weighted rating
Files: [Oracle](../oracle/Q4_proc_seller_weighted_rating.sql) · [PostgreSQL](../postgres/Q4_proc_seller_weighted_rating.sql)

**1. Calculate the updated rating.** `(4.5×100 + 3.0×50) / 150 = 4.0`, total orders 150.

**2. Why `round(..., 2)`?** The column is `NUMBER(4,2)`. Rounding at every update can drift slightly; storing a running total score would avoid that.

**3. Why is `p_store_name` unused on update?** The question only asks to update rating and totals. It could also update the name.

### Q5 — Duplicate vehicle trigger
Files: [Oracle](../oracle/Q5_trigger_vehicle_duplicate_reg_chassis.sql) · [PostgreSQL](../postgres/Q5_trigger_vehicle_duplicate_reg_chassis.sql)

**1. What does "normalised" mean here?** Spaces and hyphens removed, uppercase: 'mh 12-ab 1234' → 'MH12AB1234'.

**2. A shorter way to normalise?** `upper(regexp_replace(reg_plate, '[^A-Za-z0-9]', ''))` removes every non-alphanumeric character.

**3. Why OR between the two conditions?** A match on either the plate or the chassis is a duplicate vehicle.

### Q6 — Vehicle service log
Files: [Oracle](../oracle/Q6_proc_vehicle_service_log.sql) · [PostgreSQL](../postgres/Q6_proc_vehicle_service_log.sql)

**1. Why `case when total_km + p_km_added > 10000` and not `total_km > 10000`?** `SET` expressions see the old `total_km`, so the new kilometres must be added in the check.

**2. Trace the test.** 4,000 → 7,500 (NO) → 10,500 (YES).

**3. What is missing in real life?** A way to reset `service_due` / kilometres after the service is done.

### Q7 — Loan eligibility trigger
Files: [Oracle](../oracle/Q7_trigger_loan_eligibility.sql) · [PostgreSQL](../postgres/Q7_trigger_loan_eligibility.sql)

**1. Why INSERT OR UPDATE?** The rule must still hold if someone later raises `loan_amt` (the test update on app 2 is blocked).

**2. Priya has score 600 and a loan of 1,50,000. Why is it allowed?** The rule only blocks score < 650 together with loan > 2,00,000.

**3. What happens if `credit_score` is NULL?** `NULL < 650` is unknown, so the IF is false and the row passes. Add `credit_score is null` to the check or a `NOT NULL` constraint.

### Q8 — Home loan EMI
Files: [Oracle](../oracle/Q8_proc_home_loan_emi.sql) · [PostgreSQL](../postgres/Q8_proc_home_loan_emi.sql)

**1. Why is the rate floored at 7.5?** It is the bank's minimum rate in the question. It also guarantees `r > 0`.

**2. What are the outputs?** Loan 1: rate 6.5 → 7.5, EMI 20,139.83. Loan 2: 9%, EMI 12,667.58. Loan 99: not found. Loan 3: 0 tenure → `ZERO_DIVIDE` handled.

**3. Why `power()`?** `power(1 + r, n)` computes `(1 + r)^n` and works in SQL, PL/SQL and PostgreSQL alike. PL/SQL also has the `**` operator (`(1 + r) ** n`), and PostgreSQL has `^`.

### Q9 — Coupon discount trigger
Files: [Oracle](../oracle/Q9_trigger_coupon_discount_limit.sql) · [PostgreSQL](../postgres/Q9_trigger_coupon_discount_limit.sql)

**1. Why set `:NEW.net_payable` in the trigger?** So it is always correct, even if the user sends a wrong value, which is overwritten.

**2. Is exactly 30% allowed?** Yes, the check is `>` not `>=`. Order 2 (1,500 on 5,000) passes.

**3. What if `discount_amt` is NULL?** The check is unknown → passes, and `net_payable` becomes NULL. Fix with `nvl(:new.discount_amt, 0)`.

**4. What is a "standard order" here?** All orders are treated as standard. Special coupons could be exempted with an extra condition on `coupon_code`.

### Q10 — Order refund
Files: [Oracle](../oracle/Q10_proc_order_refund.sql) · [PostgreSQL](../postgres/Q10_proc_order_refund.sql)

**1. What are the outputs?** Order 1: fee 10% → refund 4,500. Order 2 (DEFECTIVE): fee becomes 0 → refund 3,000. Order 99: not found, refund 0.

**2. How does the caller know the fee was waived?** `p_restock_fee_pct` is IN OUT, so the caller's variable changes to 0.

### Q11 — Cargo load trigger
Files: [Oracle](../oracle/Q11_trigger_cargo_load_limit.sql) · [PostgreSQL](../postgres/Q11_trigger_cargo_load_limit.sql)

**1. How is "approval" stored?** `hazardous_flag`: 'N' normal, 'Y' hazardous without approval, 'A' hazardous with approval.

**2. Why is a hazardous MINI_VAN allowed?** The question only restricts hazardous cargo for HEAVY_TRUCK.

**3. How could the rules come from a table instead of code?** A `VEHICLE_LIMITS(vehicle_type, max_kg)` table that the trigger reads, so limits change without rewriting code.

### Q12 — Freight charge
Files: [Oracle](../oracle/Q12_proc_freight_charge.sql) · [PostgreSQL](../postgres/Q12_proc_freight_charge.sql)

**1. What is the formula?** Base = distance × weight × ₹10 per ton-km; total = base + base × surcharge / 100.

**2. "Boost by 2%" — add 2 or multiply by 1.02?** We add 2 percentage points (5% → 7%). Mention the other reading if asked.

**3. Calculate ship 2.** 1,200 × 8 × 10 = 96,000; surcharge 7% → 1,02,720.

### Q13 — Hotel room tariff trigger
Files: [Oracle](../oracle/Q13_trigger_hotel_room_tariff.sql) · [PostgreSQL](../postgres/Q13_trigger_hotel_room_tariff.sql)

**1. What happens to a STANDARD room?** Only the nights rule applies; it has no minimum rate.

**2. Booking 5 has STANDARD and 0 nights. Which message?** 'Nights must be at least 1', since it is checked first.

**3. What is `tax_pct` for?** Not used by the rule. It could be used to compute a total bill.

### Q14 — Composite index on bank ledger
Files: [Oracle](../oracle/Q14_explain_plan_bank_ledger_index.sql) · [PostgreSQL](../postgres/Q14_explain_plan_bank_ledger_index.sql)

**1. Steps of the program?** Create table → load 50,000 rows in a loop → gather stats → EXPLAIN PLAN → create composite index → EXPLAIN PLAN again → compare.

**2. What changed?** TABLE ACCESS FULL (cost 68) → INDEX RANGE SCAN + TABLE ACCESS BY INDEX ROWID BATCHED (cost 17).

**3. Would `WHERE txn_type = 'DEPOSIT'` alone use this index?** Unlikely: `txn_type` is the second column and matches a third of the table, so a full scan stays cheaper.

**4. Why not insert with one `INSERT ... SELECT`?** It would be faster, but the question asks for a PL/SQL loop.

### Q15 — Block bulk delete of audit transactions
Files: [Oracle](../oracle/Q15_trigger_block_bulk_delete_audit_txns.sql) · [PostgreSQL](../postgres/Q15_trigger_block_bulk_delete_audit_txns.sql)

**1. Trace the test.** Delete 1 row → allowed. Delete 2 rows of ACC1001 → allowed (limit is "more than 2"). Delete all 3 remaining → blocked, all 3 rows still there.

**2. Why protect audit logs?** Financial audit trails are legal records. Mass deletion could hide fraud.

### Q16 — Clickstream index and I/O cost
Files: [Oracle](../oracle/Q16_explain_plan_clickstream_io_cost.sql) · [PostgreSQL](../postgres/Q16_explain_plan_clickstream_io_cost.sql)

**1. Why `set statement_id`?** To save both plans in `PLAN_TABLE` under names ('BEFORE', 'AFTER') and compare them in one query.

**2. Why `delete from plan_table` first?** To remove rows from earlier runs with the same statement IDs.

**3. What was the result?** Cost and IO_COST 68 → 21. In PostgreSQL, buffers 338 → about 20.

### Q17 — Block bulk delete of completed orders
Files: [Oracle](../oracle/Q17_trigger_block_bulk_delete_orders.sql) · [PostgreSQL](../postgres/Q17_trigger_block_bulk_delete_orders.sql)

**1. Trace the test.** Delete the cancelled order → allowed. Delete customer 101's 2 orders → allowed. Insert one more, delete all (4 completed) → alert printed and blocked.

**2. Why check `:OLD.order_status`?** On DELETE only `:OLD` has values; `:NEW` is NULL.

### Q18 — Histogram on loan default flag
Files: [Oracle](../oracle/Q18_cbo_histogram_loan_default.sql) · [PostgreSQL](../postgres/Q18_cbo_histogram_loan_default.sql)

**1. How did you create exactly 4% 'Y'?** `mod(i, 25) = 0`, every 25th row: 30,000 / 25 = 1,200.

**2. What did the statistics show?** `NUM_ROWS` 30,000, `DEFAULT_FLAG` NDV 2 with a FREQUENCY histogram. PostgreSQL: MCV `{N,Y}` with frequencies `{0.96,0.04}`.

**3. Why is the index created before gathering stats?** So `cascade => true` gathers its statistics in the same call.

### Q19 — Block bulk delete of routes
Files: [Oracle](../oracle/Q19_trigger_block_bulk_delete_routes.sql) · [PostgreSQL](../postgres/Q19_trigger_block_bulk_delete_routes.sql)

**1. Trace the test.** Delete route 5 → allowed. Delete all Pune routes (3) → blocked, routes 1–4 remain.

### Q20 — Histogram on flight delay status
Files: [Oracle](../oracle/Q20_cbo_histogram_flight_delay.sql) · [PostgreSQL](../postgres/Q20_cbo_histogram_flight_delay.sql)

**1. What did the plans show?** 'CANCELLED' → INDEX RANGE SCAN (cost 16). 'ON_TIME' → TABLE ACCESS FULL (cost 25).

**2. Why is 9% still served by the index?** The cancelled rows sit in a few contiguous blocks (low clustering factor), so few block reads are needed (see section 10, Q14).

### Q21 — Block bulk delete of guest stays
Files: [Oracle](../oracle/Q21_trigger_block_bulk_delete_guest_stays.sql) · [PostgreSQL](../postgres/Q21_trigger_block_bulk_delete_guest_stays.sql)

**1. Trace the test.** Delete 1 → allowed. Delete checkouts before 15-Nov (5 rows) → blocked. Delete rooms 101–201 (3 rows) → allowed.

**2. Why is a limit of 4 used for guest history?** It keeps small clean-ups possible but stops accidental wiping of history.

### Q22 — Top 5 high-value wire transfers
Files: [Oracle](../oracle/Q22_cursor_top5_high_value_wire_transfers.sql) · [PostgreSQL](../postgres/Q22_cursor_top5_high_value_wire_transfers.sql)

**1. Why filter `> 500000` in the cursor query and not with IF in the loop?** SQL filters before the rows reach PL/SQL, so fewer rows are fetched.

**2. Six transfers are above 5 lakh. Which is skipped?** The 6th highest (₹5,20,000), because only the top 5 are copied.

**3. Which cursor attributes did you use and where?** `%NOTFOUND` and `%ROWCOUNT` in `EXIT WHEN`, `%ROWCOUNT` for numbering the output, `%ISOPEN` before `CLOSE`.

### Q23 — Parse NEFT string
Files: [Oracle](../oracle/Q23_parse_neft_string.sql) · [PostgreSQL](../postgres/Q23_parse_neft_string.sql)

**1. What are UTR and IFSC?** UTR = Unique Transaction Reference number of the transfer. IFSC = 11-character bank branch code (4 letters bank + 0 + 6 branch).

**2. Why might `to_number('125000.50')` fail on some systems?** If the session's decimal separator is a comma (`NLS_NUMERIC_CHARACTERS`). Use `to_number(x, '999999.99')` or set NLS.

**3. What does running the procedure twice do?** It inserts the same rows again. Fix: delete first, or check for existing `feed_id`.

### Q24 — Top 5 VIP customers
Files: [Oracle](../oracle/Q24_cursor_top5_vip_customers.sql) · [PostgreSQL](../postgres/Q24_cursor_top5_vip_customers.sql)

**1. What if there are only 3 customers?** `%NOTFOUND` ends the loop after 3; no error.

**2. "Migrate" usually means move. Should the rows be deleted from the source?** The question only copies. A true move would also `DELETE` them from `CUSTOMER_LIFETIME_VALUE`.

### Q25 — Parse dispatch tag
Files: [Oracle](../oracle/Q25_parse_dispatch_tag_string.sql) · [PostgreSQL](../postgres/Q25_parse_dispatch_tag_string.sql)

**1. Parse 'ord9#pune@delhivery'.** order_code 'ORD9', hub 'Pune', courier 'DELHIVERY'.

**2. Why INSTR without an occurrence number here?** `#` and `@` each appear once, so the first occurrence is enough.

### Q26 — Top 5 delayed shipments
Files: [Oracle](../oracle/Q26_cursor_top5_delayed_shipments.sql) · [PostgreSQL](../postgres/Q26_cursor_top5_delayed_shipments.sql)

**1. Why two `EXIT WHEN` lines?** One stops when rows run out (`%NOTFOUND`), one stops after the top 5 (`%ROWCOUNT > 5`). Same effect as one line with OR, but easier to read.

**2. Why is 12 hours not escalated?** The condition is `delay_hours > 12`, so 12 is not a breach.

**3. What does "proper CLOSE handling" mean?** Close in the normal path and also in the exception handler, so the cursor is never left open.

### Q27 — Parse ticket string
Files: [Oracle](../oracle/Q27_parse_ticket_string.sql) · [PostgreSQL](../postgres/Q27_parse_ticket_string.sql)

**1. How would you split the route into source and destination?** Find `-` with INSTR and SUBSTR before and after it: 'Pune-Nagpur' → 'Pune', 'Nagpur'.

**2. What is a PNR?** Passenger Name Record, the booking reference of a ticket.

### Q28 — Compare account interest
Files: [Oracle](../oracle/Q28_function_compare_account_interest.sql) · [PostgreSQL](../postgres/Q28_function_compare_account_interest.sql)

**1. What are the outputs?** 101 vs 102: account 102 more by ₹500 (17,500 vs 18,000). 102 vs 103: tie at ₹18,000. 101 vs 999: 'Account not found'.

**2. Why simple interest `balance × rate / 100`?** The question asks for annual interest earned. Banks compound savings interest quarterly, which would give slightly more.

### Q29 — Parse OTA booking
Files: [Oracle](../oracle/Q29_parse_hotel_booking_string.sql) · [PostgreSQL](../postgres/Q29_parse_hotel_booking_string.sql)

**1. Why convert `stay_nights` to NUMBER?** To allow calculations (nights × rate) and correct sorting: as text, '12' sorts before '3'.

**2. What does OTA stand for?** Online Travel Agency (MakeMyTrip, Booking.com, etc.).

### Q30 — Seller performance band
Files: [Oracle](../oracle/Q30_function_seller_performance_band.sql) · [PostgreSQL](../postgres/Q30_function_seller_performance_band.sql)

**1. Why is Blr Books (98.5%, 2.5% returns) GOLD and not PLATINUM?** PLATINUM also needs returns < 2%.

**2. Why is Chennai Spices (91.9%, 1% returns) on PROBATION?** Fulfilment is below 92%; low returns alone are not enough.

**3. What does "execute inline inside a SELECT" mean?** The function is called as a column: `select seller_id, FN_SELLER_PERFORMANCE_BAND(seller_id) from VENDOR_SCORECARD;`

---

## 13. Tricky and Output-Based Questions

**1. `select instr('NEFT99210|HDFC0001245|Vikram_Rao|45000', '|', 1, 2) from dual;`**

22. 'NEFT99210' is 9 characters (first `|` at 10), 'HDFC0001245' is 11 characters (positions 11–21), so the second `|` is at 22.

**2. `substr('ORD78452#Mumbai_West@BlueDart', 1, instr('ORD78452#Mumbai_West@BlueDart', '#') - 1)`?**

'ORD78452'.

**3. `initcap('vikram_rao')` and `initcap('BlueDart')`?**

'Vikram_Rao' and 'Bluedart'.

**4. `select count(*) from t where 1 = 2;` — NULL or 0?**

0. `count(*)` always returns one row.

**5. Does a row-level UPDATE trigger fire when the UPDATE matches 0 rows?**

No. A statement-level trigger would still fire once.

**6. If a BEFORE trigger raises an error, does the AFTER trigger fire?**

No. The statement stops at the error.

**7. Can you call a procedure with OUT parameters inside a SELECT?**

No. Only functions can be used in SQL.

**8. What happens in SQL*Plus if you forget the `/` after `CREATE PROCEDURE`?**

The procedure is not created. The following lines are added to the same buffer until a `/` appears.

**9. Did you face any problems while running the Oracle scripts?**

Yes, two SQL*Plus issues:
- A comment after `;` on the same line (`insert ...;  -- note`) made SQL*Plus silently skip that statement. Fixed by putting comments on their own line.
- `&` in data ('Sharma & Sons') made SQL*Plus ask for a substitution variable. Fixed by changing the text; `set define off` also works.

**10. In Q9, what if `discount_amt` is NULL?**

`NULL > x` is unknown, so the IF is false: no error, and `net_payable` becomes NULL. Use `NVL`.

**11. Why does Q2 work without `SELECT INTO` and a `NO_DATA_FOUND` handler?**

`select count(*) into v_count` always returns one row (0 or more), so it never raises `NO_DATA_FOUND`.

**12. Inside a trigger, can you query the same table? Can you update it?**

A BEFORE INSERT row trigger can query it for a single-row `INSERT ... VALUES`. In most other cases a row trigger reading or changing its own table raises ORA-04091 (mutating table).

**13. What will `exec PROC_UPSERT_FIXED_DEPOSIT(101, 1, 25000, 7);` print if FD 101 already has principal 75,000?**

'FD 101 updated -> principal: 100000, maturity: 107000'.

**14. In Q22, if 7 transfers are above 5 lakh, how many fetches happen?**

6. The 6th fetch makes `%ROWCOUNT` 6, the loop exits without inserting it, and the cursor is closed.

**15. If a DELETE in Q19 tries to delete 3 routes, how many rows does `select * from ACTIVE_ROUTES` show afterwards?**

The same as before the DELETE: the statement is fully rolled back.

**16. Why use `COMMIT` after the data-load loop in Q14?**

To save 50,000 rows permanently and release undo. Statistics are gathered on committed data.

**17. Which is faster for loading 50,000 rows: a PL/SQL loop or one `INSERT ... SELECT`?**

`INSERT ... SELECT` (for example from `connect by level <= 50000` in Oracle or `generate_series(1, 50000)` in PostgreSQL). It is a single statement with no per-row context switches.

**18. Where would you use each program type in a real bank or e-commerce system?**

- Triggers: enforce rules and protect data (duplicates, limits, delete guards)
- Procedures: business operations (open FD, process refund, compute EMI)
- Cursors: batch jobs (daily compliance report, VIP migration)
- String parsing: cleaning incoming feeds (NEFT files, courier barcodes)
- Functions: reusable calculations in reports (yield comparison, seller band)
- Indexes and statistics: query performance tuning
