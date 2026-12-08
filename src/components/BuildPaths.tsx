import { ArrowUpRight } from 'lucide-react';
import { buildPaths } from '../data/build-paths';
import { ECOSYSTEM_REPOSITORIES } from '../data/ecosystem';

const BUILD_PATHS = buildPaths(ECOSYSTEM_REPOSITORIES);

export const BuildPaths = () => (
  <section id="build-on-nymrel" className="build-section" aria-labelledby="build-heading">
    <div className="nym-container">
      <p className="section-kicker">Start with a problem</p>
      <h2 id="build-heading">Find your workflow</h2>
      <p className="build-intro">
        Start with one component at a boundary in your existing stack. Each has its
        own contract and setup guide; you can use it independently of the others.
      </p>
      <p className="build-feedback">
        <a className="nym-btn-primary" href="https://github.com/nymrel/nymrel-ecosystem-portal/tree/main/examples/verified-workflow">
          Run the local verification workflow <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </p>
      <p className="build-intro">
        Three real components, one synthetic local callback, inspectable allow/deny
        outcomes and a retained receipt ledger. No provider account is required.
        This source example does not establish production enforcement.
      </p>
      <div className="build-grid">
        {BUILD_PATHS.map((path) => (
          <article key={path.repositoryId} className="build-card">
            <p className="build-repository">{path.repository.name}</p>
            <h3>{path.title}</h3>
            <p>{path.useWhen}</p>
            <p className="build-contract">{path.contract}</p>
            <p className="build-availability">{path.availability}</p>
            <p className="build-boundary">{path.boundary}</p>
            <div className="build-links">
              <a className="nym-btn-secondary" href={path.guideUrl}>
                Open setup guide <ArrowUpRight size={14} aria-hidden="true" />
                <span className="sr-only"> for {path.repository.name}</span>
              </a>
              <a href={path.repository.githubUrl + '/issues'}>Discuss an integration<span className="sr-only"> for {path.repository.name}</span></a>
            </div>
          </article>
        ))}
      </div>
      <p className="build-feedback">
        <a href="https://github.com/nymrel/nymrel-ecosystem-portal/blob/main/docs/CONTRIBUTOR_START.md">Contributor start guide</a>
        {' · '}
        <a href="https://github.com/nymrel/agent-proofchain/contribute">First contributions to Agent Proofchain</a>
        {' · '}
        <a href="https://github.com/nymrel/nymrel-ecosystem-portal/blob/main/docs/AUTOMATION_HANDOFFS.md">More runnable local examples</a>
      </p>
      <p className="build-feedback">
        Share reproducible integration feedback with the owning project: runtime, exact
        version, expected and observed results. Remove credentials and private data.
      </p>
    </div>
  </section>
);
