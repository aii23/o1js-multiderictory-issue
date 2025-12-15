# o1js Jest + pnpm Link Issue Reproduction

This repository demonstrates a bug that occurs when using **o1js** with **Jest** in a multi-package setup with **pnpm link** (or `link:` dependency).

## Problem Description

When a ZkProgram imports a `Struct` from an external linked package, Jest fails during compilation with the following error:

```
TypeError: Cannot read properties of undefined (reading 'field')
```

### Error Stack Trace

The error originates from o1js internals during the `ZkProgram.compile()` call:

```
at field (o1js@1.9.1/node_modules/o1js/src/lib/provable/gadgets/range-check.ts:276:18)
at Module.rangeCheckHelper (o1js@1.9.1/node_modules/o1js/src/lib/provable/gadgets/range-check.ts:300:16)
at UInt64.rangeCheckN [as check] (o1js@1.9.1/node_modules/o1js/src/lib/provable/int.ts:113:16)
at check (o1js@1.9.1/node_modules/o1js/src/bindings/lib/provable-generic.ts:226:47)
at UserData.check (o1js@1.9.1/node_modules/o1js/src/lib/provable/types/struct.ts:231:24)
...
```

### Root Cause

The issue appears to be caused by **duplicate o1js instances** being loaded:

1. `zk-program` has its own `node_modules/o1js`
2. `struct-lib` (the linked package) has its own separate `node_modules/o1js`

When Jest runs, the `UserData` struct from `struct-lib` is created using `struct-lib`'s o1js instance, but the `ZkProgram` in `zk-program` uses its own o1js instance. This causes internal o1js singletons/globals to be mismatched, resulting in `undefined` values during range checks.

**This issue does NOT occur:**

- When running the code directly with Node.js (outside of Jest)
- When the struct is defined in the same package as the ZkProgram

## Project Structure

```
pnpm_modules/
├── struct-lib/          # Library package defining UserData struct
│   ├── src/
│   │   └── UserData.ts  # Struct definition using o1js
│   └── package.json     # Has o1js as dependency
│
└── zk-program/          # ZkProgram package importing struct-lib
    ├── src/
    │   ├── UserProgram.ts       # ZkProgram using UserData
    │   └── UserProgram.test.ts  # Jest tests that fail
    └── package.json     # Has o1js AND struct-lib (via link:../struct-lib)
```

### Key Files

**struct-lib/src/UserData.ts** - Defines a Struct with UInt64 fields:

```typescript
import { Field, Struct, UInt64, Bool } from "o1js";

export class UserData extends Struct({
  id: Field,
  balance: UInt64, // UInt64 triggers the range-check error
  isActive: Bool,
  nonce: Field,
  lastActionTimestamp: UInt64,
}) {
  // ... methods
}
```

**zk-program/src/UserProgram.ts** - Uses the imported Struct:

```typescript
import { Field, ZkProgram, UInt64, Bool } from "o1js";
import { UserData } from "struct-lib"; // <-- Import from linked package

export const UserProgram = ZkProgram({
  name: "UserProgram",
  publicInput: UserData, // <-- Struct from external package
  publicOutput: UserData,
  // ... methods
});
```

**zk-program/package.json** - Link dependency:

```json
{
  "dependencies": {
    "o1js": "^1.9.0",
    "struct-lib": "link:../struct-lib"
  }
}
```

## How to Reproduce the Error

### Prerequisites

- Node.js >= 18.14.0
- pnpm installed (`npm install -g pnpm`)

### Steps

1. **Install dependencies in both packages:**

```bash
cd struct-lib
pnpm install
pnpm run build

cd ../zk-program
pnpm install
```

2. **Run the tests:**

```bash
cd zk-program
npm run test
```

3. **Observe the error:**

All tests will fail with:

```
TypeError: Cannot read properties of undefined (reading 'field')
```

## Environment

- **o1js version:** 1.9.1
- **Jest version:** 28.1.3
- **ts-jest version:** 28.0.8
- **Node.js:** >= 18.14.0
- **Package manager:** pnpm

## Expected Behavior

The ZkProgram should compile successfully and all tests should pass.

## Actual Behavior

All tests fail during the `ZkProgram.compile()` call with a `TypeError` originating from o1js range-check internals.
