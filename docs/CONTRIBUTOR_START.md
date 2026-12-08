# Start contributing to Nymrel

Choose a project that solves a concrete problem you already have. Run the
project's own quickstart with synthetic data, then report a reproducible result
or propose a focused change. No Nymrel account or paid model is needed for the
local exercises below; follow each project's actual prerequisites.

| I want to… | Start here | First useful contribution |
| --- | --- | --- |
| Route model requests using metadata I control | [Nymrel Agent v0.5.0 router guide](https://github.com/nymrel/nymrel-agent/blob/v0.5.0/docs/ROUTER_LIBRARY.md) | Reproduce a selected and a blocked plan; improve a reason-code explanation or synthetic fixture. |
| Distinguish an empty read from a failed read | [Source Read walkthrough](EMPTY_IS_NOT_UNAVAILABLE.md) | Reproduce the three read outcomes; add a test for an unsupported or incomplete observation. |
| Inspect a proposed software action | [PermitMesh](https://github.com/nymrel/PermitMesh/blob/main/README.md) | Exercise an allowed and denied action with synthetic permits; improve the decision example without weakening policy. |
| Verify an artifact or task claim | [Proof Ledger quickstart](https://github.com/nymrel/nymrel-proof-ledger/blob/main/docs/QUICKSTART.md) | Verify the supplied synthetic artifact, then change the artifact and check that verification rejects it. |
| Catch accepted but unused Python CLI flags | [noop-flags](https://github.com/nymrel/noop-flags/blob/main/README.md) | Create a minimal argparse fixture that exposes a missed or false-positive finding. |
| Run deterministic agent or player contests | [BuilderWars](https://github.com/nymrel/builderwars/blob/main/README.md) | Follow its replay or entry contract and share a reproducible discrepancy, improvement or documented game scenario. |
| Monitor releases without constant model calls | [Local Agent Forge examples](https://github.com/nymrel/local-agent-forge/tree/main/examples/script-first-monitoring) | Simulate an unavailable feed and a recovered observation, then improve tests or the usage guide. |
| Improve this catalog or its integration examples | [Portal contribution guide](../CONTRIBUTING.md) | Check a source link or reproduce a documented local workflow; submit a small correction with evidence. |

These are suggested contribution exercises, not a claim that maintainers have
assigned an issue or that a particular defect exists. Check the project's
existing issues and open pull requests before starting. Use an existing thread
when there is a matching one.

## Share a useful report

In the owning repository, include:

- the exact GitHub release tag or source commit and runtime;
- the smallest synthetic input and steps that reproduce the behavior;
- expected and observed behavior, including exit status where applicable;
- the focused tests you ran and any remaining limits.

Do not post private prompts, customer data, credentials, private URLs or raw
production logs. Report security vulnerabilities through the repository's
SECURITY.md process, not a public issue. AI-assisted contributions should be
reviewed by their submitter and comply with the upstream project's own rules.

## Source versus distribution

The [December 8, 2026 snapshot](catalog-snapshot.json) captured 32 public,
non-archived repositories, including one identified fork. Three returned a
latest published GitHub release: Nymrel Agent v0.5.0, Nymrel Swarm Studio
v1.0.0, and Source Read v0.2.0. The other 29 returned no latest release.
This is not a claim about package registries, tags, deployments or adoption.
Check the versioned release and project-specific setup before installation.

We welcome focused changes that make a component easier to understand, safer
to integrate or more reproducible. External upstream work is recorded in
[our contribution evidence](../OPEN_SOURCE.md).
