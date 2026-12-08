# Verify a local agent workflow

Three independently maintained components, connected through real source APIs.
This is a **synthetic local integration reference**, not a hosted agent platform.

```mermaid
flowchart LR
  A[Known source observation] --> B[Source Read]
  B --> C[Agent Proofchain admission]
  C --> D[PermitMesh host dispatcher]
  D --> E[Fixed in-memory callback]
  C --> F[Proofchain receipt ledger]
  D --> F
  F --> G[Offline checkpoint verification]
```

Source Read preserves unavailable versus readable evidence. Agent Proofchain
evaluates a host-supplied synthetic identity and records its admission decision.
PermitMesh's actual host callback example checks current policy, exact arguments
and a one-time nonce before entering the registered function. The portal's
small glue script records the observed callback outcome in the same ledger.
No arbitrary command, customer data, provider call, target file or network
action is part of the example. The only application effect is appending a fixed
synthetic dictionary to an in-memory list.

## Set up the exact source

Use Git and Python 3.11–3.14. The components have no runtime dependencies for this
source-only example. From the portal root, choose a new directory
`workflow-components` (the following is POSIX shell or PowerShell syntax).
Download the public source once, then detach each checkout at the reviewed pin.

```sh
mkdir workflow-components
git clone --no-checkout https://github.com/nymrel/source-read.git workflow-components/source-read
git -C workflow-components/source-read checkout --detach 5bd74c1816e22e8cdfcb0b8e568df197d512e058
git clone --no-checkout https://github.com/nymrel/PermitMesh.git workflow-components/PermitMesh
git -C workflow-components/PermitMesh checkout --detach 09e68a7d96dda368e1fe6cb88a68516eecb93655
git clone --no-checkout https://github.com/nymrel/agent-proofchain.git workflow-components/agent-proofchain
git -C workflow-components/agent-proofchain checkout --detach 178694c13733e2359fb7bb540f4c176b88010857
```

These are exact public source candidates, not registry installs or release
artifacts. Review the owning projects and their MIT / Apache-2.0 licenses before
use. The runner refuses a changed revision or reported dirty checkout. These
checks are reproducibility checks, not authentication or a sandbox for
untrusted Python. Run only trusted, reviewed local source.

## One command for the complete exercise

```sh
python -I -B examples/verified-workflow/run.py --components workflow-components run --output workflow-evidence
```

Choose a new output directory under an existing parent; the runner refuses to
overwrite one. Once setup is complete it needs no network access. It writes
`receipts.db` and `report.json` and exits nonzero on an unexpected result.
An interrupted or failed run is incomplete; keep its directory for diagnosis
and choose a new output location for retry. The fixed fixture clock and
identities are synthetic. Request IDs are not deterministic timestamps.

| Scenario | Source | Admission | Dispatcher | Actual callback entries |
| --- | --- | --- | --- | --- |
| Allowed | PASS | allow | RETURNED | 1 |
| Source unavailable | UNKNOWN | not run | not run | 0 |
| Identity mismatch | PASS | deny | not run | 0 |
| Changed approved arguments | PASS | allow | DENIED | 0 |
| Replay | PASS | allow, allow | RETURNED, DENIED | 1 total |
| Callback raises after entry | PASS | allow, allow | UNKNOWN, DENIED | 1 total |

The runner also exercises a tampered receipt, a valid but truncated prefix, and a
missing ledger using disposable copies. It does not change the original ledger.
The report records the actual outcomes; the table describes expected outcomes.

## Verify the retained evidence

Copy the printed checkpoint count and head hash into independently controlled
storage. In a separate invocation, supply those independently retained values:

```sh
python -I -B examples/verified-workflow/run.py --components workflow-components verify --ledger workflow-evidence/receipts.db --expected-count COUNT --expected-head HEAD_HASH
```

Replace COUNT and HEAD_HASH with the actual observed values. Exit 0 means the
chain and the supplied checkpoint match; exit 1 means they do not. The
checkpoint is unsigned and must be trusted separately; a report stored alongside
a modified ledger is not independent proof. The local chain by itself cannot
detect removal of its final rows. A host observation is a custom portal payload,
not a Proofchain v2 admission receipt, cryptographic signer identity, or
independent proof that an external action succeeded.

## What remains outside this reference

No actual provider authentication, model routing/execution, OS isolation,
distributed enforcement, durable nonce store, production logging, or signed
external checkpoint is implemented here. Do not use this reference to execute
untrusted code. Nymrel Agent routing and Sandstorm recovery are separate
components with their own boundaries. A routing decision never grants execution
authority. Sandstorm is a guardrail toolkit, not an OS security boundary.

- [Source Read pin](https://github.com/nymrel/source-read/tree/5bd74c1816e22e8cdfcb0b8e568df197d512e058)
- [PermitMesh host contract](https://github.com/nymrel/PermitMesh/blob/09e68a7d96dda368e1fe6cb88a68516eecb93655/docs/HOST_DISPATCH.md)
- [Proofchain source and limitations](https://github.com/nymrel/agent-proofchain/tree/178694c13733e2359fb7bb540f4c176b88010857)

The separate GitHub Actions workflow exercises the same reference on Linux and
Windows using the exact pins. Inspect its run and artifacts rather than inferring
success from the existence of this page.
