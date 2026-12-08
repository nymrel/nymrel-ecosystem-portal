import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildPaths } from '../src/data/build-paths.ts';
import {
  CATEGORIES,
  CATALOG_CHECKED_AT,
  ECOSYSTEM_METRICS,
  ECOSYSTEM_REPOSITORIES,
} from '../src/data/ecosystem.ts';

const EXPECTED_REPO_IDS = [
  'agent-beacon',
  'builderwars',
  'local-agent-forge',
  'nymrel-agent',
  'nymrel-crawler-mesh',
  'nymrel-mcp-hub',
  'nymrel-plugin',
  'nymrel-swarm-protocol',
  'nymrel-swarm-studio',
  'presence',
  'agentic-ucp-scanner',
  'headless-quote-layer',
  'nymrel-marketproof',
  'open-ucp',
  'agent-action-surety',
  'agent-proofchain',
  'agent-sandstorm',
  'nymrel-proof-ledger',
  'permitmesh',
  'a2ui-warm-paper',
  'ai-visibility-scorecard',
  'chatgpt-recommends',
  'json-ld-generator',
  'llms-txt-generator',
  'nymrel-machine-trust',
  'nymrel-trust-scorecard',
  'awesome-phone-call-agents',
  'noop-flags',
  'nymrel-ecosystem-portal',
  'qr-utm-generator',
  'source-read',
  'token-spend-dashboard',
];

describe('evidence-bounded ecosystem catalog', () => {
  it('contains the captured 32-repository public organization inventory', () => {
    assert.equal(ECOSYSTEM_REPOSITORIES.length, 32);
    assert.deepEqual(
      ECOSYSTEM_REPOSITORIES.map((repository) => repository.id),
      EXPECTED_REPO_IDS,
    );
    assert.equal(new Set(EXPECTED_REPO_IDS).size, EXPECTED_REPO_IDS.length);
  });

  it('binds every observed field to the captured public GitHub metadata', () => {
    const snapshot = JSON.parse(readFileSync(new URL('../docs/catalog-snapshot.json', import.meta.url), 'utf8'));
    assert.equal(CATALOG_CHECKED_AT, snapshot.checkedAt);
    assert.match(CATALOG_CHECKED_AT, /^\d{4}-\d{2}-\d{2} UTC$/u);
    assert.equal(snapshot.repositories.length, ECOSYSTEM_REPOSITORIES.length);
    assert.equal(new Set(snapshot.repositories.map((row) => row.repoName)).size, snapshot.repositories.length);
    for (const repository of ECOSYSTEM_REPOSITORIES) {
      const captured = snapshot.repositories.find((row) => row.repoName === repository.repoName);
      assert.ok(captured, repository.repoName);
      assert.equal(captured.visibility, 'public');
      assert.equal(captured.archived, false);
      assert.equal(repository.sourceDescription, captured.description ?? 'No GitHub repository description was present when this snapshot was captured.');
      assert.equal(repository.primaryLanguage, captured.language ?? 'Not reported');
      assert.equal(repository.defaultBranch, captured.defaultBranch);
      assert.equal(repository.forkOf, captured.parentUrl);
      assert.equal(repository.lastSourceUpdate, captured.lastSourceUpdate);
      assert.deepEqual(repository.release, captured.release);
    }
    assert.equal(snapshot.repositories.find((row) => row.repoName === 'awesome-phone-call-agents')?.fork, true);
    assert.match(ECOSYSTEM_REPOSITORIES.find((row) => row.id === 'awesome-phone-call-agents')?.name ?? '', /\(fork\)/u);
  });

  it('keeps both machine-readable copies generated from the same source snapshot', () => {
    const output = execFileSync(process.execPath, [
      fileURLToPath(new URL('../scripts/generate-llms.mjs', import.meta.url)), '--check',
    ], { encoding: 'utf8' });
    assert.match(output, /llms.txt verified: 32 repositories/);
  });

  it('points the Agent router build path at the published v0.5.0 guide and keeps registry evidence separate', () => {
    const path = buildPaths(ECOSYSTEM_REPOSITORIES).find((entry) => entry.repository.id === 'nymrel-agent');
    assert.ok(path);
    assert.match(path.availability, /GitHub release v0\.5\.0/u);
    assert.equal(path.guideUrl, 'https://github.com/nymrel/nymrel-agent/blob/v0.5.0/docs/ROUTER_LIBRARY.md');
    assert.match(path.boundary, /Verify the tarball against its manifest/u);
    assert.match(path.boundary, /npm registry and hosted deployment are separate/u);
    assert.equal(path.repository.release.tag, 'v0.5.0');
    assert.equal(path.repository.registryStatus, 'not_assessed');
  });

  it('keeps search metadata and structured data aligned with the captured inventory', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const structured = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/u);
    assert.ok(structured);
    const page = JSON.parse(structured[1])['@graph'].find((entry) => entry['@type'] === 'CollectionPage');
    assert.ok(page);
    assert.equal(page.dateModified, CATALOG_CHECKED_AT.slice(0, 10));
    assert.equal(page.mainEntity.numberOfItems, ECOSYSTEM_METRICS.totalRepos);
    assert.ok(html.includes('Explore ' + ECOSYSTEM_METRICS.totalRepos + ' public Nymrel repositories'));
    assert.ok(html.includes('Source catalog checked on ' + CATALOG_CHECKED_AT.slice(0, 10)));
  });

  it('publishes one structured row per catalog record without widening its claims', () => {
    const manifest = JSON.parse(readFileSync(new URL('../public/ecosystem-manifest.json', import.meta.url), 'utf8'));
    assert.equal(manifest.schema, 'nymrel.ecosystem.catalog/v1');
    assert.equal(manifest.sourceCheckedAt, CATALOG_CHECKED_AT);
    assert.equal(manifest.counts.repositories, ECOSYSTEM_REPOSITORIES.length);
    assert.equal(manifest.counts.latestGitHubReleases, ECOSYSTEM_METRICS.observedGitHubReleases);
    assert.deepEqual(manifest.repositories.map((row) => row.id), ECOSYSTEM_REPOSITORIES.map((row) => row.id));
    for (const [i, row] of manifest.repositories.entries()) {
      const repository = ECOSYSTEM_REPOSITORIES[i];
      assert.equal(row.repository, repository.githubUrl);
      assert.equal(row.description, repository.sourceDescription);
      assert.equal(row.descriptionAttribution, 'repository_owner_supplied');
      assert.deepEqual(row.latestGitHubRelease, repository.release);
      assert.deepEqual(row.assessment, {
        registry: repository.registryStatus, license: repository.licenseStatus,
        validation: repository.validationStatus, adoption: repository.adoptionStatus,
        revenue: repository.revenueStatus,
      });
    }
    assert.deepEqual(manifest.buildPaths.map((row) => row.repositoryId), buildPaths(ECOSYSTEM_REPOSITORIES).map((row) => row.repositoryId));
    assert.deepEqual(manifest.examples[0].componentIds, ['source-read', 'agent-proofchain', 'permitmesh']);
    assert.match(manifest.examples[0].sourceUrl, /\/tree\/[a-f0-9]{40}\/examples\/verified-workflow$/u);
    const headers = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8');
    const routes = JSON.parse(readFileSync(new URL('../public/_routes.json', import.meta.url), 'utf8'));
    assert.match(headers, /\/ecosystem-manifest\.json\n  Content-Type: application\/json; charset=utf-8/u);
    assert.ok(routes.exclude.includes('/ecosystem-manifest.json'));
  });

  it('uses unique canonical GitHub source identities', () => {
    const urls = ECOSYSTEM_REPOSITORIES.map((repository) => repository.githubUrl);
    const names = ECOSYSTEM_REPOSITORIES.map((repository) => repository.repoName);

    assert.equal(new Set(urls).size, urls.length);
    assert.equal(new Set(names).size, names.length);

    for (const repository of ECOSYSTEM_REPOSITORIES) {
      assert.equal(
        repository.githubUrl,
        'https://github.com/nymrel/' + repository.repoName,
      );
      assert.equal(
        repository.sourceCheckoutCommand,
        'git clone ' + repository.githubUrl + '.git',
      );
      assert.equal(repository.sourceCheckedAt, CATALOG_CHECKED_AT);
      assert.match(repository.lastSourceUpdate, /^\d{4}-\d{2}-\d{2}T/u);
      assert.ok(repository.sourceDescription.length > 20);
    }
  });

  it('reports scoped, dated npm observations only for captured package names', () => {
    const snapshot = JSON.parse(readFileSync(new URL('../docs/npm-observations.json', import.meta.url), 'utf8'));
    assert.equal(snapshot.observations.length, 10);
    assert.equal(new Set(snapshot.observations.map((row) => row.repository)).size, 10);
    const observed = ECOSYSTEM_REPOSITORIES.filter((repository) => repository.npmObservation);
    assert.equal(observed.length, snapshot.observations.length);
    for (const repository of observed) {
      const captured = snapshot.observations.find((row) => row.repository === 'nymrel/' + repository.repoName);
      assert.ok(captured, repository.repoName);
      assert.equal(repository.npmObservation.packageName, captured.packageName);
      assert.equal(repository.npmObservation.checkedAt, '2026-11-20 02:50 UTC');
      assert.equal(repository.npmObservation.status, 'not_found');
      assert.equal(captured.httpStatus, 404);
      assert.match(captured.sourceCommit, /^[0-9a-f]{40}$/u);
      assert.equal(new URL(captured.registryUrl).origin, 'https://registry.npmjs.org');
      assert.equal(decodeURIComponent(new URL(captured.registryUrl).pathname.slice(1)), captured.packageName);
    }
  });

  it('keeps unverified boundary states explicit instead of inferring them', () => {
    for (const repository of ECOSYSTEM_REPOSITORIES) {
      assert.equal(repository.registryStatus, 'not_assessed');
      assert.equal(repository.licenseStatus, 'not_assessed');
      assert.equal(repository.validationStatus, 'not_assessed_by_portal');
      assert.equal(repository.adoptionStatus, 'not_assessed');
      assert.equal(repository.revenueStatus, 'not_assessed');

      for (const removedClaimField of [
        'packageName',
        'installSnippet',
        'zeroDependency',
        'rating',
        'stars',
        'features',
      ]) {
        assert.equal(
          Object.hasOwn(repository, removedClaimField),
          false,
          repository.id + ' must not carry unsupported ' + removedClaimField,
        );
      }
    }
  });

  it('reports observed GitHub release evidence without treating it as registry proof', () => {
    const released = ECOSYSTEM_REPOSITORIES.filter(
      (repository) => repository.release.status === 'release_observed',
    );

    assert.deepEqual(released.map((repository) => [repository.id, repository.release.tag]), [
      ['nymrel-agent', 'v0.5.0'],
      ['nymrel-swarm-studio', 'v1.0.0'],
      ['source-read', 'v0.2.0'],
    ]);
    assert.ok(released.every((repository) => repository.registryStatus === 'not_assessed'));
  });

  it('keeps category totals and entity identity derived from the catalog', () => {
    assert.deepEqual(CATEGORIES, [
      'All',
      'Agents & Swarms',
      'Commerce & Micropayments',
      'Security & Sandboxing',
      'UI & Machine Trust',
      'Developer Tools',
    ]);
    assert.deepEqual(ECOSYSTEM_METRICS.categoryCounts, {
      'Agents & Swarms': 10,
      'Commerce & Micropayments': 4,
      'Security & Sandboxing': 5,
      'UI & Machine Trust': 7,
      'Developer Tools': 6,
    });
    assert.equal(ECOSYSTEM_METRICS.totalRepos, 32);
    assert.equal(ECOSYSTEM_METRICS.observedGitHubReleases, 3);
    assert.equal(
      ECOSYSTEM_METRICS.primaryEntities,
      'Nymrel (legalName: JalenBuilds LLC)',
    );
  });
});
