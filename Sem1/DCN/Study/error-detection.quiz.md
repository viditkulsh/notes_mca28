# Error detection and correction

Unit: 2

From the exam syllabus: VRC, LRC, Hamming distance, Hamming code, CRC and checksum. Each question has exactly one right option, marked with [x].

1. With even-parity VRC, what parity bit is added to the 7-bit data `1011001`?
- [x] 0
- [ ] 1
- [ ] It depends on the receiver
- [ ] VRC does not use a parity bit
> The data already has four 1s, which is even, so the parity bit is 0.

2. Which errors can a simple parity check (VRC) **not** detect?
- [ ] Any single-bit error
- [ ] An odd number of flipped bits
- [x] An even number of flipped bits
- [ ] A flip of the parity bit itself
> Two (or any even number of) flipped bits leave the count of 1s even or odd as before, so parity cannot see them.

3. In LRC, the data block is arranged in rows. What does the sender add?
- [ ] A parity bit at the end of each row only
- [x] A parity bit for each column, sent as an extra row
- [ ] The remainder of a modulo-2 division
- [ ] The one's complement of the sum of the rows
> LRC computes parity column by column; the row of parity bits is the LRC.

4. What is the Hamming distance between `10101` and `11110`?
- [ ] 2
- [x] 3
- [ ] 4
- [ ] 5
> 10101 XOR 11110 = 01011, which has three 1s.

5. To **detect** up to *s* errors, the minimum Hamming distance of the code must be at least:
- [ ] s
- [x] s + 1
- [ ] 2s
- [ ] 2s + 1
> Detection needs d<sub>min</sub> ≥ s + 1. Correcting t errors needs d<sub>min</sub> ≥ 2t + 1.

6. How many redundant bits does Hamming code need for 7 data bits?
- [ ] 3
- [x] 4
- [ ] 5
- [ ] 7
> The smallest r with 2^r ≥ m + r + 1: with m = 7, r = 3 gives 8 < 11, and r = 4 gives 16 ≥ 12.

7. With a CRC generator polynomial of degree n, how many 0s are appended to the data before dividing?
- [x] n
- [ ] n + 1
- [ ] n − 1
- [ ] As many as there are data bits
> A degree-n generator has n + 1 bits, so the remainder (the CRC) is n bits long. The sender appends n zeros.

8. Data `1101`, generator `1011` (x³ + x + 1). What is the CRC?
- [x] 001
- [ ] 010
- [ ] 011
- [ ] 100
> Append three 0s to get 1101000, then divide by 1011 with XOR (modulo-2): the remainder is 001. The codeword sent is 1101001, and dividing it by 1011 leaves 000.

9. How does the sender build an Internet-style checksum?
- [ ] XOR of all the data words
- [ ] Sum of the data words, sent as it is
- [x] One's complement sum of the data words, then the complement of that sum
- [ ] Remainder after modulo-2 division by a generator
> The receiver adds all the words, the checksum included, in one's complement. The result complements to 0 if no error is detected.
