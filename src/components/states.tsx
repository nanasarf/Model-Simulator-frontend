import { Component, type ReactNode } from 'react';
import { ApiProblem } from '../lib/errors/problem';
export function LoadingState({ label = 'Loading your workspace' }: { label?: string }) { return <div className="state" role="status"><span className="loading-mark" aria-hidden="true"/><h2>{label}</h2><p>Please wait while we recover the latest information.</p></div>; }
export function BackgroundStatus({ active }: { active: boolean }) { return <span className="background-status" role="status">{active ? 'Updating from server…' : ''}</span>; }
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) { return <section className="state"><h2>{title}</h2>{children && <div>{children}</div>}</section>; }
export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  const problem = error instanceof ApiProblem ? error : null;
  const lifecycleMessages: Record<string, string> = {
    'readiness.phase_not_required': 'This phase does not accept round readiness. Wait for the instructor to move the simulation to a phase that requires it.',
    'session.status_conflict': 'The session status changed before this action completed. The latest session state is being recovered; use only the controls it allows.',
    'session.not_running': 'This action requires a running session. Check the current session status and wait for the instructor if it is paused or complete.',
    'round.invalid_transition': 'The requested phase change is not allowed by this scenario. Review the current server-reported transitions.',
    'classroom.active_session': 'The classroom still has active sessions. Review the closure impact and use the confirmed closure workflow.',
    'classroom.impact_changed': 'Classroom activity changed after the preview. Review the refreshed impact and confirm again.',
    'classroom.closed': 'This classroom has already been closed. Recover its closure receipt to review what was preserved.',
    'classroom.closure_confirmation_required': 'This classroom has session history and requires a reviewed, confirmed closure.',
    'session.not_found': 'This session is no longer available to your account. Return to your classroom or session list.',
    'idempotency.conflict': 'This retry key was already used for different request details. Review the current server state before starting a new request.',
  };
  const headings: Record<string, string> = { 'not-found': 'Resource unavailable', unauthorized: 'Access denied', unauthenticated: 'Sign in required', concurrency: 'A newer version is available', validation: 'Check your information', publication: 'Scenario is not ready to publish', readiness: 'Readiness requirement not met', idempotency: 'Submission conflict', 'missing-capability': 'This action is unavailable', lifecycle: 'Session state changed', duplicate: 'Already submitted', 'submission-limit': 'Submission limit reached' };
  const codedTitle = (value: string | undefined) => !!value && /^[a-z_]+\.[a-z_.]+$/i.test(value);
  const heading = !problem ? 'Unable to connect'
    : headings[problem.kind]
      || (problem.kind === 'unexpected' && codedTitle(problem.title) ? 'An unexpected error occurred' : problem.title);
  const detail = (problem?.errorCode && lifecycleMessages[problem.errorCode]) || problem?.detail
    || (problem?.kind === 'not-found'
      ? 'This resource does not exist or is not available to your account.'
      : problem && codedTitle(problem.title)
        ? 'Please try again. If the issue persists, contact support with the reference below.'
        : problem?.title)
    || 'The server could not be reached. Check your connection and try again.';
  return <section className="state error" role="alert"><h2>{heading}</h2>
    <p>{detail}</p>
    {problem && Object.entries(problem.fieldErrors).map(([field, errors]) => <p key={field}><strong>{field}: </strong>{errors.join(' ')}</p>)}
    {problem?.traceId && <p className="support-id">Support reference: <code>{problem.traceId}</code></p>}
    {retry && <button type="button" onClick={retry}>Try again</button>}
  </section>;
}
export function ConflictState({ children }: { children: ReactNode }) { return <section className="state error" role="alert"><h2>A newer version is available</h2><p>Your unsaved changes are preserved. Review the latest version and merge your changes before saving again.</p>{children}</section>; }
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <main className="standalone"><h1>Workspace could not be displayed</h1><p>Reload to recover your session from the server.</p><button onClick={() => window.location.reload()}>Reload workspace</button></main> : this.props.children; }
}
