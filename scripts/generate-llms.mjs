/**
 * Regenerate text and JSON discovery files from the evidence-bounded source catalog.
 * Requires the repository-pinned Node and npm toolchain.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPaths } from '../src/data/build-paths.ts';
import {
  ECOSYSTEM_METRICS,
  ECOSYSTEM_REPOSITORIES,
} from '../src/data/ecosystem.ts';

const rootDirectory = join(dirname(fileURLToPath(import.meta.url)), '..');
const lines = [
  '# Nymrel Public Source Catalog',
  '> Evidence-bounded metadata for public repositories in the Nymrel GitHub organization.',
  '',
  '## Entity',
  '- Company brand: Nymrel (https://nymrel.com)',
  '- Legal entity: JalenBuilds LLC',
  '- Contact: contact@nymrel.com',
  '',
  '## Evidence boundary',
  '- Repository descriptions are owner-supplied GitHub metadata, not independent portal validation.',
  '- Source presence does not prove package publication, deployment, adoption, customer activation, or revenue.',
  '- Registry, license, validation, adoption, and revenue states remain unassessed unless stated otherwise.',
  '',
  '## Catalog snapshot',
  '- Public repositories: ' + ECOSYSTEM_METRICS.totalRepos,
  '- Source inventory checked: ' + ECOSYSTEM_METRICS.sourceCheckedAt,
  '- Latest GitHub releases observed: ' + ECOSYSTEM_METRICS.observedGitHubReleases,
];

const categories = [...new Set(ECOSYSTEM_REPOSITORIES.map((repository) => repository.category))];
lines.push('', '## Build on Nymrel',
  'Use one component independently at a boundary in an existing stack. Follow its setup guide for the supported installation path.',
);
for (const path of buildPaths(ECOSYSTEM_REPOSITORIES)) {
  lines.push('', '### ' + path.repository.name + ': ' + path.title,
    '- Use when: ' + path.useWhen,
    '- Contract: ' + path.contract,
    '- Availability: ' + path.availability,
    '- Setup guide: ' + path.guideUrl,
    '- Boundary: ' + path.boundary,
    '- Integration feedback: ' + path.repository.githubUrl + '/issues',
  );
}
lines.push('', 'Integration reports should include the runtime, exact source/artifact version, expected behavior and result; remove credentials and private data. This portal does not measure outside adoption.');
lines.push('', '## Developer walkthrough',
  '- A failed read is not an empty result: https://github.com/nymrel/nymrel-ecosystem-portal/blob/main/docs/EMPTY_IS_NOT_UNAVAILABLE.md',
  '- Runnable consumer: https://github.com/nymrel/nymrel-ecosystem-portal/blob/main/examples/source-check.py',
  '- Uses published Source Read 0.2.0 for complete empty, findings and unavailable cases; later source candidates are labeled separately.',
  '- Browser forecast lab: https://nymrel.com/ecosystem#forecast-lab (synthetic inputs, real DraftADynasty validator in portal source; deployment is not established by this catalog).',
  '- Local developer kit: https://github.com/nymrel/nymrel-ecosystem-portal/tree/main/examples/draftadynasty-devkit',
  '- Verified local workflow: https://github.com/nymrel/nymrel-ecosystem-portal/tree/main/examples/verified-workflow (pinned source integration, synthetic callback, unsigned ledger; not production enforcement).',
  '- Contributor guide: https://github.com/nymrel/nymrel-ecosystem-portal/blob/main/docs/CONTRIBUTOR_START.md',
  '- Upstream contribution evidence: https://github.com/nymrel/nymrel-ecosystem-portal/blob/main/OPEN_SOURCE.md',
);
let index = 0;

for (const category of categories) {
  lines.push('', '### ' + category);

  for (const repository of ECOSYSTEM_REPOSITORIES.filter(
    (candidate) => candidate.category === category,
  )) {
    index += 1;
    const release =
      repository.release.status === 'release_observed'
        ? repository.release.tag + ' published ' + repository.release.publishedAt
        : 'No latest GitHub release returned in the captured snapshot';

    lines.push(
      '',
      '#### ' + index + '. ' + repository.name + ' (' + repository.repoName + ')',
      '- Repository: ' + repository.githubUrl,
      ...(repository.forkOf ? ['- GitHub fork of: ' + repository.forkOf] : []),
      '- GitHub description (owner-supplied): ' + repository.sourceDescription,
      '- Primary language: ' + repository.primaryLanguage,
      '- Default branch: ' + repository.defaultBranch,
      '- Last source update observed: ' + repository.lastSourceUpdate,
      '- Latest GitHub release: ' + release,
      '- Source checkout: ' + repository.sourceCheckoutCommand,
      '- Registry: not assessed',
      '- License: not assessed by this catalog; inspect the repository',
      '- Validation, adoption, and revenue: not assessed by this portal',
    );
  }
}

lines.push(
  '',
  '## Portal surfaces',
  '- Human catalog: https://nymrel.com/ecosystem',
  '- Versioned JSON catalog source: https://github.com/nymrel/nymrel-ecosystem-portal/blob/main/public/ecosystem-manifest.json',
  '- GitHub organization: https://github.com/nymrel',
  '',
);

const content = lines.join('\n');
const outputs = [join(rootDirectory, 'llms.txt'), join(rootDirectory, 'public', 'llms.txt')];
if (process.argv.includes('--check')) {
  for (const output of outputs) {
    if (readFileSync(output, 'utf8') !== content) {
      throw new Error(output + ' is stale; run npm run sync-llms.');
    }
  }
} else {
  for (const output of outputs) writeFileSync(output, content);
}
console.log(
  'llms.txt ' + (process.argv.includes('--check') ? 'verified' : 'regenerated') + ': ' + index + ' repositories across ' + categories.length + ' categories.',
);

// Versioned, data-only discovery contract; never infer capabilities or permission.
const manifest = {
  schema: 'nymrel.ecosystem.catalog/v1',
  sourceCheckedAt: ECOSYSTEM_METRICS.sourceCheckedAt,
  sourceInventory: 'https://github.com/nymrel/nymrel-ecosystem-portal/blob/main/docs/catalog-snapshot.json',
  contract: 'https://github.com/nymrel/nymrel-ecosystem-portal/blob/main/docs/ECOSYSTEM_MANIFEST.md',
  counts: {
    repositories: ECOSYSTEM_METRICS.totalRepos,
    latestGitHubReleases: ECOSYSTEM_METRICS.observedGitHubReleases,
  },
  boundary: "Public source catalog, not a live probe, registry index, security attestation, or adoption claim. Follow each owning repository's exact installation instructions.",
  repositories: ECOSYSTEM_REPOSITORIES.map((repository) => ({
    id: repository.id,
    name: repository.name,
    repository: repository.githubUrl,
    category: repository.category,
    description: repository.sourceDescription,
    descriptionAttribution: 'repository_owner_supplied',
    language: repository.primaryLanguage,
    defaultBranch: repository.defaultBranch,
    lastSourceUpdate: repository.lastSourceUpdate,
    ...(repository.forkOf ? { forkOf: repository.forkOf } : {}),
    latestGitHubRelease: repository.release,
    assessment: {
      registry: repository.registryStatus,
      license: repository.licenseStatus,
      validation: repository.validationStatus,
      adoption: repository.adoptionStatus,
      revenue: repository.revenueStatus,
    },
  })),
  buildPaths: buildPaths(ECOSYSTEM_REPOSITORIES).map((entry) => ({
    repositoryId: entry.repositoryId,
    title: entry.title,
    useWhen: entry.useWhen,
    contract: entry.contract,
    availability: entry.availability,
    guideUrl: entry.guideUrl,
    boundary: entry.boundary,
  })),
  examples: [{
    id: 'verified-local-workflow',
    kind: 'pinned_source_example',
    sourceUrl: 'https://github.com/nymrel/nymrel-ecosystem-portal/tree/49734873e1744701c1dfe4179fb099a02e141006/examples/verified-workflow',
    componentIds: ['source-read', 'agent-proofchain', 'permitmesh'],
    boundary: 'Synthetic callback; unsigned local ledger; no provider calls, production enforcement or operating-system containment.',
  }],
};
const manifestOutput = join(rootDirectory, 'public', 'ecosystem-manifest.json');
const manifestContent = JSON.stringify(manifest, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(manifestOutput, 'utf8') !== manifestContent) {
    throw new Error('Ecosystem JSON manifest is stale; run npm run sync-llms.');
  }
} else {
  writeFileSync(manifestOutput, manifestContent);
}

// Keep source-visible search metadata and the inline JSON-LD CSP hash in sync.
// Use exact scoped patterns and fail on missing/ambiguous fields.
const htmlPath = join(rootDirectory, 'index.html');
const headersPath = join(rootDirectory, 'public', '_headers');
const replaceOne = (source, pattern, replacement) => {
  if ([...source.matchAll(pattern)].length !== 1) {
    throw new Error('Missing or ambiguous catalog metadata field: ' + pattern.source);
  }
  return source.replace(pattern, replacement);
};
const count = ECOSYSTEM_METRICS.totalRepos;
const date = ECOSYSTEM_METRICS.sourceCheckedAt.slice(0, 10);
const originalHtml = readFileSync(htmlPath, 'utf8');
let html = replaceOne(originalHtml, /(<meta\s+name="description"\s+content=")[^"]*(")/gu,
  (_, prefix, suffix) => prefix + 'Explore ' + count + ' public Nymrel repositories, developer guides, and runnable examples. Source catalog checked on ' + date + '.' + suffix);
html = replaceOne(html, /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/gu,
  (_, prefix, suffix) => prefix + count + ' public Nymrel repositories with source attribution and runnable examples.' + suffix);
html = replaceOne(html, /("dateModified": ")[^"]*(")/gu, (_, prefix, suffix) => prefix + date + suffix);
html = replaceOne(html, /("numberOfItems": )\d+/gu, (_, prefix) => prefix + count);
const structured = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/u);
if (!structured) throw new Error('Missing catalog JSON-LD');
const digest = createHash('sha256').update(structured[1]).digest('base64');
const originalHeaders = readFileSync(headersPath, 'utf8');
const headers = replaceOne(originalHeaders, /script-src 'self' 'sha256-[A-Za-z0-9+/=]+'/gu,
  "script-src 'self' 'sha256-" + digest + "'");
if (process.argv.includes('--check')) {
  if (html !== originalHtml || headers !== originalHeaders) {
    throw new Error('Catalog HTML metadata or CSP is stale; run npm run sync-llms.');
  }
} else {
  writeFileSync(htmlPath, html);
  writeFileSync(headersPath, headers);
}
