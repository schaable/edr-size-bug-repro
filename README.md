# EDR Deployment Size Bug Repro

Demonstrates that `DeploymentGasReport.size` in EDR includes ABI-encoded constructor arguments, making it inconsistent for the same contract across deployments.

## The bug

In [`edr_gas_report/src/lib.rs`](https://github.com/NomicFoundation/edr/blob/main/crates/edr_gas_report/src/lib.rs), `size` is computed as:

```rust
size: code.len()
```

where `code` is the raw deployment transaction input — the full EVM init bytecode:

```
[constructor bytecode] + [ABI-encoded constructor arguments]
```

This means size varies based on constructor argument values for contracts with dynamic types (e.g. `string`, `bytes`, `uint256[]`).

## Repro

`Greeter` is deployed twice with different-length string arguments:

| Deployment              | ABI-encoded args            | Expected size difference |
|-------------------------|-----------------------------|--------------------------|
| `Greeter("Hi")`         | offset(32) + len(32) + data(32) = 96 bytes  | baseline |
| `Greeter("A".repeat(33))` | offset(32) + len(32) + data(64) = 128 bytes | +32 bytes |

## Setup

```sh
pnpm install
pnpm hardhat build
```

## Run

```sh
pnpm hardhat test --gasStats
```

Expected output:

```
Greeter deployment: gas=..., size=NNN bytes
Greeter deployment: gas=..., size=NNN+32 bytes
```

The two sizes differ by 32 bytes despite being the same contract, because the second deployment has a longer constructor argument that requires an extra 32-byte ABI slot.
