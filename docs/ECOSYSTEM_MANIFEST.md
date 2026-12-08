# Nymrel ecosystem catalog v1

The [JSON manifest](../public/ecosystem-manifest.json) is a static, generated
data contract for discovering the public source catalog without scraping the
interactive page or interpreting prose. It is not a tool registry or an
instruction to install or execute software.

The portal artifact serves `/ecosystem-manifest.json` with an explicit JSON
content type and public read access. The GitHub source file is the reference
until a deployment and its served bytes are verified. No authentication,
credentials or input submission are involved.

| Field | Meaning |
| --- | --- |
| `schema` | Literal `nymrel.ecosystem.catalog/v1`; reject an unsupported major contract. |
| `sourceCheckedAt` | Dated observation window, not a freshness guarantee. |
| `sourceInventory`, `contract` | Source evidence and this contract. |
| `counts` | Derived repository count and observed latest GitHub releases. |
| `repositories` | One unique stable ID and public GitHub source identity per catalog entry; descriptions are owner-supplied. |
| `repositories[].latestGitHubRelease` | Observed release state in the dated snapshot; not proof of registry installation. |
| `repositories[].assessment` | Explicit unassessed states; do not turn them into approval, failure or production readiness. |
| `buildPaths` | Curated problem, interface, source availability, setup guide and boundary; repositoryId references the catalog. |
| `examples` | Reference source and component IDs for a runnable example; synthetic and operational boundaries remain explicit. |

Consumers should handle unknown fields, preserve unassessed states and
never assume a repository is a package, hosted service, trusted tool, or
authorization grant. Check the owning repository's license, version,
artifact digest, supported runtime and security requirements before use.
The pinned workflow example references a merged source commit; the manifest
does not establish adoption or production enforcement.

From the portal root:

```sh
npm run sync-llms
npm run check
```

The generator derives text and JSON from the same typed catalog; tests fail
on stale output and the static build check compares the built JSON bytes
with the generated source file. No live provider request is needed to generate
or consume the checked-in data. A breaking schema change requires a new major
contract and migration notes.
