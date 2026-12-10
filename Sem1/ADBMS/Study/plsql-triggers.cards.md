# PL/SQL triggers

Core trigger concepts behind the LCA programs. Each card is a "Q:" line and an "A:" line, and either can run over several lines.

Q: What is a database trigger?
A: A named PL/SQL block stored in the database that runs automatically ("fires") when a given event happens. The event can be DML (`INSERT` / `UPDATE` / `DELETE`) on a table or view, a DDL statement, or a database event such as `LOGON`.

Q: Row-level vs statement-level trigger?
A: **Row-level** (`FOR EACH ROW`) fires once for every affected row and can use `:NEW` / `:OLD`.
**Statement-level** (the default) fires once per triggering statement, even if the statement affects no rows.

Q: What are `:NEW` and `:OLD`?
A: Correlation names in a row-level trigger. `:OLD` holds the row's values before the change and `:NEW` holds them after.
- INSERT: only `:NEW` has values
- DELETE: only `:OLD` has values
- UPDATE: both

Q: When do you use a BEFORE trigger rather than an AFTER trigger?
A: **BEFORE** to check or change incoming data (you can assign to `:NEW.column` in a BEFORE row trigger) or to reject the statement. **AFTER** when the change must already have happened, e.g. writing an audit row.

Q: How does a trigger stop the statement with a custom error?
A: Call `RAISE_APPLICATION_ERROR(number, message)` with a number from -20000 to -20999. The triggering statement is rolled back and the error goes back to the caller.

Q: Write the skeleton of a row-level BEFORE INSERT trigger.
A:
```sql
CREATE OR REPLACE TRIGGER trg_check_amount
BEFORE INSERT ON payments
FOR EACH ROW
BEGIN
  IF :NEW.amount < 0 THEN
    RAISE_APPLICATION_ERROR(-20001, 'Amount cannot be negative');
  END IF;
END;
/
```

Q: What is the mutating table error?
A: ORA-04091. A row-level trigger reads or changes the same table whose change fired it while that table is still "mutating". Ways around it: a statement-level trigger, or a compound trigger that collects the rows in its row section and processes them in AFTER STATEMENT.

Q: What is a compound trigger?
A: One trigger (Oracle 11g and later) with up to four timing sections, BEFORE STATEMENT, BEFORE EACH ROW, AFTER EACH ROW and AFTER STATEMENT, that share variables declared at the top. It is often used to avoid the mutating table error and to do bulk work once per statement.

Q: What does the `WHEN` clause of a trigger do?
A: It is a condition on a row-level trigger that decides whether the body runs for that row, e.g. `WHEN (NEW.salary > 100000)`. Inside `WHEN`, NEW and OLD are written without the colon.

Q: What is an INSTEAD OF trigger?
A: A row-level trigger on a **view** that runs in place of the INSERT / UPDATE / DELETE on that view. It lets you make a view that is not updatable on its own (e.g. a join view) accept changes, because the trigger writes to the base tables itself.

Q: Which predicates tell a multi-event trigger which event fired it?
A: `INSERTING`, `UPDATING` (or `UPDATING('column')`) and `DELETING`, used in a trigger declared as e.g. `BEFORE INSERT OR UPDATE OR DELETE`.

Q: Can a trigger run COMMIT or ROLLBACK?
A: Not normally. A trigger runs inside the triggering statement's transaction, so COMMIT or ROLLBACK raises ORA-04092. The exception is a trigger declared with `PRAGMA AUTONOMOUS_TRANSACTION`, e.g. for an audit log that must survive a rollback.
