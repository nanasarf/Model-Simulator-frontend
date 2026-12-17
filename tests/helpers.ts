import { vi } from 'vitest';
import type { IssuedTokens } from '../src/types/auth';
import type { TokenVault } from '../src/lib/auth/session';
export const userId = '11111111-1111-1111-1111-111111111111';
export const sessionId = '22222222-2222-2222-2222-222222222222';
export function tokens(role = 'Student', suffix = 'first', expires = Date.now() + 600_000): IssuedTokens {
  const claims = { sub: userId, 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': role, jti: suffix };
  return { accessToken: `header.${btoa(JSON.stringify(claims))}.signature`, refreshToken: suffix, accessTokenExpiresAt: new Date(expires).toISOString() };
}
export function vault(initial: IssuedTokens | null = null): TokenVault { let value = initial; return { read: () => value, write: v => { value = v; }, clear: vi.fn(() => { value = null; }) }; }
export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
export const recovery = { sessionId, status: 'Running', phase: 'Decision', roundNumber: 2, teamId: '33333333-3333-3333-3333-333333333333', roleCodes: ['BUYER'], gameplay: null, visibleState: null, version: 12, participants: [{ userId, teamId: '33333333-3333-3333-3333-333333333333', isReady: true, roles: ['BUYER'] }] };
export const workflowFixture = (view: 'student'|'instructor'='student',status='Running',phase='Decision') => ({protocolVersion:1,sessionId,status,roundNumber:1,phase,version:1,gameplay:null,nextTransitions:[],participant:view==='student'?{lobbyReady:true,changeLobbyReadiness:{canInvoke:false,blockers:[{code:'session.frozen',message:'Frozen'}]},roundReadinessRequired:false,roundReadinessAccepted:false,currentRoundReady:null,hasSubmittedCurrentPhase:false,requiresCurrentConfirmation:false,hasCurrentConfirmation:false,mustSubmitBeforeReady:false,setReady:{canInvoke:false,blockers:[]},setNotReady:{canInvoke:false,blockers:[]}}:null,instructor:view==='instructor'?{start:{canInvoke:false,blockers:[]},pause:{canInvoke:false,blockers:[]},resume:{canInvoke:false,blockers:[]},teamExecutions:[]}:null,progress:{isTerminal:false,activeParticipants:1,readyParticipants:1,teams:1,executedTeams:0}});

/** Default Identity session fixture; dedicated security tests override /me explicitly. */
export const sessionTransport = (transport: typeof fetch): typeof fetch => async (input, init) => {
  if (String(input).endsWith('/auth/me')) {
    const token = new Headers(init?.headers).get('Authorization')!.slice(7);
    const c = JSON.parse(atob(token.split('.')[1]));
    const raw = c['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
    return json({ id: c.sub, platformRoles: (Array.isArray(raw) ? raw : [raw]).filter(r => ['Student','Instructor','PlatformAdministrator'].includes(r)) });
  }
  if(String(input).includes('/workflow')){
    const token=new Headers(init?.headers).get('Authorization')?.slice(7);const claims=token?JSON.parse(atob(token.split('.')[1])):{};const raw=claims['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
    const view=(Array.isArray(raw)?raw: [raw]).includes('Instructor')?'instructor':'student';
    try{return await transport(input,init);}catch{return json(workflowFixture(view));}
  }
  return transport(input, init);
};
