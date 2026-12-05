# Java Practicals — Viva Questions

Viva questions with short answers for the 10 Java practical assignments in [../assignments/](../assignments/). Sections 1–12 cover the concepts behind each assignment. Section 13 asks about the programs themselves, and section 14 has tricky and output-based questions. A3 Q12 means Assignment 3, Question 12.

> Student-prepared, not an official question bank. The answers are short on purpose: say them in your own words, then expand if the examiner asks. Every output quoted here was checked with JDK 25.

## Contents

- [1. Java Basics, JDK and JVM](#1-java-basics-jdk-and-jvm) — A1, A2
- [2. Operators, Control Statements and Loops](#2-operators-control-statements-and-loops) — A1, A2, A3
- [3. Arrays and Strings](#3-arrays-and-strings) — A3
- [4. Classes, Objects, Constructors and Methods](#4-classes-objects-constructors-and-methods) — A3
- [5. Inheritance, super and Polymorphism](#5-inheritance-super-and-polymorphism) — A3, A4
- [6. Abstract Classes and Interfaces](#6-abstract-classes-and-interfaces) — A4, A5
- [7. Packages and Access Modifiers](#7-packages-and-access-modifiers) — A5
- [8. Exception Handling](#8-exception-handling) — A6
- [9. Multithreading](#9-multithreading) — A7
- [10. File Handling](#10-file-handling) — A8
- [11. AWT, Applets, Events and Swing](#11-awt-applets-events-and-swing) — A7, A8, A9
- [12. Collection Framework](#12-collection-framework) — A10
- [13. Questions on Each Program](#13-questions-on-each-program)
- [14. Tricky and Output-Based Questions](#14-tricky-and-output-based-questions)

---

## 1. Java Basics, JDK and JVM

From A1 and A2: the first programs, input with Scanner and command-line arguments.

**1. What are JDK, JRE and JVM?**

The JVM (Java Virtual Machine) runs bytecode. The JRE is the JVM plus the core class libraries needed to run programs. The JDK is the JRE plus the development tools: `javac`, `java`, `jar`, `javadoc`, `jdb`. You need the JDK to compile. Since Java 11 only the JDK is shipped; there is no separate JRE download.

**2. What is bytecode? Why is Java platform independent?**

`javac` compiles a `.java` file into a `.class` file of bytecode: instructions for the JVM, not for a real CPU. Every operating system has its own JVM, so the same `.class` file runs everywhere ("write once, run anywhere"). The JVM itself is platform dependent.

**3. How do you compile and run a program?**

`javac A1Q01.java` creates `A1Q01.class`; `java A1Q01` runs it (class name, without `.class`). Since Java 11, `java A1Q01.java` compiles and runs a single-file program in one step.

**4. Explain `public static void main(String[] args)`.**

- `public`: the JVM calls it from outside the class.
- `static`: it runs without creating an object.
- `void`: it returns nothing.
- `main`: the name the JVM looks for.
- `String[] args`: the command-line arguments.

**5. Can a program run without `main()`?**

Not as an application: `java NoMain` stops with "Main method not found in class NoMain". In the exam give the classic rule above. Since Java 25 (JEP 512) the launcher also accepts an instance `void main()` without `public static`, and a compact source file can be just `void main() { IO.println("Hi"); }`.

**6. What are command-line arguments?**

Values typed after the class name: `java A1Q11 12 4 9`. They arrive in `args` as Strings: `args[0]` is "12". Convert them with `Integer.parseInt(args[0])` or `Double.parseDouble(...)`. A1 Q8, A1 Q10–Q13, A4 Q3, A6 Q2 and A6 Q3 use them.

**7. What happens if A1 Q8 is run without an argument?**

`args` is an empty array (length 0, never null), so `args[0]` throws `ArrayIndexOutOfBoundsException`. A1 Q10 checks `args.length == 0` first and prints the usage line instead.

**8. And with `java A1Q08 abc`?**

`Integer.parseInt("abc")` throws `NumberFormatException`.

**9. What are the primitive data types?**

Eight: `byte` (1 byte), `short` (2), `int` (4), `long` (8), `float` (4), `double` (8), `char` (2, Unicode) and `boolean`. Everything else (String, arrays, objects) is a reference type.

**10. What are the default values?**

Fields get 0, 0.0, `false`, `'\u0000'` or `null`. Local variables get no default: using one before assigning it is a compile error ("variable might not have been initialized").

**11. What is type casting?**

Widening is automatic: `int` → `long` → `float` → `double`. Narrowing needs a cast and may lose data: `(int) 3.99` is 3. A3 Q21 writes `(double) a / b` so the division is not integer division.

**12. Why is `fact` a `long` in A2 Q1?**

`int` holds up to 2,147,483,647. 13! is 6,227,020,800, so it overflows an `int` (the program would print 1932053504). A `long` holds up to 20!; 21! overflows a `long` too. For bigger values use `BigInteger`.

**13. What is `Scanner`?**

`java.util.Scanner` reads input (here from `System.in`) and splits it into tokens: `nextInt()`, `nextDouble()`, `next()` (one word) and `nextLine()` (the rest of the line).

**14. What is the `nextInt()` + `nextLine()` problem?**

`nextInt()` reads the number but leaves the Enter key (newline) in the buffer, so the next `nextLine()` returns an empty string. That is why A4–A10 read every value as a line: `Integer.parseInt(sc.nextLine())`. An extra `sc.nextLine()` after `nextInt()` also works.

**15. `print` vs `println` vs `printf`?**

`print` adds no newline, `println` adds one, `printf` formats: `%d` integer, `%.2f` two decimals, `%s` string, `%c` char, `%n` newline, `%02d` two digits with a leading zero (A3 Q12 prints 05:30:00).

**16. What is `System.out`?**

`System` is a final class in `java.lang`, `out` is its static field of type `PrintStream`, and `println` is a method of `PrintStream`.

**17. Why don't we import `String` or `System`?**

`java.lang` is imported automatically (String, System, Math, Integer, Thread, Exception). Other packages must be imported, e.g. `java.util.Scanner`.

**18. What are the features of Java?**

Simple, object-oriented, platform independent, secure (no pointers, bytecode verifier), robust (strong typing, exceptions, garbage collection), multithreaded, and fast thanks to the JIT compiler.

**19. What is the JIT compiler?**

The JVM first interprets bytecode. The just-in-time compiler turns frequently run ("hot") code into native machine code while the program runs, so it gets faster.

**20. What is garbage collection?**

The JVM frees the memory of objects that no reference points to any more. There is no `free` or `delete`. `System.gc()` only requests a collection.

**21. Is Java purely object-oriented?**

No: it has primitive types and static members. Wrapper classes (`Integer`, `Double`, `Character`) turn primitives into objects, and autoboxing converts between them automatically.

**22. What are the naming conventions?**

Classes in PascalCase (`BankAccount`), methods and variables in camelCase (`calcTotal`), constants in UPPER_CASE (`MAX_SIZE`), packages in lowercase (`orderpack`).

---

## 2. Operators, Control Statements and Loops

From A1, A2 and the patterns in A3 Q3–Q5.

**1. How do `/` and `%` work on integers?**

Integer division drops the fraction: `7 / 2` is 3 and `7 % 2` is 1. The sign of `%` follows the left operand: `-7 % 2` is -1. With `b = 0`, `a / b` in A1 Q1 throws `ArithmeticException: / by zero`; with doubles, `5.0 / 0` is `Infinity` and no exception is thrown.

**2. `=` vs `==`?**

`=` assigns, `==` compares. For objects `==` compares references, not contents (see section 3).

**3. `&&` vs `&`?**

`&&` is short-circuit: the right side runs only if the left side is true, so `s != null && s.length() > 0` is safe. `&` always evaluates both sides; on integers it is bitwise AND (used in A1 Q17).

**4. What are the bitwise operators?**

`&` AND, `|` OR, `^` XOR, `~` NOT, `<<` left shift (× 2), `>>` right shift keeping the sign, `>>>` unsigned right shift (fills with 0).

**5. What is the ternary operator?**

`condition ? a : b`. A1 Q12 prints `prime ? " is prime" : " is not prime"`.

**6. `i++` vs `++i`?**

Post-increment uses the old value and then adds 1; pre-increment adds 1 first. With `i = 5`, `j = i++` gives j = 5, i = 6; `j = ++i` gives 6 for both.

**7. What are the loops in Java?**

`for` (known count), `while` (condition checked first, may run 0 times), `do-while` (runs at least once: the menu in A4 Q2 and the y/n loop in A10 Q7) and the enhanced `for (int x : a)` (no index, read-only traversal).

**8. `break` vs `continue`?**

`break` leaves the loop (A1 Q12 stops at the first divisor). `continue` skips to the next iteration (A3 Q33 skips stop words).

**9. What can a `switch` work on?**

`int` and smaller types, `char`, `String` (Java 7) and enums. Without `break` the cases fall through. Java 14 added the arrow form `case 1 -> ...`, which does not fall through.

**10. Why does the prime check loop only while `i * i <= n`?**

If n has a divisor bigger than √n, its partner divisor is smaller than √n and was already found. So only numbers up to √n are tried: O(√n) instead of O(n).

**11. Why does A1 Q12 start with `boolean prime = n > 1`?**

0, 1 and negative numbers are not prime, and for them the loop never runs, so the starting value decides the answer.

**12. How do nested loops print a pattern (A3 Q3–Q5)?**

The outer loop counts rows. The inner loop(s) print what goes in one row (spaces, then stars or numbers), and `println()` after them ends the row.

**13. In A3 Q5, how many spaces and stars are in row i?**

`rows - i` blank units and `2 * i - 1` stars, so the rows have 1, 3 and 5 stars.

**14. How does A3 Q4 print 1 to 10 in rows of 4, 3, 2, 1?**

A counter `num` declared outside both loops keeps increasing. The outer loop runs `rows` from 4 down to 1, and the inner loop prints `rows` numbers.

**15. What is a labelled break?**

`outer: for (...) { for (...) { if (found) break outer; } }` leaves both loops at once. The search in A3 Q10 could use it to stop as soon as the element is found.

**16. Why does `short s = 1; s = s + 1;` not compile, but `s += 1` does?**

`s + 1` is an `int`, and assigning it to a `short` needs a cast ("possible lossy conversion"). Compound operators such as `+=` cast automatically.

---

## 3. Arrays and Strings

From A3 (arrays, 2D arrays, strings and regular expressions) and A1 Q7, A1 Q15.

**1. What is an array?**

A fixed-size, indexed group of elements of one type, stored together. The index starts at 0 and the size is `a.length`. In Java an array is an object.

**2. How do you create an array?**

`int[] a = new int[5];` (all elements 0), `int[] a = {1, 2, 3};` or `new int[]{1, 2, 3}`.

**3. What happens with an index outside the array?**

`ArrayIndexOutOfBoundsException` at run time. Java checks bounds; C does not.

**4. `length` vs `length()` vs `size()`?**

`array.length` is a field, `string.length()` is a method, `list.size()` is the method for collections.

**5. What is a 2D array?**

An array of arrays: `int[][] m = new int[3][4]` in A3 Q11. `m.length` is the number of rows and `m[0].length` the number of columns. Rows can have different lengths (jagged array).

**6. How are the diagonals found (A3 Q7)?**

Principal diagonal: `m[i][i]`. Secondary diagonal: `m[i][n - 1 - i]`. For {{1,2,3},{4,5,6},{7,8,9}} both sums are 15 and the total is 30: the centre 5 is counted twice.

**7. When can two matrices be multiplied (A3 Q9)?**

When the columns of A equal the rows of B. `prod[i][j] = Σ a[i][k] × b[k][j]` needs three nested loops: O(n³).

**8. Why `a.clone()` and not `b = a` in A1 Q15 and A3 Q1?**

`b = a` copies only the reference: both names point to the same array, so swapping in `b` also changes `a`. `clone()` creates a new array, which is what "create a new array" asks for. `Arrays.copyOf(a, a.length)` does the same.

**9. Is `clone()` a deep copy?**

No, it is shallow. For an array of objects (A4 Q11 sorts `arr.clone()`), the new array holds the same object references; only the order is independent.

**10. What does the `Arrays` class offer?**

Static helpers in `java.util.Arrays`: `toString`, `sort`, `binarySearch`, `fill`, `copyOf`, `equals`. A4 Q8 uses `Arrays.sort` with a Comparator.

**11. Why print with `Arrays.toString(a)`?**

`System.out.println(a)` prints the type and hash code, like `[I@1b6d3586`, not the elements.

**12. What is a String? Is it mutable?**

A class in `java.lang` holding a sequence of characters. It is immutable: `toUpperCase()`, `replace()` and the other methods return a new String and leave the original unchanged.

**13. Why are Strings immutable?**

So they can be shared safely in the string pool, used by many threads without locking, and used as HashMap keys (the hash code is cached). It also helps security: a file name or URL can't change after it has been checked.

**14. What is the string pool? Literal vs `new`?**

`String a = "Java";` reuses one shared object in the string constant pool. `new String("Java")` always creates a new object on the heap.

**15. `==` vs `equals()` for Strings?**

`==` compares references, `equals()` compares the characters. A3 Q2 must use `line.equals("good bye")`: a line read by Scanner is a new object, so `==` would never be true. `equalsIgnoreCase()` ignores case (A10 Q7).

**16. String vs StringBuilder vs StringBuffer?**

String is immutable. StringBuilder is mutable and fast but not synchronized. StringBuffer is mutable and synchronized (thread-safe, slower). A8 Q7 uses `StringBuilder.reverse()`, and A7 Q3 builds each output line in a StringBuilder.

**17. Why is `bin = (n % 2) + bin` (A1 Q3) slow for long strings?**

Each `+` creates a new String, so building a string of n characters this way costs O(n²). For an `int` (at most 31 digits) it does not matter. A StringBuilder or `Integer.toBinaryString(n)` is better.

**18. Name common String methods.**

`length`, `charAt`, `substring`, `indexOf`, `contains`, `equals`, `compareTo`, `toUpperCase`, `toLowerCase`, `trim`, `split`, `replace`, `toCharArray`, `isEmpty`, `startsWith`.

**19. What does `split("\\s+")` do?**

It splits on one or more whitespace characters (a regular expression). The backslash is doubled because `\s` is written inside a Java string literal. A8 Q5 calls `trim()` first; otherwise leading spaces produce an empty first word.

**20. Which `Character` methods are used in A1 Q7?**

`isLetter`, `isDigit` and `isWhitespace`; A8 Q8 also uses `isUpperCase`, `isLowerCase`, `toUpperCase` and `toLowerCase`.

**21. What does `bin.charAt(i) - '0'` do (A1 Q4)?**

A char is a number (its Unicode value). '1' minus '0' is 1, so it converts a digit character to its int value.

**22. Which classes are used for regular expressions (A3 Q35)?**

`java.util.regex.Pattern` compiles the expression and `Matcher` searches the text: `find()` moves to the next match and `group()` returns the matched text. `String.matches()` checks a whole string.

---

## 4. Classes, Objects, Constructors and Methods

From A3 Q12–Q32: constructors, overloading and functions (static methods).

**1. Class vs object?**

A class is a blueprint (fields and methods). An object is an instance of a class, created with `new` and stored on the heap.

**2. What does `new` do?**

It allocates memory on the heap, sets the fields to their default values, runs the constructor and returns the reference.

**3. What is a constructor?**

A special method with the same name as the class and no return type, called automatically by `new` to initialise the object.

**4. What is the default constructor?**

If a class has no constructor, the compiler adds a no-argument one. If you write any constructor (as in A3 Q14), the default one is not added, so `new Product()` would not compile.

**5. What is constructor overloading (A3 Q12, A3 Q18)?**

Several constructors with different parameter lists: `Time(h)`, `Time(h, m)` and `Time(h, m, s)`. The arguments decide which one runs.

**6. What is constructor chaining with `this()` (A3 Q12, A3 Q17, A3 Q18)?**

One constructor calls another of the same class: `Time(int h) { this(h, 0, 0); }`. `this(...)` must be the first statement. Only one constructor then assigns the fields, so nothing is repeated.

**7. What are the uses of `this`?**

It refers to the current object. It separates a field from a parameter with the same name (`this.price = price` in A3 Q14), calls another constructor (`this(...)`), and passes the current object (`b.addActionListener(this)` in A8 Q2).

**8. What if A3 Q14 wrote `price = price;`?**

The parameter hides the field, so the parameter is assigned to itself and the field stays 0.0. That is why it says `this.price = price`.

**9. Can a constructor return a value, or be static, final or abstract?**

No to all. If you write a return type, even `void`, it becomes an ordinary method. A constructor can be `private` (used for singletons).

**10. What is method overloading (A3 Q23)?**

Several methods with the same name and different parameter lists (number, type or order). The compiler picks one at compile time (static polymorphism). A different return type alone is not enough.

**11. Which `area()` runs for `area(5.0)` and for `area(4, 5)`?**

`area(5.0)` calls the one-parameter version (circle). `area(4, 5)` calls the rectangle version: the ints are widened to double.

**12. Static method vs instance method?**

A static method belongs to the class and runs without an object; the functions in A3 Q20–Q32 are static so `main` can call them directly. An instance method needs an object and can use its fields.

**13. Why can't `main` call a non-static method directly?**

`main` is static, so there is no current object (`this`). The compiler says "non-static method cannot be referenced from a static context". Create an object first, or make the method static.

**14. What is a static variable?**

One copy shared by the class and all its objects. In A7 Q1, `static long startTime` is shared by the three threads. Instance variables have one copy per object.

**15. What is a static block?**

`static { ... }` runs once when the class is loaded, before `main`. It is used to initialise static data.

**16. Is Java pass by value or pass by reference?**

Always pass by value. For objects the value passed is the reference, so a method can change the object's fields (`accept(sc)` fills the Voter in A4 Q7), but assigning a new object to the parameter does not affect the caller.

**17. Why does `add()` in A3 Q13 return a new ComplexNumber?**

So neither operand changes. (3 + 2i) + (1 − 5i) prints `4.0 - 3.0i`.

**18. What is recursion?**

A method that calls itself, with a base case to stop: `long factorial(int n) { return n <= 1 ? 1 : n * factorial(n - 1); }`. A3 Q30 uses a loop instead. Every call uses stack space, and very deep recursion throws `StackOverflowError`.

**19. What is encapsulation?**

Keeping fields private and giving access through methods (getters and setters), so the class controls its data. In A5 Package Q2, `name` is hidden outside the package and read through `getName()`.

**20. What are the four pillars of OOP?**

Encapsulation, inheritance, polymorphism and abstraction.

**21. What is `toString()`?**

A method of `Object` that returns the object as text; `println(obj)` calls it. A10 Q6 overrides it to print "id | name | prize". Without the override you get something like `Product@1b6d3586`.

**22. What is a getter / setter?**

Methods that read and change a private field: `getName()`, `setName(String n)`. A setter can validate the value before storing it.

---

## 5. Inheritance, super and Polymorphism

From A3 Q16, A3 Q19 and A4: extends, super(), overriding and arrays of objects.

**1. What is inheritance?**

A subclass acquires the fields and methods of a superclass using `extends`. It gives code reuse and an IS-A relationship: Student IS-A Person (A3 Q16).

**2. Which types of inheritance does Java support?**

Single, multilevel and hierarchical (A4 Q1: Employee → TemporaryEmployee and PermanentEmployee). Multiple inheritance of classes is not allowed; a class can implement many interfaces instead.

**3. Why no multiple inheritance of classes?**

The diamond problem: if two parents have the same method, it is ambiguous which one the child inherits. With interfaces, a class whose two interfaces have the same default method must override it.

**4. What are the uses of `super`?**

`super(...)` calls the parent constructor and must be the first statement (A3 Q16, A4 Q1). `super.method()` calls the parent's version of an overridden method. `super.field` reaches a parent field hidden by a child field.

**5. What if a subclass constructor does not call `super(...)`?**

The compiler inserts `super()`. If the parent has only a parameterised constructor, like `Person(String, int)` in A3 Q16, that is a compile error. That is why Student calls `super(name, age)`.

**6. In what order do constructors run?**

Parent first, then child, from the top of the hierarchy down.

**7. Can `this()` and `super()` be in the same constructor?**

No. Both must be the first statement, so only one of them is possible.

**8. What is method overriding (A4 Q1)?**

A subclass gives its own body for an inherited method with the same signature: TemporaryEmployee and PermanentEmployee each override `calcsal()`. Rules: same name and parameters, same or covariant return type, access not more restrictive. Static, final and private methods cannot be overridden.

**9. What does `@Override` do?**

It asks the compiler to check that the method really overrides one. A typo such as `calcSal()` then becomes an error instead of silently creating a new method.

**10. Overloading vs overriding?**

Overloading: same name, different parameters, usually in one class, chosen at compile time. Overriding: same signature in a subclass, chosen at run time.

**11. What is dynamic method dispatch?**

A parent reference can hold a child object: `Employee t = new TemporaryEmployee(...)`. `t.calcsal()` runs TemporaryEmployee's version, chosen at run time from the object's real type. This is run-time polymorphism.

**12. Upcasting vs downcasting?**

Upcasting (child to parent reference) is automatic. Downcasting needs a cast and fails with `ClassCastException` if the object is of another type, so check with `instanceof` first. A9 Q4 casts `(Checkbox) e.getSource()`.

**13. In A1 Q9 and A3 Q19, whose methods are called?**

`printEven()` and `printOdd()` are defined only in the superclass. The subclass is empty and inherits both, so calling them on the subclass object runs the superclass code. That is what "two methods of the same super class" means.

**14. What does `final` mean?**

A final variable is a constant, a final method cannot be overridden, a final class cannot be extended (String, Integer, Math).

**15. What is the `Object` class?**

The root of every class; a class without `extends` extends Object. Its methods include `toString`, `equals`, `hashCode`, `getClass`, `clone`, `wait`, `notify` and `notifyAll`.

**16. Are private members inherited?**

They exist inside the child object but the child cannot access them. Use protected fields or getters.

**17. IS-A vs HAS-A?**

IS-A is inheritance: Marks extends Student (A4 Q5). HAS-A is composition: a class holds a reference to another, as MessageThread holds a Turn object in A7 Q2.

**18. What does `new Staff[n]` create (A4 Q6)?**

An array of n null references, not n objects. Each element needs its own `new Staff(...)`; using `s[i]` before that throws `NullPointerException`.

---

## 6. Abstract Classes and Interfaces

From A4 Q4, A4 Q9–Q12 and A5 Interface Q1–Q3.

**1. What is an abstract class?**

A class declared `abstract` that cannot be instantiated. It can have abstract methods (no body) as well as normal methods, fields and constructors. Staff in A4 Q12 has the abstract `calculateSalary()` and the normal `initData()`.

**2. What is an abstract method?**

A declaration without a body, ending with `;`. Every concrete subclass must override it, or be abstract itself.

**3. Can we create an object of an abstract class?**

No: `new Employee()` in A4 Q9 is a compile error. A reference of that type is allowed: `Employee m = new Manager();`.

**4. Can an abstract class have a constructor?**

Yes. It runs when a subclass object is created, through `super()`.

**5. Can an abstract class have no abstract methods?**

Yes. It then only stops anyone from creating objects of it.

**6. What is an interface?**

A contract that says what a class must do, not how. Its methods are `public abstract` by default and its fields are `public static final` constants. A class uses it with `implements`.

**7. Why are the methods `public` in Student of A4 Q4?**

Interface methods are public, and an overriding method cannot reduce visibility. Without `public` the compiler reports "attempting to assign weaker access privileges; was public".

**8. What did Java 8 and 9 add to interfaces?**

Java 8: `default` methods (with a body) and `static` methods. Java 9: `private` methods. Interfaces still have no instance fields and no constructors.

**9. Abstract class vs interface?**

- Abstract class: abstract and normal methods, any fields, constructors, any access modifiers; a class can extend only one.
- Interface: abstract methods (plus default, static and private ones), only constants, no constructors, public members; a class can implement many.
- Use an abstract class for closely related classes that share code (Employee, Order). Use an interface for a capability that unrelated classes share (CalculateResult, Runnable, ActionListener).

**10. Can a class implement several interfaces?**

Yes: `class A9Q02 extends Frame implements ActionListener, ItemListener`. This is how Java gets multiple inheritance of type.

**11. Can an interface extend another interface?**

Yes, and it can extend several: `interface C extends A, B`.

**12. Why write `CompoundInterest ci = new CIDemo();` (A5 Interface Q1)?**

To program to the interface: the caller depends only on the contract, so another implementation can be swapped in without changing the calling code.

**13. What is a marker interface?**

An interface with no methods that marks a class for special treatment, such as `Serializable` and `Cloneable`.

**14. What is a functional interface?**

An interface with exactly one abstract method, such as `Runnable` or `Comparator`. It can be implemented with a lambda (A7 Q4, A7 Q5 and the sorting in A4 Q8 and A4 Q11).

**15. What is a lambda expression?**

A short anonymous function that implements a functional interface: `(a, b) -> Double.compare(b.sortValue(), a.sortValue())`.

**16. What is an anonymous inner class?**

A class without a name, declared and created in one expression. Every AWT program here closes its window with `new WindowAdapter() { public void windowClosing(...) { ... } }`.

**17. Why does Order in A4 Q11 declare an abstract `sortValue()`?**

So one `showTop5()` method can sort any kind of order: PurchaseOrder returns its bill amount and SalesOrder its quantity. That is polymorphism instead of an if-else on the type.

---

## 7. Packages and Access Modifiers

From A5 Package Q1–Q4.

**1. What is a package?**

A namespace (a folder) grouping related classes and interfaces. It avoids name clashes, controls access and organises code. Built-in examples: `java.lang`, `java.util`, `java.io`, `java.awt`.

**2. How do you create a package?**

Write `package orderpack;` as the first statement and keep the file in a folder named `orderpack`. A file may have only one public class, and the file must be named after it.

**3. How do you compile and run A5 Package Q1?**

`javac -d . orderpack/*.java A5P1.java`, then `java A5P1`. `-d .` puts each `.class` file in a folder matching its package, under the current folder.

**4. What are the ways to use a class from another package?**

`import pack1.Student;` (one class), `import orderpack.*;` (every class of that package) or the fully qualified name without an import, as A3 Q9 writes `java.util.Arrays.toString(r)`.

**5. Does `import java.awt.*;` also import `java.awt.event`?**

No. Sub-packages are separate packages, so the AWT programs import both.

**6. What are the access modifiers?**

- `private`: only inside the class.
- default (no keyword): the same package.
- `protected`: the same package, plus subclasses in other packages.
- `public`: everywhere.

**7. Why does A5P2 call `top.getName()` instead of `top.name`?**

In `staffpack.Staff`, `name` has default access, so it is visible only inside staffpack. A5P2 is outside the package, so `top.name` would not compile. `salary` is public, so `x.salary` works.

**8. Why are Order and its fields public in A5 Package Q1?**

A class without `public` can't be used outside its package, so A5P1 could not import it. The fields are public so A5P1 can sort on `billAmount` directly.

**9. What is CLASSPATH?**

The list of folders and JAR files where `java` and `javac` look for classes. Set it with `-cp` or the CLASSPATH variable; by default it is the current folder.

**10. What is a JAR file?**

A Java ARchive: a zip of `.class` files and a manifest, made with `jar cf app.jar ...`. If the manifest names a Main-Class, it runs with `java -jar app.jar`.

**11. What is a static import?**

`import static java.lang.Math.*;` lets you write `sqrt(x)` instead of `Math.sqrt(x)`.

**12. What error do you get when running from the wrong folder?**

"Could not find or load main class". The class must be found through the classpath, so run from the folder that contains the package folders.

---

## 8. Exception Handling

From A6.

**1. What is an exception?**

An event at run time that breaks the normal flow of the program, such as dividing by zero. Java creates an exception object and throws it.

**2. What is the exception hierarchy?**

`Throwable` has two branches: `Exception` (including `RuntimeException`) and `Error`. See A6 Q9 (b) for Exception vs Error.

**3. Checked vs unchecked exceptions?**

Checked exceptions are checked by the compiler: they must be caught or declared with `throws` (IOException, InterruptedException, and user exceptions that extend Exception). Unchecked exceptions are RuntimeException and its subclasses (ArithmeticException, NullPointerException, ArrayIndexOutOfBoundsException, NumberFormatException) plus all Errors; handling them is optional.

**4. What are the five keywords?**

`try`, `catch`, `finally`, `throw` and `throws`.

**5. How do try, catch and finally run?**

The risky code goes in `try`. When an exception occurs, the rest of `try` is skipped and the matching `catch` runs. `finally` runs in every case, even after a `return`, and is used to close resources.

**6. How do multiple catch blocks work (A6 Q6)?**

They are checked from top to bottom and the first matching one runs. A subclass must come before its superclass, otherwise the compiler reports "exception has already been caught". Java 7 multi-catch: `catch (QuantityException | PriceException e)`.

**7. How do you create a user-defined exception?**

Extend `Exception` (checked) or `RuntimeException` (unchecked) and pass the message to `super(msg)`. Every program in A6 does this.

**8. Why do the A6 exception classes call `super(msg)`?**

The `Exception` class stores the message, and `getMessage()` returns it. Without `super(msg)`, `getMessage()` returns null.

**9. Why does `accept()` in A6 Q6 declare `throws` but `main` doesn't?**

`accept()` throws checked exceptions it does not catch, so it must declare them. `main` catches them in its try-catch, so it has nothing to declare.

**10. In A6 Q6, what happens if item 2 has quantity 0?**

The exception jumps out of the loop to the catch block: items 3–5 are never asked for and no item is displayed. To skip only the bad item, put the try-catch inside the loop.

**11. `getMessage()` vs `toString()` vs `printStackTrace()`?**

`getMessage()` gives only the message. `toString()` gives the class name, ": " and the message. `printStackTrace()` prints that plus the chain of calls with line numbers, to `System.err`.

**12. Can we write `try` without `catch`?**

Yes, with `finally` or as try-with-resources. A `try` alone does not compile.

**13. What is try-with-resources (used in A8)?**

`try (BufferedReader br = new BufferedReader(...)) { ... }` closes the resource automatically at the end, even when an exception occurs. The resource must implement `AutoCloseable`. Added in Java 7.

**14. When does `finally` not run?**

When `System.exit()` is called, the JVM crashes or the thread is killed.

**15. What happens to an exception nobody catches?**

It moves up the call stack. If `main` does not catch it, the default handler prints the stack trace and the thread ends.

**16. What is exception propagation?**

An exception not caught in a method passes to its caller. In A6 Q11, `checkAge()` throws and `main` catches.

**17. Can you rethrow an exception?**

Yes: `throw e;` inside the catch block, or wrap it: `throw new MyException("...", e)`. The original stays available through `getCause()` (chained exception).

**18. Which run-time exceptions can these programs raise?**

`ArithmeticException` (A1 Q1 with b = 0), `ArrayIndexOutOfBoundsException` (A1 Q8 without an argument), `NumberFormatException` (`parseInt("abc")`), `InputMismatchException` (`nextInt()` given text) and `NullPointerException` (an array of objects that was never filled).

**19. Why do the A6 programs throw and catch in the same method?**

Only to show the mechanism. In real code a method such as `validate()` throws, and its caller decides how to handle it.

**20. `throw` vs `throws`?**

`throw` raises one exception object inside a method body. `throws` in the method signature lists the exceptions that may come out of it. See A6 Q11.

---

## 9. Multithreading

From A7, and the threaded applets of A8 and A9.

**1. Process vs thread?**

A process is a running program with its own memory. A thread is a path of execution inside a process. Threads share the process memory, so they are light-weight and communicate easily, but they need synchronization.

**2. How do you create a thread?**

Extend `Thread` and override `run()` (A7 Q1, A7 Q3), or implement `Runnable` and pass it to `new Thread(r)` (the applets in A7 Q9 and A7 Q10; lambdas in A7 Q4 and A7 Q5). A third way is a `Callable` given to an `ExecutorService`, which can return a value.

**3. `start()` vs `run()`?**

`start()` creates a new thread, and that thread calls `run()`. Calling `run()` yourself is an ordinary method call in the current thread: no new thread is created.

**4. Can a thread be started twice?**

No. The second `start()` throws `IllegalThreadStateException`. A finished thread cannot be restarted.

**5. What is the thread life cycle?**

NEW → RUNNABLE → BLOCKED / WAITING / TIMED_WAITING → TERMINATED. A7 Q4 prints them with `getState()`. Java's `Thread.State` has no separate RUNNING state; a running thread is RUNNABLE.

**6. What does `sleep()` do?**

`Thread.sleep(ms)` pauses the current thread for at least ms milliseconds (state TIMED_WAITING). It throws the checked `InterruptedException` and does not release any lock the thread holds.

**7. What does `join()` do?**

`t.join()` makes the calling thread wait until t finishes. In A7 Q12, main starts the sin, cos and tan threads and joins all three before printing.

**8. What if A7 Q12 printed the results without `join()`?**

main might print before the threads finish and show 0.0, the default value of `result`. The output would change from run to run.

**9. What is thread priority?**

A number from 1 (MIN_PRIORITY) to 10 (MAX_PRIORITY), default 5, set with `setPriority()`. It is only a hint to the scheduler; it does not guarantee any order.

**10. What is a daemon thread?**

A background service thread, such as the garbage collector. The JVM exits when only daemon threads are left. Call `setDaemon(true)` before `start()`.

**11. Why does the output order change from run to run?**

The operating system's scheduler decides which thread runs and for how long. That is not predictable.

**12. What is a race condition?**

Two threads read and change shared data at the same time, and one update is lost. `count++` is three steps (read, add, write). The unsafe counter in A7 Q5 shows it.

**13. What is synchronization?**

Only one thread at a time may run code guarded by an object's lock (monitor). A synchronized method locks `this` (or the class, for a static method). A synchronized block locks the object you name, for just that part of the code.

**14. Synchronized method vs synchronized block?**

A block can lock any object and only the lines that need it, so threads wait less. A method is simpler to write.

**15. What are `wait()`, `notify()` and `notifyAll()`?**

Methods for inter-thread communication. `wait()` releases the lock and waits; `notify()` wakes one waiting thread; `notifyAll()` wakes all of them. They must be called inside `synchronized` on the same object, otherwise `IllegalMonitorStateException` is thrown.

**16. Why are they methods of Object and not of Thread?**

They work on an object's lock, and any object can be used as a lock.

**17. Why `while (full) wait();` and not `if` (A7 Q6)?**

After waking up, the thread must check the condition again: another thread may have changed it, and spurious wake-ups can happen.

**18. `sleep()` vs `wait()`?**

`sleep()` is a static Thread method, keeps the lock and wakes after the time. `wait()` is an Object method, releases the lock, wakes on `notify()` (or a timeout) and must be called in synchronized code.

**19. What is a deadlock?**

Two threads each hold a lock and wait forever for the lock the other holds. Avoid it by always taking locks in the same order, or by using timeouts.

**20. What is the producer-consumer problem (A7 Q6)?**

A producer puts items into a shared buffer and a consumer takes them out. The producer waits while the buffer is full, the consumer waits while it is empty, and each notifies the other.

**21. How do you get a thread's name?**

`getName()` gives names such as Thread-0. `Thread.currentThread()` returns the running thread (A7 Q8).

**22. Is `main` a thread? When does the program end?**

Yes, the JVM starts a thread called "main". The program ends when all non-daemon threads finish: in A7 Q1, `main` ends at once, but the program runs for about 11 seconds.

**23. What is a thread pool?**

An `ExecutorService` from `java.util.concurrent` (`Executors.newFixedThreadPool(3)`) reuses a fixed number of threads for many tasks. Java 21 added virtual threads: very light threads managed by the JVM, e.g. `Executors.newVirtualThreadPerTaskExecutor()`.

**24. Process-based vs thread-based multitasking?**

Process-based runs several programs at once. Thread-based runs several tasks inside one program; it is lighter and is what Java multithreading gives.

---

## 10. File Handling

From A8.

**1. What is a stream?**

A sequence of data flowing from a source (input stream) or to a destination (output stream). The classes are in `java.io`.

**2. Byte streams vs character streams?**

Byte streams (`InputStream`, `OutputStream`, e.g. FileInputStream) move raw bytes: images and binary files. Character streams (`Reader`, `Writer`, e.g. FileReader, BufferedReader, FileWriter, PrintWriter) move text and handle the character encoding.

**3. Why wrap FileReader in a BufferedReader?**

Buffering reads a large block at a time, so there are fewer disk reads, and it adds `readLine()`.

**4. What does `readLine()` return at the end of the file?**

`null`, hence `while ((line = br.readLine()) != null)`. The line-end characters are removed, which is why A8 Q5 counts characters without them.

**5. What does `new FileWriter(f2, true)` mean (A8 Q4)?**

`true` is append mode: new text is added at the end. Without it the file is emptied first. If the file does not exist, it is created.

**6. What is PrintWriter?**

A Writer with `print`, `println` and `printf`. Its methods don't throw IOException; call `checkError()` to find out whether writing failed.

**7. What is the File class?**

It represents a path, not the file's content: `exists()`, `isFile()`, `isDirectory()`, `canRead()`, `length()`, `delete()`, `getName()`, `getCanonicalPath()`, `list()`, `mkdir()`.

**8. Why must files be closed?**

To flush buffered data to disk and release the operating system's file handle. A writer that is never closed or flushed can leave an empty output file. try-with-resources closes it automatically.

**9. FileNotFoundException vs IOException?**

FileNotFoundException is a subclass of IOException, thrown when a file can't be opened. IOException covers any input/output failure. Both are checked, which is why the A8 programs declare `throws IOException`.

**10. Why does A8 Q4 compare canonical paths?**

So `a.txt` and `./a.txt` are recognised as the same file. Appending a file to itself while reading it would keep growing it. `getCanonicalPath()` resolves `.`, `..` and links.

**11. What is serialization?**

Turning an object into a byte stream to save or send it: `ObjectOutputStream.writeObject()`. The class must implement `Serializable`, and `transient` fields are skipped. `ObjectInputStream.readObject()` rebuilds the object (deserialization).

**12. What is RandomAccessFile (A8 Q10)?**

A class that can read and write at any position of a file. It keeps a file pointer that `seek()` moves, opens in "r" or "rw" mode, and implements DataInput and DataOutput; it is not a stream class.

**13. Why `seek(2 * 4)` to reach the 3rd number in A8 Q10?**

`writeInt` writes 4 bytes, so the numbers start at bytes 0, 4, 8, … and the 3rd starts at byte 8. The file is 5 × 4 = 20 bytes long.

**14. What are DataInputStream and DataOutputStream?**

Streams that read and write primitive values in binary: `readInt()`, `writeDouble()` and so on.

**15. What does `java.nio.file` offer?**

A newer API: `Path.of(name)`, `Files.readAllLines(path)`, `Files.write`, `Files.copy`, `Files.lines`. A8 Q1 could be `Files.readAllLines(Path.of(name))` followed by a reverse.

**16. What are `System.in`, `System.out` and `System.err`?**

The standard input (an InputStream), output and error output (PrintStreams).

**17. How do A8 Q5 and A8 Q9 count words?**

Each non-empty line is trimmed and split on `\\s+`; the number of parts is the number of words in that line.

**18. How do you read a file character by character?**

`int c; while ((c = reader.read()) != -1) { ... }`. `read()` returns the character as an int, and -1 at the end of the file.

---

## 11. AWT, Applets, Events and Swing

From A9, A8 Q2, A8 Q3, A8 Q6 and the threaded applets in A7 Q9 and A7 Q10.

**1. What is AWT?**

The Abstract Window Toolkit (`java.awt`), Java's first GUI library. Its components are drawn by the operating system's native controls ("heavy-weight"), so the look depends on the platform.

**2. AWT vs Swing?**

Swing (`javax.swing`) is built on AWT. Its components are light-weight (drawn by Java), look the same on every platform, support pluggable look-and-feel and include richer components (JTable, JTree, JTabbedPane). Class names start with J: JFrame, JButton. Swing is not thread-safe: change the UI on the Event Dispatch Thread (`SwingUtilities.invokeLater`).

**3. What is the AWT class hierarchy?**

Component → Container → Window → Frame (and Dialog). Container → Panel → Applet. Button, Label, TextField, Checkbox and Choice are Components.

**4. Frame vs Panel?**

A Frame is a top-level window with a title bar and border; its default layout is BorderLayout. A Panel has no title bar and sits inside another container (default FlowLayout). A9 Q1 and A9 Q4 group components in panels.

**5. What are the two ways to create a Frame?**

Extend Frame (every A9 program) or create an object: `Frame f = new Frame("Title")` (the `main` of A7 Q9).

**6. Why call `setSize()` and `setVisible(true)`?**

A new Frame has size 0 and is invisible until you call them.

**7. Why doesn't an AWT window close with the X button by itself?**

A Frame has no default close action. You handle `windowClosing` (here with a WindowAdapter) and call `dispose()` or `System.exit(0)`. In Swing: `setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE)`.

**8. What is the delegation event model?**

A source (a Button) creates an event object (ActionEvent) and passes it to every registered listener (an object implementing ActionListener), which handles it in `actionPerformed()`. Register with `addActionListener(this)`.

**9. Which listeners are used here?**

- ActionListener, `actionPerformed`: buttons, menu items, Enter in a TextField.
- ItemListener, `itemStateChanged`: Checkbox, Choice, CheckboxMenuItem.
- WindowListener, `windowClosing` and six others.
- Others: MouseListener (`mouseClicked`), KeyListener (`keyPressed`), TextListener.

**10. What is an adapter class?**

An abstract class with empty bodies for every method of a listener interface, so you override only the one you need. WindowListener has 7 methods; WindowAdapter lets you write only `windowClosing`.

**11. `getSource()` vs `getActionCommand()`?**

`getSource()` returns the component that fired the event (A9 Q6 compares it with the `upper` button). `getActionCommand()` returns its command string, which is the label by default (A9 Q1 reads "+" or "7").

**12. How are radio buttons made in AWT (A9 Q3)?**

Checkboxes added to the same CheckboxGroup; only one can be selected, and `group.getSelectedCheckbox()` tells which. In Swing: JRadioButton in a ButtonGroup.

**13. Choice vs List?**

A Choice is a drop-down that shows one item (the flavours in A9 Q2). A List shows several rows and can allow multiple selection.

**14. TextField vs TextArea?**

A TextField holds one line, a TextArea many lines (A9 Q10). `setEditable(false)` makes either read-only, as for the result fields.

**15. What is a layout manager?**

An object that sizes and places the components of a container: FlowLayout, BorderLayout, GridLayout, CardLayout and GridBagLayout (see A9 Q8). `setLayout(null)` means absolute positions set with `setBounds()`.

**16. How is a menu built (A8 Q6, A9 Q10)?**

MenuBar → Menu → MenuItem, then `frame.setMenuBar(mb)`. A Menu added to another Menu becomes a sub-menu ("Special"), a CheckboxMenuItem shows a tick, and `addSeparator()` draws a line. Swing uses JMenuBar, JMenu, JMenuItem and `setJMenuBar()`.

**17. What is an applet?**

A small program, a subclass of `java.applet.Applet` (itself a Panel), that ran inside a web page or the appletviewer tool. It has no `main()`; the browser calls its life-cycle methods.

**18. What is the applet life cycle?**

`init()` once when loaded, `start()` each time it becomes visible, `paint(Graphics g)` to draw, `stop()` when hidden, `destroy()` before it is unloaded.

**19. How does an applet get a parameter (A7 Q9)?**

From `<param name="radius" value="60">` inside the `<applet>` tag, read in `init()` with `getParameter("radius")`, which returns a String or null.

**20. Are applets still used? Will these programs run?**

No. Browsers dropped the Java plug-in years ago. The Applet API was deprecated in Java 9, appletviewer was removed in JDK 11, and the API itself was removed in JDK 26 (JEP 504). The applet programs here also have a `main()` that puts the applet into a Frame and calls `start()`, so they run as normal applications, but only on JDK 25 or older.

**21. `paint()` vs `repaint()` vs `update()`?**

`paint(Graphics g)` draws the component; you don't call it yourself. `repaint()` asks AWT to redraw soon: it calls `update()`, which clears the area and calls `paint()`. The thread in A7 Q9 calls `repaint()` every second.

**22. Which Graphics methods are used?**

`setColor`, `fillOval` (the circle in A7 Q9), `fillRect` (the signal box in A9 Q9), plus `drawLine`, `drawRect`, `drawOval`, `drawString` and `setFont`.

**23. Why do the colour circle and the traffic signal need a thread?**

The endless change-sleep loop would freeze the window if it ran in `paint()` or `init()`. A separate thread changes the state and calls `repaint()`, while the AWT event thread stays free to draw and handle clicks.

**24. What is a Canvas (A9 Q9)?**

A blank component for custom drawing: subclass it and override `paint()`.

---

## 12. Collection Framework

From A10, plus the collections used in A3 Q33, A3 Q35 and A8 Q1.

**1. What is the Collection Framework?**

Interfaces (List, Set, Queue, Map), classes (ArrayList, HashSet, HashMap …) and algorithms (sorting, searching) in `java.util` for storing and working with groups of objects. See A10 Q1.

**2. Collection vs Collections?**

`Collection` is the root interface of List, Set and Queue. `Collections` is a utility class of static methods: `sort`, `reverse`, `max`, `min`, `shuffle`, `unmodifiableList`, `synchronizedList`.

**3. Array vs ArrayList?**

An array has a fixed size, can hold primitives and has `length`. An ArrayList grows automatically, holds only objects (an `int` is autoboxed to Integer), uses `size()` and has methods such as `add`, `remove` and `contains`.

**4. ArrayList vs LinkedList?**

ArrayList uses a dynamic array: `get(i)` is O(1), but inserting or deleting in the middle is O(n). LinkedList is a doubly linked list: `get(i)` is O(n), adding or removing at either end is O(1), and it also works as a queue.

**5. ArrayList vs Vector?**

Vector is a legacy class and synchronized, so it is slower. By default Vector doubles its capacity when full; ArrayList grows by half.

**6. List vs Set?**

A List keeps insertion order, has indexes and allows duplicates. A Set allows no duplicates and has no index.

**7. HashSet vs LinkedHashSet vs TreeSet?**

HashSet: no order, O(1). LinkedHashSet: insertion order (A3 Q35 uses it to drop duplicates but keep the order found). TreeSet: sorted order, O(log n), no null.

**8. How does a HashSet find duplicates?**

`hashCode()` picks the bucket and `equals()` compares within it. For your own classes override both: equal objects must have equal hash codes.

**9. How does a HashMap work?**

An array of buckets. The key's `hashCode()` chooses the bucket, and `equals()` finds the key inside it. A bucket is a linked list, turned into a tree when it grows large (Java 8). `put` with an existing key replaces the value and returns the old one.

**10. HashMap vs Hashtable?**

Hashtable is legacy, synchronized and allows no null key or value. HashMap is not synchronized and allows one null key and null values. For threads, use ConcurrentHashMap.

**11. HashMap vs LinkedHashMap vs TreeMap?**

No guaranteed order / insertion order / sorted by key.

**12. What is an Iterator?**

An object that walks through a collection: `hasNext()`, `next()` and `remove()`. A10 Q7 prints the products with one. A ListIterator can also go backwards and `add` or `set` elements.

**13. Iterator vs Enumeration?**

Enumeration is the legacy version for Vector and Hashtable: `hasMoreElements()` and `nextElement()`, no remove. Iterator works with every collection, has `remove()` and is fail-fast.

**14. What is ConcurrentModificationException?**

It is thrown when a collection is changed structurally while being iterated, e.g. `list.remove(x)` inside a for-each loop. Use `iterator.remove()` or `list.removeIf(...)`.

**15. Comparable vs Comparator?**

Comparable gives a class its natural order through `compareTo(o)`; there is only one such order (String, Integer). A Comparator is a separate object with `compare(a, b)`, so there can be many orders. A4 Q8 sorts by fare, highest first, with `Comparator.comparingDouble(...).reversed()`.

**16. Why generics, as in `ArrayList<String>`?**

The compiler checks the element type, and no cast is needed when reading. A raw ArrayList accepts any Object and needs casts, which can fail with ClassCastException. The diamond `<>` lets the compiler infer the type.

**17. What is autoboxing?**

Automatic conversion between a primitive and its wrapper: `list.add(5)` stores `Integer.valueOf(5)`, and `int x = list.get(0)` unboxes it.

**18. `clear()` vs `removeAll()`?**

`clear()` removes every element and leaves the same, now empty, list (A10 Q3, A10 Q6). `removeAll(c)` removes only the elements that are also in c.

**19. How does A3 Q33 count word frequencies?**

With a `HashMap<String, Integer>`: `freq.put(w, freq.getOrDefault(w, 0) + 1)`. The entries are then sorted by count, highest first, with ties in alphabetical order. `freq.merge(w, 1, Integer::sum)` does the same counting.

**20. What are Queue, Deque and PriorityQueue?**

A Queue is first-in first-out: `offer`, `poll`, `peek`. A Deque allows both ends (ArrayDeque; also usable as a stack). A PriorityQueue always removes the smallest element first (natural order or a Comparator).

**21. What is the Stack class?**

A legacy last-in first-out class that extends Vector: `push`, `pop`, `peek`. ArrayDeque is now preferred.

**22. Fail-fast vs fail-safe iterators?**

Fail-fast iterators (ArrayList, HashMap) throw ConcurrentModificationException if the collection changes during iteration. Fail-safe ones (CopyOnWriteArrayList, ConcurrentHashMap) work on a copy or a weakly consistent view and don't throw.

---

## 13. Questions on Each Program

### A1 Q1 — Arithmetic operations

**1. What is the output for 17 and 5?** Sum 22, Multiply 85, Subtract 12, Divide 3, Remainder 2.

**2. What if b is 0?** `a / b` throws `ArithmeticException: / by zero` and the program stops. Check b first, or use double.

**3. Why the brackets in `"Sum = " + (a + b)`?** `+` runs left to right: without them, "Sum = " + 7 + 2 joins strings and prints "Sum = 72".

### A1 Q2 — Average of five numbers

**1. Why is `sum` a double?** So the average keeps its decimals. With an int sum, `sum / 5` would be integer division.

**2. How would you average N numbers?** Read N first, loop N times and divide by N; check that N is not 0.

### A1 Q3 — Decimal to binary

**1. Trace 10.** Remainders 0, 1, 0, 1, each put in front of the string: "1010".

**2. Why `bin = (n % 2) + bin` and not `bin + (n % 2)`?** The remainders come out lowest bit first, so each new bit belongs on the left.

**3. Library method?** `Integer.toBinaryString(10)` or `Integer.toString(10, 2)`.

**4. What does the program print for a negative number?** "Binary = " with nothing after it: the loop never runs. `Integer.toBinaryString(-1)` gives 32 ones (two's complement).

### A1 Q4 — Binary to decimal

**1. Trace "1011".** `dec = dec * 2 + bit`: 1, 2, 5, 11.

**2. What if the input contains a 2?** It isn't checked, so the result is wrong. Check each character, or use `Integer.parseInt(bin, 2)`, which throws NumberFormatException.

### A1 Q5 · A1 Q18 · A2 Q9 — Sum of digits

**1. How does it work?** `n % 10` is the last digit and `n /= 10` removes it. 1234 gives 4 + 3 + 2 + 1 = 10.

**2. Why `Math.abs` in A1 Q5?** For -123 the loop `while (n > 0)` would never run.

**3. Recursive version?** `int sum(int n) { return n == 0 ? 0 : n % 10 + sum(n / 10); }`

### A1 Q6 — Compare two numbers

**1. Why three branches?** Greater, smaller and equal are three different results; with only if-else, equal numbers would be reported as "b is greater".

**2. Library method?** `Integer.compare(a, b)` returns a negative number, 0 or a positive number.

### A1 Q7 · A2 Q11 — Count letters, spaces, digits and others

**1. Why `nextLine()` and not `next()`?** `next()` stops at the first space, so spaces would never be counted.

**2. What do A1 Q7 and A2 Q11 do differently?** A1 Q7 uses `Character.isWhitespace`, so tabs count as spaces; A2 Q11 counts only `' '`.

**3. Output for "Hello World 2026!"?** Letters 10, spaces 2, digits 4, others 1.

### A1 Q8 · A1 Q10 — Multiplication table from the command line

**1. What is in `args` for `java A1Q08 7`?** `args[0]` is "7" and `args.length` is 1.

**2. How do the two versions differ?** Q8 uses a for loop and no check; Q10 uses a while loop and prints the usage when no argument is given, instead of crashing.

### A1 Q9 · A3 Q19 — Even and odd numbers through superclass methods

**1. Why is the subclass empty?** To show that both methods come from the superclass by inheritance.

**2. Which loop is better?** A3 Q19 steps by 2 (`i += 2`): half the iterations and no `%` test.

### A1 Q11 — Smallest of three

**1. Other ways?** `Math.min(a, Math.min(b, c))`, or a ternary expression.

**2. What if only two arguments are given?** `args[2]` throws ArrayIndexOutOfBoundsException.

### A1 Q12 · A3 Q29 — Prime check

**1. Is 1 prime? Is 2?** 1 is not (a prime has exactly two divisors). 2 is: the loop doesn't run, and `prime` starts as `2 > 1`, which is true.

**2. Why return `false` as soon as a divisor is found (A3 Q29)?** One divisor is enough to prove n is not prime, so there is no need to test further.

**3. Any risk in `i * i <= n`?** For n close to `Integer.MAX_VALUE`, `i * i` can overflow and go negative. `i <= n / i` avoids that.

### A1 Q13 · A1 Q16 · A2 Q7 · A3 Q31 — Palindrome number

**1. Trace 121.** rev = 1, 12, 121, which equals the original, so it is a palindrome.

**2. Why save `original`?** The loop reduces n to 0.

**3. Another way?** As a string: `new StringBuilder(s).reverse().toString().equals(s)`.

**4. Negative numbers?** -121 is not a palindrome. A1 Q16 rejects n ≤ 0; the others' loop never runs for a negative n.

### A1 Q14 · A2 Q12 — Sum of the first 100 primes

**1. What is the answer?** 24133. The 100th prime is 541.

**2. Faster method?** The Sieve of Eratosthenes up to 541 marks all multiples instead of testing each number separately.

### A1 Q15 · A3 Q1 — Swap first and last into a new array

**1. Why `clone()`?** See section 3: `b = a` would change the original array too.

**2. Edge cases?** With 1 element nothing changes. With 0 elements `b[0]` throws ArrayIndexOutOfBoundsException.

### A1 Q17 · A2 Q8 — Add without arithmetic operators

**1. Explain the loop.** XOR adds the bits without carry, AND finds the carry bits, and `<< 1` moves the carry one place left. Repeat until there is no carry.

**2. Trace 5 + 3.** (a, b) goes (101, 011) → (110, 010) → (100, 100) → (000, 1000) → (1000, 0): the result is 8.

**3. Does it work for negative numbers?** Yes, thanks to two's complement.

### A2 Q1 · A3 Q30 — Factorial

**1. What is 0!?** 1: the loop doesn't run and `fact` stays 1.

**2. Largest factorial in a long?** 20! = 2432902008176640000. Use BigInteger for bigger values.

**3. What about a negative input?** The program prints 1; it should reject it.

### A2 Q2 — Sum of N numbers

**1. Shortcut?** `n * (n + 1) / 2`, which is O(1) instead of a loop.

**2. When does the int sum overflow?** For N of 65,536 or more. Use a long.

### A2 Q3 — Electricity bill

**1. Bill for 150 units?** 130 + 162.50 + 50 × 5.26 = 555.50, plus a surcharge of 45: Rs. 600.5.

**2. Where do 130 and 162.50 come from?** The full lower slabs: 50 × 2.60 = 130 and 50 × 3.25 = 162.50.

**3. Why an if-else-if ladder?** The slabs are ranges; the first true condition wins, so their order matters.

### A2 Q4 — CGPA to percentage

**1. Formula?** Percentage = CGPA × 9.5 (the question gives none).

**2. Why does a CGPA of 8.2 print 77.89999999999999?** 8.2 has no exact binary representation in a double. Print with `printf("%.2f", ...)`, or use BigDecimal where exact decimals matter.

### A2 Q5 · A5 Interface Q1 — Compound interest

**1. Formula?** A = P × (1 + r/100)^t and CI = A − P. For P = 10000, r = 10 and t = 2, CI = 2100.00.

**2. Compounded quarterly?** A = P × (1 + r/(100 × 4))^(4t).

**3. What does A5 Interface Q1 add?** The calculation is behind an interface: `CompoundInterest ci = new CIDemo();`.

### A2 Q6 — Square root

**1. What does `Math.sqrt(-4)` return?** NaN (not a number). No exception is thrown.

**2. Without the library?** Newton's method: repeat `x = (x + n / x) / 2`.

### A2 Q10 — Simple interest by schedule

**1. Formula?** SI = P × R × T / 100.

**2. Interest on 8000 for 3 years?** Principal ≤ 10000 and more than 2 years, so 10%: SI = 2400.0.

**3. What about exactly 2 years?** The schedule lists both "≤ 2 years" and "≥ 2 years"; the program applies 9%.

### A3 Q2 — Lines containing India or Hello

**1. Why `equals()`?** Each line read is a new String object, so `==` would never match "good bye".

**2. Does "india" match?** No, `contains` is case-sensitive. Use `line.toLowerCase().contains("india")`.

**3. How does the endless loop stop?** `while (true)` ends with `break` when the stop line is typed.

### A3 Q3 · A3 Q4 · A3 Q5 — Number and star patterns

**1. Why the array `{3, 3, 4}` in Q3?** The row lengths don't follow a formula, so they are stored.

**2. How would you print 5 rows in Q5?** Change `rows` to 5: the rows get 1, 3, 5, 7 and 9 stars.

### A3 Q6 — Count even and odd elements

**1. Output for {12, 7, 9, 4, 6, 15}?** Even = 3, Odd = 3.

**2. Why test `x % 2 == 0` and not `x % 2 == 1` for odd?** For a negative odd number `x % 2` is -1, so `== 1` would miss it. Testing for even (else odd) works for every sign.

### A3 Q7 · A3 Q8 · A3 Q10 — Diagonals, upper and lower triangles

**1. Upper and lower elements of {{1,2,3},{4,5,6},{7,8,9}}?** Upper (`j >= i`): 1 2 3 5 6 9. Lower (`j <= i`): 1 4 5 7 8 9. Both include the diagonal; for strictly upper use `j > i`.

**2. Is the centre element counted twice in the diagonal sum?** Yes, for an odd n. If it should count once, subtract `m[n/2][n/2]`.

**3. How could the search in A3 Q10 stop early?** With a labelled break, or a method that returns as soon as the element is found.

### A3 Q9 — Matrix addition and multiplication

**1. Results?** Sum [[6, 8], [10, 12]]; product [[19, 22], [43, 50]].

**2. Is A × B equal to B × A?** No. Matrix multiplication is not commutative: B × A is [[23, 34], [31, 46]].

### A3 Q11 — Row and column sums of a 3 × 4 matrix

**1. How do the two sums differ?** Row sums: the outer loop runs over rows (i), the inner over columns (j). Column sums swap them. A 3 × 4 matrix gives 3 row sums and 4 column sums.

### A3 Q12 — Time class with constructor overloading

**1. Output?** 05:00:00, 05:30:00 and 05:30:45.

**2. What does `%02d` mean?** Width 2, padded with a leading zero.

**3. Is the time validated?** No. Each constructor could check hours < 24 and minutes, seconds < 60.

### A3 Q13 — Complex number addition

**1. Output for (3 + 2i) + (1 − 5i)?** `4.0 - 3.0i`: the sign is printed separately and `Math.abs` removes the minus from the number.

### A3 Q14 · A3 Q15 — Product and Employee constructors

**1. Why `this.price = price` but `productId = id`?** Only `price` has the same name as its field, so only it needs `this`.

**2. Total cost for quantity 3 at 250.0?** 750.0.

**3. What breaks with a two-word name?** `sc.next()` reads one word, so the second word is read as the next number, which fails with InputMismatchException.

### A3 Q16 — Person and Student with super()

**1. What if `super(name, age)` is removed?** Compile error: Java inserts `super()`, but Person has no no-argument constructor.

### A3 Q17 · A3 Q18 — Constructor chaining with this()

**1. Output of A3 Q17?** "0 Unknown NA", "1 Meera NA", "2 Kiran MCA".

**2. In A3 Q18, `this(accNo, name, 0)` passes an int for a double. Is that a problem?** No, the int 0 is widened to 0.0.

### A3 Q20 · A3 Q32 — Total, percentage and grade

**1. Why `t / 5.0`?** To avoid integer division.

**2. Why are the grade checks written highest first?** Each `return` leaves the method, so the first band that matches decides the grade and no `else` is needed.

### A3 Q21 · A3 Q26 — Calculator functions

**1. What does A3 Q21 print for division by 0?** "Div = Infinity": `(double) a / b` is double division, which gives Infinity (NaN for 0 / 0) instead of an exception.

**2. What does A3 Q26 do better?** It checks `b == 0` and prints a message.

### A3 Q22 · A3 Q28 — findLargest()

**1. What is the difference?** Q22 compares with ifs; Q28 uses `Math.max(a, Math.max(b, c))`. Same result.

### A3 Q23 — Area by method overloading

**1. Areas for radius 7 and a 3-4-5 triangle?** 153.94 and 6.00.

**2. Which formula is used for the triangle?** Heron's formula: s = (a + b + c) / 2, area = √(s(s−a)(s−b)(s−c)).

**3. What about sides 1, 2 and 10?** They don't form a triangle; the value under the square root is negative, so the area is NaN.

### A3 Q24 — Fibonacci series

**1. First 10 terms?** 0 1 1 2 3 5 8 13 21 34.

**2. Why not recursion?** Naive recursive `fib(n)` recomputes the same terms and takes O(2^n) time; the loop is O(n).

### A3 Q25 — Array operations in functions

**1. Why `(double) sum(a) / a.length`?** For a decimal average.

**2. What if the array is empty?** `largest()` reads `a[0]` and throws an exception, and the average would be 0 / 0.

### A3 Q27 — Currency conversion

**1. Why are the rates entered by the user?** Exchange rates change daily, and the question gives none. Each function divides the INR amount by the value of 1 unit of the currency.

### A3 Q33 — Top 10 frequent words

**1. What does `split("[^a-z]+")` do after `toLowerCase()`?** It splits on every run of non-letters, which removes punctuation and digits.

**2. Why is a stop word skipped with `continue`?** It is not counted at all. The stop words are in a HashSet, so each check is O(1).

**3. Why skip empty words?** Text that starts with punctuation gives an empty first token.

### A3 Q34 — Longest palindromic substring

**1. How does expand-around-centre work?** Each of the 2n − 1 centres (characters and gaps) is expanded outwards while both ends match. Time O(n²), space O(1).

**2. Why two expand calls per index?** One for odd lengths ("aba") and one for even lengths ("abba").

**3. Output for "babad" and "cbbd"?** "bab" (length 3) and "bb" (length 2).

**4. Is there a faster algorithm?** Manacher's algorithm, O(n).

### A3 Q35 — Extract emails, phones, URLs, dates and IPs

**1. Why a LinkedHashSet?** It removes duplicates and keeps the order in which they were found.

**2. Why `[6-9]\\d{9}` for mobiles?** Indian mobile numbers have 10 digits and start with 6–9. The look-behind and look-ahead stop it from matching inside a longer number.

**3. Why `\\.` in the Java string?** The regex needs `\.` for a literal dot, and the backslash must be escaped in a Java string literal.

### A4 Q1 — Temporary and permanent employee

**1. Which `calcsal()` runs for `Employee t = new TemporaryEmployee(...)`?** TemporaryEmployee's: dynamic dispatch.

**2. Improvement?** Make Employee abstract with an abstract `calcsal()`, instead of a dummy version that returns 0.

### A4 Q2 — Bank deposit and withdraw

**1. What if the withdrawal is more than the balance?** It prints "Insufficient balance" and the balance stays the same.

**2. Why a do-while loop?** The menu must appear at least once.

**3. Improvements?** Make the fields private, reject negative amounts, and throw a custom InsufficientBalanceException.

### A4 Q3 — Student from command-line arguments

**1. How do you pass a name with a space?** Quote it: `java A4Q03 101 "Ravi Kumar" 85.5`.

### A4 Q4 · A5 Interface Q3 · A5 Package Q4 · A6 Q9 (a) — CalculateResult interface

**1. How is the percentage calculated?** Total ÷ number of subjects, since each subject is out of 100.

**2. Method names like `CalculateTotal()` break the camelCase convention. Why?** The question names them that way. A5 Package Q4 uses the conventional `calTotal()`.

**3. What do A5 Package Q4 and A6 Q9 (a) add?** Package Q4: 10 students and the top 2 by percentage. A6 Q9 (a): a ZeroMarksException when marks are below zero.

### A4 Q5 — Student and Marks (FinalMarks)

**1. What must the file be called?** FinalMarks.java, because the public class is FinalMarks.

**2. Where is the total set?** In `setMark()`, as the question asks.

### A4 Q6 · A5 Package Q2 — Staff with the highest salary

**1. How is the highest found?** Assume the first is the highest and compare the rest: O(n).

**2. What about a tie?** The comparison is strictly greater, so the first staff member found with that salary is shown.

**3. What changes in the package version?** Staff moves to staffpack, and `getName()` replaces direct access to the package-private `name`.

### A4 Q7 — Voter array

**1. Why pass the Scanner to `accept()`?** One Scanner on System.in is shared. Several Scanners on the same input are wasteful, and closing one closes System.in.

**2. Why store the contact and Aadhaar numbers as Strings?** They are identifiers, not numbers to calculate with, and a 10- or 12-digit number doesn't fit in an int.

### A4 Q8 — Top 5 passengers by fare

**1. How is the list sorted?** `Arrays.sort` with `Comparator.comparingDouble(x -> x.ticketFare).reversed()`: highest fare first.

**2. What happens to equal fares?** `Arrays.sort` on objects is stable, so they keep their input order.

### A4 Q9 · A4 Q10 — Abstract Employee and Person

**1. Why are `accept()` and `display()` abstract?** Every subclass has different fields to read and print.

### A4 Q11 · A5 Package Q1 — Purchase and sales orders

**1. Why sort a clone?** To keep the original input order of the array.

**2. How does the package version differ?** The classes move to the package `orderpack`, both orders have a bill amount, and it shows the top 2 of each.

### A4 Q12 — Typist salary

**1. Salary at speeds 39, 40 and 45?** 4000, 5000 and 5000. Only "less than 40" earns 4000.

**2. Where do `no` and `name` come from?** From `initData()`, a normal method inherited from the abstract class Staff.

### A5 Interface Q2 — Manager interface

**1. Can you write `new Manager()`?** No, an interface can't be instantiated. `Manager m = new HRManager(...)` works.

**2. What makes HRManager "concrete"?** It implements every method of the interface, so objects can be created.

### A5 Package Q3 — pack1 and pack2

**1. Folder layout?** `pack1/Student.java`, `pack1/Course.java`, `pack2/College.java` and `A5P3.java` in the parent folder.

**2. What if `read()` in Student were not public?** A5P3 is outside pack1, so it could not call it.

### A6 Q1 — InvalidProductException

**1. Is a weight of exactly 100 accepted?** Yes. Only a weight over 100 throws.

**2. Checked or unchecked?** Checked, because it extends Exception.

### A6 Q2 — notDivisibleBy7

**1. Output for 49 and 50?** "49 is divisible by 7"; "notDivisibleBy7: 50 is not divisible by 7".

**2. The class name starts with a lowercase letter. Is that allowed?** Yes, but it breaks the naming convention; the question asks for that name.

### A6 Q3 — Uppercase string exception

**1. Why two conditions?** `s.equals(s.toUpperCase())` alone would also be true for "123". `!s.equals(s.toLowerCase())` makes sure the string contains a letter.

**2. Which of JAVA, Java and JAVA8 throw?** JAVA and JAVA8.

### A6 Q4 — NegativeValueException

**1. Is 0 accepted?** Yes. Only values below 0 throw.

**2. What if the user types "abc"?** `nextInt()` throws InputMismatchException, which this program does not catch.

### A6 Q5 — InvalidEmailException

**1. Which message do "1abc@x.com" and "abc.com" get?** "Email must not start with a digit" and "Email must contain the @ symbol".

**2. Why check `isEmpty()` first?** `charAt(0)` on an empty string throws StringIndexOutOfBoundsException.

### A6 Q6 — QuantityException and PriceException

**1. Why is the rate not asked when the quantity is invalid?** `throw` leaves `accept()` immediately.

**2. Does the order of the two catch blocks matter?** No. The two exceptions are unrelated subclasses of Exception.

### A6 Q9 (b) — Exception vs Error

**1. Give an example of each.** Exception: FileNotFoundException when a file is missing. Error: StackOverflowError from endless recursion, OutOfMemoryError when the heap is full.

**2. Can an Error be caught?** It compiles (`catch (Error e)`), but the program usually can't recover, so it shouldn't be done.

**3. Is OutOfMemoryError checked?** No. Every Error is unchecked.

### A6 Q10 — Empty catch block

**1. What does the program print?** "Program continues normally": the ArithmeticException is caught and silently ignored.

### A6 Q11 — throw vs throws

**1. Output?** "Eligible to vote", then "Caught: Age must be 18 or more".

### A6 Q12 — Invalid password

**1. Why `equals()` and not `==`?** The two strings come from separate `nextLine()` calls, so they are different objects even when the text is the same.

### A7 Q1 — Three message threads

**1. How many times does each message print?** "Hello!" 11 times, "Wear Mask!" 5 times, "Use Sanitizer!" twice (at 5 and 10 seconds).

**2. Why stop after 11 seconds?** So the program ends; otherwise it would print forever.

**3. Why can the messages at 10 seconds come in any order?** Three threads wake at about the same moment, and the scheduler decides which one runs first.

### A7 Q2 — Two threads alternating

**1. How is the alternation guaranteed?** A shared Turn object: each thread waits while it is not its turn, prints, gives the turn to the other thread and calls `notifyAll()`.

**2. What happens without synchronization?** The messages appear in an unpredictable order.

### A7 Q3 — Alphabet and Fibonacci threads

**1. The 15 Fibonacci terms?** 0 1 1 2 3 5 8 13 21 34 55 89 144 233 377.

**2. Why build each line in a StringBuilder?** Each line is then printed with one `println`, so output from the two threads can't mix in the middle of a line.

### A7 Q4 — Thread life cycle

**1. What does the program print?** NEW, RUNNABLE, TIMED_WAITING, TERMINATED.

**2. Why does main sleep 100 ms before the third check?** So the thread is inside its `sleep(500)` and shows TIMED_WAITING.

### A7 Q5 — Synchronized method and block

**1. Why is the unsafe count below 200000?** Lost updates: two threads read the same value and both write value + 1. One run printed 196858.

**2. Why `Thread.yield()` in `unsafeIncrement()`?** It encourages a thread switch between the read and the write, so the race shows up reliably.

**3. Which lock do the synchronized method and `synchronized (this)` use?** Both use the lock of the Counter object.

### A7 Q6 — wait(), notify() and notifyAll()

**1. Output of the producer-consumer part?** Produced 1, Consumed 1, Produced 2, Consumed 2 … up to 5.

**2. Why `sleep(200)` between starting the workers?** So every worker is already waiting when `notifyAll()` is called. A notify sent before a thread waits is lost.

**3. After `notifyAll()`, do the workers resume together?** They are all woken, but each must take the lock again, so they resume one at a time.

### A7 Q7 — Ticket reservation

**1. Why is `bookTicket()` synchronized?** "Check the seats, then subtract" must happen as one step. Otherwise two passengers could both see 2 seats left and both book them (over-booking).

**2. Do the passengers really book at the same time here?** No. `x.start(); x.join();` in the same loop waits for each passenger before starting the next. To see real concurrency, start all the threads first, then join them all.

### A7 Q8 — Extending Thread vs implementing Runnable

**1. Output?** "Thread class: Thread-0" and "Runnable   : Thread-1".

**2. Which way do the applets use, and why?** Runnable: they already extend Applet, so they can't also extend Thread.

### A7 Q9 · A8 Q3 · A9 Q5 — Colour-changing circle applet

**1. How is the radius passed?** As the applet parameter `radius` (`getParameter`), or as the first command-line argument when run through `main()`.

**2. How is a circle drawn?** `fillOval(x, y, 2 * radius, 2 * radius)`: an oval whose width equals its height.

**3. How do the colours cycle?** `index = (index + 1) % colors.length` returns to 0 after the last colour.

### A7 Q10 — Bouncing ball

**1. How does the ball bounce?** When it reaches a wall, `dx` or `dy` changes sign.

**2. How fast is the animation?** `sleep(20)` gives about 50 frames a second. Flicker can be reduced with double buffering.

### A7 Q11 — Three threads: multiples of 8, even numbers, message

**1. Outputs?** 8, 16 … 96 (12 numbers); the even numbers 52 to 100 (25 numbers); "Java is Awesome" 10 times. The three outputs can appear in any order.

### A7 Q12 — Sin, cos and tan in threads

**1. Why `Math.toRadians()`?** `Math.sin`, `cos` and `tan` expect radians.

**2. What does it print for tan(90)?** 16331239353195370.0000, not infinity: π/2 can't be stored exactly in a double.

### A8 Q1 · A8 Q7 — File contents in reverse

**1. What is the difference between the two?** Q1 prints the lines in reverse order (last line first); Q7 reverses every character.

**2. Why an ArrayList in Q1?** The number of lines isn't known in advance.

### A8 Q2 — OK / KO button

**1. How would you make it toggle back?** `b.setLabel(b.getLabel().equals("OK") ? "KO" : "OK")`. In Swing, a JButton uses `setText`.

### A8 Q4 — Append one file to another

**1. Which validations are done?** Exactly two arguments, file 1 exists, is a file and is readable, and the two names are not the same file.

**2. What if file 2 doesn't exist?** FileWriter creates it.

### A8 Q5 · A8 Q9 — Count characters, words, lines and spaces

**1. Counts for a file with "Hello World" and "Java is fun"?** 22 characters, 5 words, 2 lines and 3 spaces.

**2. Are tabs counted as spaces in A8 Q9?** No, only `' '`. Tabs still separate words, because the split uses `\\s+`.

### A8 Q6 — Menus in AWT

**1. Give the steps.** Create a MenuBar, Menus and MenuItems; add the items to the menus and the menus to the bar; call `setMenuBar()`; add an ActionListener to each item.

### A8 Q8 — Copy with digits replaced and case changed

**1. What does "Java 21 Rocks" become?** "jAVA ** rOCKS".

**2. Why can the output file be read back right away?** The try-with-resources block has already closed (and flushed) the PrintWriter.

### A8 Q10 — RandomAccessFile

**1. Output?** File length 20 bytes, 3rd number 30, then 999 after the update, and all numbers 10 20 999 40 50.

**2. What happens on a second run?** "rw" opens the existing file without emptying it, and the same 20 bytes are overwritten, so the output is the same.

### A9 Q1 — Calculator with number buttons

**1. How are the 1–9 buttons laid out?** In a Panel with `GridLayout(3, 3, 5, 5)`.

**2. What does a third number click do?** Nothing: `count` is already 2, so it is ignored until Clear is pressed.

### A9 Q2 — Ice-cream billing

**1. How does the rate change with the flavour?** An ItemListener on the Choice runs `itemStateChanged()` and shows the price at `getSelectedIndex()`.

**2. Bill for 3 Chocolate?** 3 × 50 = 150.0.

**3. What if the quantity isn't a number?** The NumberFormatException is caught and "Enter a valid quantity" is shown.

### A9 Q3 — Square or cube with radio buttons

**1. How are the radio buttons made?** Two Checkboxes in the same CheckboxGroup.

**2. Why a user-defined exception?** NumberFormatException is caught and turned into InvalidNumberException, whose message is shown in the answer field.

### A9 Q4 — Three panels

**1. Which layouts are used?** BorderLayout for the frame (NORTH, CENTER and SOUTH), and GridLayout 3 × 3 for the nine buttons.

**2. Why both ItemListener and ActionListener?** Checkboxes fire ItemEvents, buttons fire ActionEvents.

### A9 Q6 — Uppercase and lowercase buttons

**1. How does the program know which button was clicked?** It compares `e.getSource()` with the `upper` button.

### A9 Q7 — Ten buttons with FlowLayout

**1. What happens when the window is narrow?** FlowLayout wraps the buttons onto the next row.

### A9 Q8 — Layout managers

**1. Which layouts does the example combine?** BorderLayout for the applet, a FlowLayout panel in NORTH, a 2 × 2 GridLayout panel in CENTER and one button in SOUTH.

### A9 Q9 — Traffic signal

**1. What is the timing?** Red 5 s, Green 5 s, Yellow 2 s, then back to Red.

**2. Why a Canvas?** For custom drawing: its `paint()` draws the box and the three lights, and only the active light gets its colour.

**3. How would you do this in Swing?** Draw in a JPanel's `paintComponent()` and drive it with a `javax.swing.Timer`, which runs on the Event Dispatch Thread.

### A9 Q10 — Menus with a sub-menu and check items

**1. How is the "Special" sub-menu made?** A Menu is added to the edit Menu.

**2. Why is `listen()` recursive?** To register a listener on every item, including the items inside sub-menus.

**3. Which listener does a CheckboxMenuItem use?** ItemListener; `getState()` tells whether it is ticked.

### A10 Q1 · A10 Q2 · A10 Q4 · A10 Q5 — Collection examples

**1. In A10 Q2, why does the HashSet print [20, 10, 30]?** A HashSet has no guaranteed order; the order comes from the hash buckets.

**2. Does `headSet(20)` include 20?** No: `headSet` excludes its argument and `tailSet` includes it, so they give [10] and [20, 30].

**3. How does A10 Q5 go through a Vector?** With an Enumeration: `hasMoreElements()` and `nextElement()`.

### A10 Q3 — Cities in an ArrayList

**1. What is printed after `clear()`?** `[]`, size 0, `isEmpty` true.

### A10 Q6 · A10 Q7 — Products in an ArrayList

**1. Why override `toString()` in A10 Q6?** So `println(p)` prints the product's details instead of `Product@…`.

**2. How does A10 Q7 differ?** It reads one product per line, loops until the user answers n, and displays the products with an Iterator.

---

## 14. Tricky and Output-Based Questions

**1. `System.out.println(1 + 2 + "3" + 4 + 5);`**

3345. Left to right: 1 + 2 = 3, then "33", "334", "3345".

**2. `System.out.println('a' + 1);` and `(char) ('a' + 1)`?**

98 and b. A char in arithmetic becomes its int code.

**3. `int x = 10; x = x++ + ++x;`**

22. `x++` gives 10 (x becomes 11), then `++x` makes x 12: 10 + 12.

**4. `10 / 3`, `10 % 3` and `10.0 / 3`?**

3, 1 and 3.3333333333333335.

**5. `System.out.println(0.1 + 0.2);`**

0.30000000000000004. Doubles are binary fractions; use BigDecimal for money.

**6. `String a = "Java", b = "Java", c = new String("Java");` What are `a == b`, `a == c` and `a.equals(c)`?**

true, false, true. a and b share the pooled literal; c is a new object.

**7. `Integer x = 127, y = 127;` gives `x == y` true. Why is it false for 128?**

Integer caches the values -128 to 127, so 127 is the same object both times; 128 creates two objects. Compare wrapper objects with `equals()`.

**8. `char c = 'A'; c += 2;`**

C.

**9. `(int) 3.99`, `Math.round(3.5)` and `Math.round(-2.5)`?**

3, 4 and -2. A cast truncates; `round` rounds half up (towards positive infinity).

**10. A method with `try { return 1; } finally { System.out.println("finally runs"); }`?**

It prints "finally runs", then returns 1. `finally` runs even after `return`.

**11. `catch (Exception e)` followed by `catch (ArithmeticException e)`?**

Compile error: "exception ArithmeticException has already been caught". The more specific catch must come first.

**12. `t.start()` called twice on the same thread?**

The second call throws IllegalThreadStateException.

**13. What does `Thread.currentThread().getName()` print inside `run()` if you call `t.run()` instead of `t.start()`?**

"main". No new thread is created.

**14. `String s = "abc"; s.toUpperCase(); System.out.println(s);`**

abc. Strings are immutable and the result was not assigned: write `s = s.toUpperCase();`.

**15. `new StringBuilder("abc").append("d").reverse()`?**

dcba. StringBuilder changes itself.

**16. `List<Integer> list = new ArrayList<>(List.of(1, 2, 3)); list.remove(1);`**

[1, 3]. `remove(int)` removes by index. `list.remove(Integer.valueOf(1))` removes the value 1.

**17. `set.add("a")` when "a" is already in the set?**

It returns false and the set is unchanged.

**18. `map.put("k", 1); map.put("k", 2);`**

The map is {k=2}. The second `put` replaces the value and returns the old one (1).

**19. `class A { int x = 1; void show() {...} }`, `class B extends A { int x = 2; void show() {...} }`, `A obj = new B();` What do `obj.show()` and `obj.x` use?**

`obj.show()` runs B's method (overriding works at run time), but `obj.x` is 1: fields are not polymorphic and are chosen by the reference type.

**20. `System.out.println(10 == 10.0);`**

true. The int is widened to double before comparing.

**21. `byte b = (byte) 130;`**

-126. A byte holds -128 to 127, so the value wraps around.

**22. `Integer.parseInt(" 12")`?**

NumberFormatException: the space is not removed. Use `trim()` first.

**23. `5 / 0.0`, `0.0 / 0` and `5 % 0`?**

Infinity, NaN, and ArithmeticException (integer `%` by zero).

**24. `for (int i = 0; i < 5; i++); { System.out.println(i); }`**

Compile error "cannot find symbol". The `;` ends the loop with an empty body, so the block after it is outside the loop, where i does not exist.

**25. `final int[] a = {1, 2}; a[0] = 9;` — allowed?**

Yes. `final` fixes the reference, not the contents. `a = new int[2];` would be an error.

**26. A subclass constructor without `super(...)` when the parent has only `P(int x)`?**

Compile error: the compiler inserts `super()`, and P has no no-argument constructor.

**27. A class implements an interface method without writing `public`. What happens?**

Compile error: "attempting to assign weaker access privileges; was public".

**28. What are the common problems when running these programs?**

- An input is skipped after `nextInt()`: the leftover newline (section 1, Q14).
- "Could not find or load main class": a package program run from the wrong folder, or run with the file name instead of the class name.
- An applet doesn't start: appletviewer no longer exists. Run the program's `main()` on JDK 25 or older.
- A thread program shows a different order on every run: that is normal scheduling, not a bug.

**29. Where would you use each topic in a real application?**

- Classes, inheritance and interfaces: modelling entities such as employees, orders and accounts.
- Exceptions: rejecting bad input (invalid email, negative amount) without crashing.
- Multithreading: serving many users at once, background jobs, ticket booking.
- File handling: reports, logs, importing and exporting data.
- AWT and Swing: desktop forms such as billing screens.
- Collections: holding and searching data in memory (product lists, word counts, lookups by key).
