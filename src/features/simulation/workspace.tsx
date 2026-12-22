import { Link } from 'react-router-dom';
import '../world/world.css';
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth, useRuntime } from '../../app/runtime';
import { ConnectionLabel, useConnectionStatus, useWorkspaceMode } from '../../app/shell';
import { LoadingState, ErrorState, BackgroundStatus } from '../../components/states';
import { sessionService } from '../sessions/service';
import { isSessionId } from '../sessions/open-session';
import { invalidateSession, keys } from '../../lib/api/query';
import { createConnection, SessionConnection, type ConnectionStatus } from '../../lib/signalr/session-connection';
import { sessionExpired } from '../../lib/api/client';
import { recoverContext, SessionProvider } from './context';
import type { JsonValue } from '../../types/platform';
import { isInstructor } from '../../lib/permissions';
import { resolveModelUI } from './registry';
import { ApiProblem } from '../../lib/errors/problem';
import { SessionSelection } from '../student/session-selection';
import { PairedQuotationWorkspace } from '../competitive-market/PairedQuotationWorkspace';
import { marketUI } from '../competitive-market/adapter';
import { MarketInstructorProgression } from '../competitive-market/MarketInstructorProgression';
import { classifySessionGameplay } from './gameplay-routing';
import { SessionWorkflowPanel } from './SessionWorkflowPanel';
export function SimulationWorkspace() {
  const { sessionId = '' } = useParams();
  return isSessionId(sessionId) ? <ActiveSession key={sessionId} id={sessionId}/> : <section className="state"><h1>Invalid session ID</h1><p>Use the complete session ID provided by your instructor.</p></section>;
}
function ActiveSession({ id }: { id: string }) {
  const { api, auth, queries } = useRuntime(); const { user } = useAuth(); const uid = user!.id; const navigate = useNavigate();
  const platformWorkspace = useWorkspaceMode(); const instructorRuntime = platformWorkspace === 'Instructor' && isInstructor(user); const view = instructorRuntime ? 'instructor' : 'student';
  const setShellStatus = useConnectionStatus(); const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [connectionError, setConnectionError] = useState<unknown>(); const [attempt, setAttempt] = useState(0); const [eventFilter, setEventFilter] = useState('All');
  const service = sessionService(api);
  const state = useQuery({ queryKey: [...keys.state(uid, id), view], queryFn: ({ signal }) => service.state(id, signal, view) });
  const workflow = useQuery({ queryKey: keys.workflow(uid, id, view), queryFn: ({signal}) => service.workflow(id, view, signal), enabled: !!state.data, refetchOnWindowFocus: true, refetchOnReconnect: true });
  const history = useQuery({ queryKey: [...keys.history(uid, id), view], queryFn: ({ signal }) => service.history(id, signal, view), enabled: !!state.data });
  const refreshAuthoritative = async () => { await Promise.all([state.refetch(), workflow.refetch()]); };
  const command = useMutation({ mutationFn: (name: 'start'|'pause'|'resume') => service.command(id, name), onSuccess: refreshAuthoritative, onError: refreshAuthoritative });
  const advance = useMutation({ mutationFn: (targetPhase: string) => service.advancePhase(id, { targetPhase }), onSuccess: refreshAuthoritative, onError: refreshAuthoritative });
  const execute = useMutation({ mutationFn: (teamId: string) => service.executeRound(id, { teamId, executionId: crypto.randomUUID() }), onSuccess: refreshAuthoritative, onError: refreshAuthoritative });
  const participantReady = useMutation({ mutationFn: (ready: boolean) => service.participantReadiness(id, { ready }), onSuccess: refreshAuthoritative, onError: refreshAuthoritative });
  const roundReady = useMutation({ mutationFn: (ready: boolean) => service.roundReadiness(id, { ready }), onSuccess: refreshAuthoritative, onError: refreshAuthoritative });
  const hasState = !!state.data;
  const eventTypes = useMemo(() => ['All', ...Array.from(new Set((history.data ?? []).map(x => x.type)))], [history.data]);
  const filteredHistory = (history.data ?? []).filter(x => eventFilter === 'All' || x.type === eventFilter);
  useEffect(() => {
    if (!hasState) return;
    let active = true;
    const update = (value: ConnectionStatus) => { if (active) { setStatus(value); setShellStatus(value); } };
    const recover = async () => {
      await queries.invalidateQueries({ queryKey: ['user', uid, 'session', id], refetchType: 'none' });
      await queries.fetchQuery({ queryKey: [...keys.state(uid, id), view], queryFn: ({ signal }) => service.state(id, signal, view) });
      await queries.fetchQuery({ queryKey: [...keys.history(uid, id), view], queryFn: ({ signal }) => service.history(id, signal, view) });
      await queries.invalidateQueries({queryKey:['user',uid,'session',id,'academic-workspace']});
      await queries.invalidateQueries({queryKey:keys.workflow(uid,id,view)});
      if (active) setConnectionError(undefined);
    };
    const connection = new SessionConnection(createConnection(api.origin, async () => {
      const token = await auth.getAccessToken(); if (!token) throw sessionExpired(); return token;
    }), id, () => invalidateSession(queries, uid, id), recover, update, error => { if (active) setConnectionError(error); }, () => {
      void queries.removeQueries({queryKey:['user',uid,'session',id]});
      void queries.invalidateQueries({queryKey:['user',uid,'my-sessions']});
      void queries.invalidateQueries({queryKey:['user',uid,'my-classrooms']});
      navigate(instructorRuntime?'/instructor/classrooms':'/student',{replace:true,state:{sessionAccessRevoked:true}});
    });
    void connection.start();
    const onVisible = () => { if (document.visibilityState === 'visible') void recover().catch(error => { if (active) setConnectionError(error); }); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { active = false; document.removeEventListener('visibilitychange', onVisible); setShellStatus(null); void connection.dispose().catch(() => {}); };
  // Service is stateless; the connection lifetime follows user/session, not query revisions.
  }, [api, auth, queries, uid, id, hasState, attempt, setShellStatus, view]);
  if (state.isPending) return <LoadingState label="Recovering your session"/>;
  if (!instructorRuntime && state.isError && state.error instanceof ApiProblem && state.error.status === 404) {
    return <section className="card" role="status"><p className="eyebrow">Session unavailable</p><h1>We can’t open this session</h1><p>The session may have closed, your access may have changed, or this link may no longer be valid. Return to your sessions or ask your instructor for an active session link.</p><button type="button" onClick={() => navigate('/student', { replace: true })}>Return to Student Home</button></section>;
  }
  if (!state.data) return <ErrorState error={state.error} retry={() => void state.refetch()}/>;
  const context = recoverContext(state.data, uid);
  const gameplayRoute=classifySessionGameplay(state.data);
  const nativeExperience=gameplayRoute.kind==='native';
  const pairedVersion=gameplayRoute.kind==='paired-quotation'?gameplayRoute.version:null;
  const pairedExperience=pairedVersion!==null;
  const marketAcademic=!instructorRuntime&&!!context.participant&&!!context.teamId&&pairedExperience;
  const unsupportedGameplay=gameplayRoute.kind==='unsupported'||gameplayRoute.kind==='metadata-unavailable';
  const waitingForLaunch = !instructorRuntime && (!context.teamId || !context.roleCodes.length || ['draft', 'setup', 'lobby', 'created', 'ready'].includes(context.status.toLowerCase()));
  const workflowPending=command.isPending||advance.isPending||execute.isPending||participantReady.isPending||roundReady.isPending;
  return <SessionProvider value={context}><div className="ms-session-layout" data-testid="simulation-session-layout"><header className="ms-session-heading"><div><p className="ms-breadcrumb"><Link to={instructorRuntime?'/instructor/classrooms':'/student/classrooms'}>Classrooms</Link> / Simulation</p><p className="eyebrow">{instructorRuntime?'INSTRUCTOR CONTROL ROOM':'ACADEMIC WORKSPACE'}</p><h1>Simulation session</h1><p>{context.modelIdentifier} · {context.modelVersion} · {context.status} · {context.phase} · Round {context.roundNumber}</p><p>Role: {instructorRuntime?'Instructor':context.roleCodes.join(', ')||'Not assigned'} · Team: {context.teamId??'Not assigned'}</p></div><div className="ms-session-actions"><ConnectionLabel status={status}/><BackgroundStatus active={state.isFetching}/>{instructorRuntime?<Link className="button-link secondary" to={`/instructor/sessions/${id}/setup#roles`}>Session setup</Link>:<Link className="button-link secondary" to={`/student/sessions/${id}/world`}>Enter Honeyville (optional)</Link>}</div></header>
    {state.isError && <ErrorState error={state.error} retry={() => void state.refetch()}/>}
    {status !== 'connected' && <section className="notice" role="status"><h2>{status === 'reconnecting' ? 'Restoring live updates' : 'Live updates disconnected'}</h2><p>This indicator refers to classroom/session live updates, not multiplayer presence or proof of academic HTTP failure. Your session is preserved on the server. Use academic status refresh to recover current decision eligibility.</p>{status === 'disconnected' && <button className="secondary" onClick={() => setAttempt(x => x + 1)}>Reconnect</button>}</section>}
    {connectionError !== undefined && <ErrorState error={connectionError}/>}
    {instructorRuntime&&pairedVersion!==null&&<MarketInstructorProgression key={`${id}:${pairedVersion}`} sessionId={id} period={context.roundNumber} phase={context.phase} status={context.status} gameplayVersion={pairedVersion}/>}
    <SessionWorkflowPanel workflow={workflow.data} loading={workflow.isPending} error={workflow.error} instructor={instructorRuntime} history={history.data} actions={context.availableActions} role={context.roleCodes.join(', ')} teamId={context.teamId} pending={workflowPending} allowStudentRoundReadiness={!pairedExperience} commandError={command.error ?? advance.error ?? execute.error ?? participantReady.error ?? roundReady.error ?? undefined} onCommand={name=>command.mutate(name)} onAdvance={phase=>advance.mutate(phase)} onExecute={teamId=>execute.mutate(teamId)} onLobbyReady={ready=>participantReady.mutate(ready)} onRoundReady={ready=>roundReady.mutate(ready)} onRetry={()=>{void workflow.refetch();void state.refetch();}} />
    {waitingForLaunch&&!instructorRuntime&&<section className="card"><h2>Session setup</h2><p>{!context.teamId?'Choose a team below or ask your instructor to assign one.':!context.roleCodes.length?'Choose a role below or ask your instructor to assign one.':'Wait for your instructor to start the simulation.'}</p></section>}
    {waitingForLaunch&&context.participant&&<SessionSelection sessionId={id}/>}
    {unsupportedGameplay&&<section className="card" role="status"><h2>{gameplayRoute.kind==='metadata-unavailable'?'Gameplay metadata unavailable':'Gameplay policy not supported'}</h2><p>{gameplayRoute.kind==='metadata-unavailable'?'This session response does not include the authoritative frozen gameplay binding. Refresh the session or contact your instructor; the client will not guess which economic interface applies.':`This session uses ${gameplayRoute.identifier} version ${gameplayRoute.version}, which this client cannot open. Generic session status remains available, but policy-specific actions are disabled.`}</p>{gameplayRoute.kind==='unsupported'&&<p>Policy: <code>{gameplayRoute.identifier} · version {gameplayRoute.version}</code></p>}</section>}
    {marketAcademic&&<section id="academic-workspace" className="academic-lab"><PairedQuotationWorkspace key={`${id}:${context.teamId}`} sessionId={id} teamId={context.teamId!} gameplay={state.data.gameplay} readiness={workflow.data?.participant?{ready:workflow.data.participant.currentRoundReady,required:workflow.data.participant.roundReadinessRequired&&workflow.data.participant.roundReadinessAccepted,canSetReady:workflow.data.participant.setReady.canInvoke,blockers:workflow.data.participant.setReady.blockers.map(blocker=>blocker.message??blocker.code)}:undefined} legacy={<>{context.availableActions.length>0&&<ActionPanel context={context} service={service} sessionId={id} onSubmitted={refreshAuthoritative}/>}<marketUI.Workspace projection={context.visibleState as never}/></>}/></section>}
    {instructorRuntime&&!unsupportedGameplay && <section className="card"><h2>Instructor setup</h2><p>Lifecycle controls and permitted phase transitions are shown in Simulation Progress above. Role assignment and team setup remain available from session setup.</p></section>}
    {nativeExperience&&!instructorRuntime&&!marketAcademic&&!!context.participant && <ActionPanel context={context} service={service} sessionId={id} onSubmitted={refreshAuthoritative}/>}
    {nativeExperience&&(() => { const ui = resolveModelUI(context.modelIdentifier, context.modelVersion); return ui ? <ui.Workspace projection={context.visibleState as never} /> : <section className="card"><h2>{context.modelIdentifier}:{context.modelVersion}</h2><p className="notice">This simulation model is not available in this client.</p><p className="muted">Model-specific gameplay controls will appear when this model adapter is registered.</p></section>; })()}
    <section className="recovery-note"><h2>Event history</h2><p>Session revision {context.version}. Events are filtered from the authorized server history.</p>{history.isPending ? <p role="status">Recovering history…</p> : history.isError ? <ErrorState error={history.error} retry={() => void history.refetch()}/> : <><label htmlFor="history-filter">Event type</label><select id="history-filter" value={eventFilter} onChange={e => setEventFilter(e.target.value)}>{eventTypes.map(type => <option key={type}>{type}</option>)}</select><p>{filteredHistory.length} authorized event{filteredHistory.length === 1 ? '' : 's'} shown.</p><ul>{filteredHistory.slice(0, 20).map(event => <li key={`${event.sequence}-${event.occurredAt}`}><strong>{event.type}</strong> · round {event.roundNumber} · {new Date(event.occurredAt).toLocaleString()}</li>)}</ul></>}</section>
  </div></SessionProvider>;
}

function ActionPanel({ context, service, sessionId, onSubmitted }: { context: ReturnType<typeof recoverContext>; service: ReturnType<typeof sessionService>; sessionId: string; onSubmitted: () => void }) {
  const available = context.availableActions.filter(x => x.availablePhases.includes(context.phase));
  const [selected, setSelected] = useState(''); const [payload, setPayload] = useState('{}'); const [error, setError] = useState<unknown>(); const [sending, setSending] = useState(false);
  useEffect(()=>{if(!available.some(x=>x.code===selected))setSelected(available[0]?.code??'');},[context.phase,context.availableActions,selected]);
  const action = available.find(x => x.code === selected); const assignment = context.roleAssignments[0];
  async function submit() { if (!action || !assignment || !context.teamId) return; setSending(true); setError(undefined); try { const parsed = JSON.parse(payload) as JsonValue; await service.submitAction(sessionId, { teamId: context.teamId, roleAssignmentId: assignment.assignmentId, actionCode: action.code, payload: parsed }, crypto.randomUUID()); onSubmitted(); } catch (e) { setError(e); } finally { setSending(false); } }
  if(!assignment||!context.teamId)return <section className="card"><h2>Available actions</h2><p role="status">An assigned team and simulation role are required before this session can accept an action.</p></section>;
  if(!available.length)return <section className="card"><h2>Available actions</h2><p role="status">No native model action is available during {context.phase}. Wait for your instructor to advance the simulation.</p></section>;
  return <section className="card"><h2>Available actions</h2><p className="muted">Actions are authorized by the frozen session manifest and current phase.</p><label htmlFor="action-code">Action</label><select id="action-code" value={selected} onChange={e => setSelected(e.target.value)}>{available.map(x => <option key={x.code} value={x.code}>{x.code}</option>)}</select><label htmlFor="action-payload">Payload (JSON)</label><textarea id="action-payload" value={payload} onChange={e => setPayload(e.target.value)} rows={4}/><button disabled={sending || !action || !assignment} onClick={() => void submit()}>{sending ? 'Submitting…' : 'Submit action'}</button>{error !== undefined ? <ErrorState error={error}/> : null}<h3>Current-round submissions</h3><p>{context.currentRoundSubmissions.length} authorized submission{context.currentRoundSubmissions.length === 1 ? '' : 's'} recovered.</p></section>;
}
