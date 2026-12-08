"""Pinned-source, local-only integration of three existing Nymrel components."""
from __future__ import annotations

import argparse
import json
import re
import sqlite3
import subprocess
import sys
import tempfile
from contextlib import closing
from datetime import UTC, datetime
from pathlib import Path

PINS = {
    "source-read": "5bd74c1816e22e8cdfcb0b8e568df197d512e058",
    "PermitMesh": "09e68a7d96dda368e1fe6cb88a68516eecb93655",
    "agent-proofchain": "178694c13733e2359fb7bb540f4c176b88010857",
}
SCHEMA = "nymrel.portal.local-workflow/v1"


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def load_components(root):
    require((3, 11) <= sys.version_info[:2] <= (3, 14), "Use Python 3.11–3.14")
    require(sys.flags.isolated and sys.dont_write_bytecode, "Run with python -I -B")
    for name, pin in PINS.items():
        directory = (root / name).resolve()
        require(directory.is_dir(), "Missing component checkout: " + name)
        def git(*args):
            return subprocess.check_output(
                ["git", "-C", str(directory), *args], text=True, timeout=15
            ).strip()
        require(git("rev-parse", "HEAD") == pin, "Unexpected component revision: " + name)
        require(not git("status", "--porcelain", "--untracked-files=all"), "Dirty component checkout: " + name)
        sys.path.insert(0, str(directory / "src"))
    sys.path.insert(0, str((root / "PermitMesh" / "examples").resolve()))
    # Imports deliberately occur after exact source checks. Only reviewed, trusted
    # checkouts belong here; this is not a loader for untrusted source trees.
    import source_read
    import host_dispatch
    import proofchain
    return source_read, host_dispatch, proofchain


def exercise(name, ledger, components):
    source_read, host_dispatch, proofchain = components
    source = (
        source_read.SourceRead.unreadable("fixture inventory", "synthetic unavailable", empty=[])
        if name == "source-unavailable" else source_read.SourceRead.ok([], label="fixture inventory")
    )
    assessment = source_read.assess_check([source], passed=True)
    record = {"scenario": name, "source": assessment.effective_verdict, "attempts": []}
    entries = []
    contract, context, arguments, nonce = host_dispatch.fixture_inputs()

    def callback(value):
        entries.append(value)
        if name == "callback-unknown":
            raise RuntimeError("synthetic ambiguous effect")

    dispatcher = host_dispatch.TestDispatcher(
        contract_json=json.dumps(contract), context_json=json.dumps(context),
        tool_name="fixture.check", handler=callback,
        clock=lambda: datetime(2030, 1, 1, 12, tzinfo=UTC),
    )
    policy = proofchain.AdmissionPolicy(actor_capabilities={"fixture": ["test"]})
    rounds = 2 if name in ("replay", "callback-unknown") else 1
    for _ in range(rounds):
        attempt = {
            "admission": "NOT_RUN", "dispatch": "NOT_RUN", "reason_codes": [],
            "handler_entries": 0, "admission_receipt_hash": None,
        }
        if assessment.is_pass:
            request = proofchain.AdmissionRequest(
                claimed_actor="fixture-agent", actor_family="fixture",
                runtime_family="other" if name == "admission-denied" else "fixture",
                capability="test", action="fixture.check", model="synthetic-no-model-call",
                source="local-reference-host", content={"fixture": name},
            )
            decision = proofchain.evaluate(request, policy)
            receipt = ledger.append(decision)
            attempt["admission"] = decision.decision
            attempt["admission_receipt_hash"] = receipt["receipt_hash"]
            attempt["reason_codes"] = list(decision.reason_codes)
            if decision.allowed:
                before = len(entries)
                args = '{"target":"OTHER.md"}' if name == "permit-denied" else arguments
                outcome = dispatcher.dispatch(args, nonce)
                attempt.update(
                    dispatch=outcome.state, reason_codes=list(outcome.reason_codes),
                    handler_entries=len(entries) - before,
                    operation_digest=outcome.operation_digest,
                    contract_digest=outcome.contract_digest,
                )
        # This custom host observation is not the library's canonical v2
        # admission receipt and is not a signed attestation of execution.
        observed = ledger.append_payload({
            "schema_version": SCHEMA, "kind": "synthetic_host_observation",
            "scenario": name, "source_verdict": record["source"], **attempt,
        })
        record["attempts"].append({**attempt, "observation_hash": observed["receipt_hash"]})
    record["handler_entries"] = len(entries)
    expected = {
        "allowed": ("PASS", ["allow"], ["RETURNED"], [1]),
        "source-unavailable": ("UNKNOWN", ["NOT_RUN"], ["NOT_RUN"], [0]),
        "admission-denied": ("PASS", ["deny"], ["NOT_RUN"], [0]),
        "permit-denied": ("PASS", ["allow"], ["DENIED"], [0]),
        "replay": ("PASS", ["allow", "allow"], ["RETURNED", "DENIED"], [1, 0]),
        "callback-unknown": ("PASS", ["allow", "allow"], ["UNKNOWN", "DENIED"], [1, 0]),
    }[name]
    observed = (
        record["source"], [a["admission"] for a in record["attempts"]],
        [a["dispatch"] for a in record["attempts"]],
        [a["handler_entries"] for a in record["attempts"]],
    )
    require(observed == expected, "Unexpected workflow outcome: " + name)
    required_codes = {
        "admission-denied": (0, "runtime_actor_family_mismatch"),
        "permit-denied": (0, "OPERATION_DIGEST_MISMATCH"),
        "replay": (1, "NONCE_CONSUMED"),
        "callback-unknown": (0, "HOST_HANDLER_OUTCOME_UNKNOWN"),
    }
    if name in required_codes:
        index, code = required_codes[name]
        require(code in record["attempts"][index]["reason_codes"], "Missing expected code: " + name)
    if name == "callback-unknown":
        require("NONCE_CONSUMED" in record["attempts"][1]["reason_codes"], "Unknown effect was retried")
    require(all(entry == {"target": "README.md"} for entry in entries), "Unexpected handler arguments")
    return record


def verified_checkpoint(ledger, count, head):
    if count <= 0 or not re.fullmatch(r"[0-9a-f]{64}", head) or not ledger.path.is_file():
        return False
    actual = ledger.verify()
    return (actual.get("valid") is True and actual.get("receipts") == count
            and actual.get("last_hash") == head)


def copy_ledger(source, target):
    with closing(sqlite3.connect(str(source))) as original, closing(sqlite3.connect(str(target))) as copy:
        original.backup(copy)


def negative_checks(ledger, count, head, proofchain):
    # Mutate disposable copies only. The retained original is never changed.
    with tempfile.TemporaryDirectory() as tmp:
        changed = Path(tmp) / "changed.db"
        truncated = Path(tmp) / "truncated.db"
        copy_ledger(ledger.path, changed)
        copy_ledger(ledger.path, truncated)
        with closing(sqlite3.connect(str(changed))) as db:
            db.execute("UPDATE receipts SET receipt_hash = ? WHERE sequence = 1", ("0" * 64,))
            db.commit()
        with closing(sqlite3.connect(str(truncated))) as db:
            db.execute("DELETE FROM receipts WHERE sequence = ?", (count,))
            db.commit()
        changed_ledger = proofchain.ReceiptLedger(changed)
        truncated_ledger = proofchain.ReceiptLedger(truncated)
        require(changed_ledger.verify().get("valid") is False, "Tampered chain accepted")
        require(truncated_ledger.verify().get("valid") is True, "Expected valid prefix")
        require(not verified_checkpoint(truncated_ledger, count, head), "Truncation accepted against checkpoint")
        require(not verified_checkpoint(proofchain.ReceiptLedger(Path(tmp) / "missing.db"), count, head),
                "Missing ledger accepted")
    return {"modified_receipt_rejected": True, "truncated_prefix_matches_chain_only": True,
            "truncation_rejected_against_checkpoint": True, "missing_ledger_rejected": True}


def run_demo(output, components):
    _, _, proofchain = components
    output.mkdir(exist_ok=False)
    ledger = proofchain.ReceiptLedger(output / "receipts.db")
    names = ["allowed", "source-unavailable", "admission-denied", "permit-denied", "replay", "callback-unknown"]
    results = [exercise(name, ledger, components) for name in names]
    expected_count = sum(1 + (a["admission"] != "NOT_RUN") for row in results for a in row["attempts"])
    check = ledger.verify()
    require(check.get("valid") is True and check.get("receipts") == expected_count, "Ledger verification failed")
    head = check["last_hash"]
    require(verified_checkpoint(ledger, expected_count, head), "Checkpoint mismatch")
    negatives = negative_checks(ledger, expected_count, head, proofchain)
    report = {
        "schema": SCHEMA, "status": "PASS", "component_revisions": PINS,
        "scenarios": results, "checkpoint": {"count": expected_count, "head": head},
        "negative_checks": negatives,
        "boundary": "Synthetic local callback, host-owned in-memory nonce set, unsigned ledger; no provider call, real authentication, OS containment, durable replay store or production attestation.",
    }
    with (output / "report.json").open("x", encoding="utf-8") as handle:
        json.dump(report, handle, indent=2, sort_keys=True)
        handle.write("\n")
    print(json.dumps(report, indent=2, sort_keys=True))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--components", required=True, type=Path, help="Parent of the three reviewed source checkouts")
    sub = parser.add_subparsers(dest="command", required=True)
    run = sub.add_parser("run")
    run.add_argument("--output", required=True, type=Path, help="A new directory under an existing parent")
    verify = sub.add_parser("verify")
    verify.add_argument("--ledger", required=True, type=Path)
    verify.add_argument("--expected-count", required=True, type=int)
    verify.add_argument("--expected-head", required=True)
    args = parser.parse_args()
    components = load_components(args.components)
    if args.command == "run":
        run_demo(args.output, components)
        return 0
    ledger = components[2].ReceiptLedger(args.ledger)
    valid = verified_checkpoint(ledger, args.expected_count, args.expected_head)
    print(json.dumps({"checkpoint_matches": valid}))
    return 0 if valid else 1


if __name__ == "__main__":
    raise SystemExit(main())
