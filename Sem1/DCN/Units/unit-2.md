# Data Link Layer: worked numericals

Short worked examples for the error-control numericals in Unit 2. Try each one on paper first, then check the steps. Each example has a diagram you can change and step through.

## VRC (even parity)

Data: `1011001`. Find the parity bit, then check the received unit `10110011`.

```steps
## Count the ones in the data
1 0 1 1 0 0 1 has four 1s, which is already even.
## Add the parity bit
Even parity needs an even total, so the parity bit is **0**. Send `10110010`.
## Check the received unit
`10110011` has five 1s, an odd count, so the receiver detects an error. Two flipped bits would keep the count even and slip through.
```

```visual
parity
```

## Hamming code for 1011

Build the codeword with even parity, numbering positions 1–7 from the left.

```steps
## How many parity bits?
m = 4 data bits. The smallest r with 2^r ≥ m + r + 1 is r = 3 (8 ≥ 8), so the codeword has 7 bits.
## Place the bits
Parity bits go at positions 1, 2 and 4; data fills 3, 5, 6, 7: d3 = 1, d5 = 0, d6 = 1, d7 = 1.
## Work out each parity bit
- P1 checks 1, 3, 5, 7 → 1 ⊕ 0 ⊕ 1 = **0**
- P2 checks 2, 3, 6, 7 → 1 ⊕ 1 ⊕ 1 = **1**
- P4 checks 4, 5, 6, 7 → 0 ⊕ 1 ⊕ 1 = **0**
## Write the codeword
Positions 1–7: P1 P2 d3 P4 d5 d6 d7 = **0110011**.
```

Flip a bit below and the syndrome points at it:

```visual
hamming
```

## CRC for data 1101, generator 1011

```steps
## Append zeros
The generator 1011 has degree 3, so append three 0s: `1101000`.
## Divide with XOR (modulo 2)
1101 ⊕ 1011 = 0110 → bring down 0 → 1100 ⊕ 1011 = 0111 → bring down 0 → 1110 ⊕ 1011 = 0101 → bring down 0 → 1010 ⊕ 1011 = 0001.
## Read the remainder
The remainder is **001**, so the codeword sent is `1101001`.
## Check at the receiver
Dividing `1101001` by 1011 leaves 000, so no error is detected.
```

```visual
crc
```

## Checksum (8-bit words)

Words: `10011001 11100010 00100100 10000100`.

```steps
## Add the first two words
10011001 + 11100010 = 1 01111011. Wrap the carry around: 01111011 + 1 = 01111100.
## Add the third word
01111100 + 00100100 = 10100000 (no carry).
## Add the fourth word
10100000 + 10000100 = 1 00100100. Wrap the carry: 00100100 + 1 = 00100101.
## Complement the sum
Checksum = complement of 00100101 = **11011010**.
```

```visual
checksum
```
