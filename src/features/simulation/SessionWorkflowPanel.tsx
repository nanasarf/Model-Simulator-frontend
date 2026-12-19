import type { HistoryItem, RecoveryActionDefinition } from '../../types/sessions';
import type { ParticipantWorkflow, SessionWorkflowView, WorkflowPermission } from '../../types/session-workflow-v1';
import { ErrorState, LoadingState } from '../../components/states';

const messages: Record<string, string> = {
  'readiness.phase_not_required': 'This phase does not accept round readiness.',
  'readiness.submission_required': 'Submit the required work for this phase first.',
  'readiness.confirmation_required': 'Confirm your current quotation before marking this phase ready.',
  'authorization.instructor_required': 'Your instructor controls this transition.',
  'session.not_running': 'This action is available only while the session is running.',
  'session.frozen': 'This session has already started; setup readiness is no longer changeable.',
  'session.status_conflict': 'The session status does not allow this command.',
  'round.not_locked': 'The period must be locked before a team can execute.',
  'round.not_ready': 'Participants must complete the required readiness step first.',
};
function blockerText(permission: WorkflowPermission) {
  return permission.blockers.map(item => messages[item.code] ?? item.message ?? item.code);
}
function PermissionNote({ title, permission }: { title: string; permission: WorkflowPermission }) {
  const blockers = blockerText(permission);
  return blockers.length ? <p className="muted">{title}: {blockers.join(' ')}</p> : null;
}
function phaseHistory(history: HistoryItem[] | undefined, round: number) {
  const completed: string[] = [];
  for (const item of history ?? []) {
    if (item.roundNumber !== round || item.type !== 'RoundPhaseChanged' || !item.data || typeof item.data !== 'object' || Array.isArray(item.data)) continue;
    const previous = item.data.previous;
    if (typeof previous === 'string' && !completed.includes(previous)) completed.push(previous);
  }
  return completed;
}
function nextStudentAction(workflow: SessionWorkflowView, actions: RecoveryActionDefinition[]) {
  const participant = workflow.participant;
  if (!participant) return workflow.progress.isTerminal ? 'This session is complete.' : 'Your instructor is managing this session.';
  if (workflow.progress.isTerminal || workflow.status === 'Completed' || workflow.status === 'Cancelled') return workflow.status === 'Cancelled' ? 'This classroom session was cancelled; historical records remain preserved.' : 'This session is complete.';
  if (participant.changeLobbyReadiness.canInvoke) return participant.lobbyReady ? 'You are launch-ready; wait for the instructor to start.' : 'Mark yourself ready for launch.';
  if (workflow.status === 'Paused') return 'The instructor has paused the session. Wait for it to resume.';
  if (participant.mustSubmitBeforeReady) return 'Complete the required action in your session workspace before marking this phase ready.';
  if (participant.requiresCurrentConfirmation && !participant.hasCurrentConfirmation) return 'Review and confirm your current quotation in the academic workspace.';
  if (participant.roundReadinessRequired && participant.roundReadinessAccepted) {
    if (!participant.currentRoundReady && participant.setReady.canInvoke) return 'Mark this phase ready after reviewing your work.';
    if (participant.currentRoundReady) return 'You are ready for this phase; wait for the instructor.';
  }
  const available = actions.some(action => action.availablePhases.includes(workflow.phase));
  if (available && !participant.hasSubmittedCurrentPhase) return 'Complete an authorized action in your session workspace.';
  return 'Wait for the instructor to advance the simulation.';
}

export interface SessionWorkflowPanelProps {
  workflow?: SessionWorkflowView;
  loading: boolean;
  error?: unknown;
  instructor: boolean;
  history?: HistoryItem[];
  actions?: RecoveryActionDefinition[];
  role: string;
  teamId: string | null;
  pending?: boolean;
  allowStudentRoundReadiness?: boolean;
  commandError?: unknown;
  onCommand?: (command: 'start' | 'pause' | 'resume') => void;
  onAdvance?: (phase: string) => void;
  onExecute?: (teamId: string) => void;
  onLobbyReady?: (ready: boolean) => void;
  onRoundReady?: (ready: boolean) => void;
  onRetry?: () => void;
}

export function SessionWorkflowPanel(props: SessionWorkflowPanelProps) {
  const { workflow, loading, error, instructor, history, actions = [], role, teamId, pending = false } = props;
  if (loading) return <LoadingState label="Recovering authoritative simulation workflow"/>;
  if (error || !workflow) return <section className="card"><h2>Simulation progress unavailable</h2><p>Controls remain unavailable until the server confirms the current session workflow.</p>{!!error && <ErrorState error={error} retry={props.onRetry}/>}</section>;
  const participant = workflow.participant;
  const instructorState = workflow.instructor;
  const completed = phaseHistory(history, workflow.roundNumber);
  const phases = [...completed, ...(completed.includes(workflow.phase) ? [] : [workflow.phase])];
  const transitions = workflow.nextTransitions ?? [];
  const start = instructorState?.start;
  const pause = instructorState?.pause;
  const resume = instructorState?.resume;
  const executions = instructorState?.teamExecutions ?? [];
  const statuses = [
    ['Start', start], ['Pause', pause], ['Resume', resume],
  ] as const;
  return <section className="card ms-workflow-panel" aria-labelledby="workflow-title" data-testid="session-workflow">
    <header><p className="eyebrow">SIMULATION PROGRESS</p><h2 id="workflow-title">{workflow.phase} · Round {workflow.roundNumber}</h2><p>Session status: <strong>{workflow.status}</strong></p></header>
    <dl className="session-facts">
      <div><dt>Your role</dt><dd>{instructor ? 'Instructor' : role || 'Not assigned'}</dd></div>
      <div><dt>Your team</dt><dd>{teamId ?? 'Not assigned'}</dd></div>
      {participant && <>
        <div><dt>Launch readiness</dt><dd>{participant.lobbyReady ? 'Ready before launch' : 'Not ready before launch'}</dd></div>
        <div><dt>Current-round readiness</dt><dd>{!participant.roundReadinessRequired || !participant.roundReadinessAccepted ? 'Not required in this phase' : participant.currentRoundReady === null ? 'Not recorded' : participant.currentRoundReady ? 'Ready' : 'Not ready'}</dd></div>
        <div><dt>Required work</dt><dd>{participant.hasSubmittedCurrentPhase ? 'Submitted for this phase' : participant.mustSubmitBeforeReady ? 'Submission required before readiness' : 'No current-phase submission recorded'}</dd></div>
        {participant.requiresCurrentConfirmation && <div><dt>Quotation confirmation</dt><dd>{participant.hasCurrentConfirmation ? 'Confirmed' : 'Confirmation required'}</dd></div>}
      </>}
      {instructor && <>
        <div><dt>Participants ready</dt><dd>{workflow.progress.readyParticipants ?? 0} / {workflow.progress.activeParticipants ?? 0}</dd></div>
        <div><dt>Teams executed</dt><dd>{workflow.progress.executedTeams ?? 0} / {workflow.progress.teams ?? 0}</dd></div>
      </>}
    </dl>
    <h3>Stages recorded this round</h3>
    {phases.length ? <ol className="ms-stage-rail">{phases.map((phase, index) => <li className={phase === workflow.phase ? 'is-current' : 'is-complete'} key={`${phase}-${index}`}>{phase}{phase === workflow.phase ? ' — current' : ' — completed'}</li>)}</ol> : <p>No earlier phase transition is recorded for this round.</p>}
    <p className="muted">The scenario controls which phases can follow. Only the current server-reported transitions are shown; no universal phase sequence is assumed.</p>
    <h3>Next permitted action</h3>
    <p>{instructor ? (workflow.progress.isTerminal ? 'This session is complete.' : transitions.some(t => t.permission.canInvoke) || start?.canInvoke || pause?.canInvoke || resume?.canInvoke ? 'Use an available instructor control below.' : 'No instructor action is currently permitted.') : nextStudentAction(workflow, actions)}</p>
    {!instructor && participant && (participant.changeLobbyReadiness.canInvoke
      ? <button type="button" disabled={pending} onClick={() => props.onLobbyReady?.(!participant.lobbyReady)}>{pending ? 'Updating…' : participant.lobbyReady ? 'Mark not ready for launch' : 'Mark ready for launch'}</button>
      : <PermissionNote title="Launch readiness unavailable" permission={participant.changeLobbyReadiness}/>)}
    {!instructor && props.allowStudentRoundReadiness !== false && participant && participant.roundReadinessRequired && participant.roundReadinessAccepted && (participant.currentRoundReady
      ? <>{participant.setNotReady.canInvoke && <button type="button" className="secondary" disabled={pending} onClick={() => props.onRoundReady?.(false)}>Change to not ready</button>}{!participant.setNotReady.canInvoke && <p role="status">You are ready for this phase. The instructor controls what happens next.</p>}</>
      : participant.setReady.canInvoke && !participant.mustSubmitBeforeReady
        ? <button type="button" disabled={pending} onClick={() => props.onRoundReady?.(true)}>{pending ? 'Recording readiness…' : 'Mark this phase ready'}</button>
        : participant.mustSubmitBeforeReady ? <p role="status">Submit the required action and confirm any required quotation before marking this phase ready.</p> : <PermissionNote title="Round readiness unavailable" permission={participant.setReady}/>)}
    {!instructor && props.allowStudentRoundReadiness !== false && participant && !participant.roundReadinessRequired && <p role="status">Round readiness is not required during {workflow.phase}. Your launch readiness is separate.</p>}
    {!instructor && <p role="status">{nextStudentAction(workflow, actions)}</p>}
    {instructor && <>
      <h3>Instructor controls</h3>
      {statuses.map(([label, permission]) => permission?.canInvoke && <button className="ms-primary-action" key={label} type="button" disabled={pending} onClick={() => props.onCommand?.(label.toLowerCase() as 'start' | 'pause' | 'resume')}>{pending ? 'Updating…' : label}</button>)}
      {statuses.map(([label, permission]) => permission && !permission.canInvoke && <PermissionNote key={label} title={`${label} unavailable`} permission={permission}/>)}
      <h3>Scenario-reported next transitions</h3>
      {!transitions.length && <p>No further phase transitions are reported.</p>}
      {transitions.map(transition => <article key={`${transition.targetPhase}:${transition.command}`}>
        <p>{transition.command === 'execute-round' ? `Execute team markets before entering ${transition.targetPhase}.` : `Next phase: ${transition.targetPhase}${transition.advancesRound ? ' (advances the round)' : ''}.`}</p>
        {transition.command === 'advance-phase' && transition.permission.canInvoke && <button className="ms-primary-action" type="button" disabled={pending} onClick={() => props.onAdvance?.(transition.targetPhase)}>{pending ? 'Advancing…' : `Advance to ${transition.targetPhase}`}</button>}
        {transition.command === 'advance-phase' && !transition.permission.canInvoke && <PermissionNote title="Transition unavailable" permission={transition.permission}/>}
        {transition.command === 'execute-round' && executions.map(item => item.executed
          ? <p key={item.teamId}>Team {item.teamId}: already executed.</p>
          : item.execute.canInvoke
            ? <button className="ms-primary-action" key={item.teamId} type="button" disabled={pending} onClick={() => props.onExecute?.(item.teamId)}>{pending ? 'Executing…' : `Execute team ${item.teamId}`}</button>
            : <PermissionNote key={item.teamId} title={`Team ${item.teamId} execution unavailable`} permission={item.execute}/>)}
      </article>)}
    </>}
    {props.commandError !== undefined && <ErrorState error={props.commandError} retry={props.onRetry}/>}
  </section>;
}
