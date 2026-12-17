import type { ApiClient } from '../../lib/api/client';
import type { IdResult, NamedCourseRequest, NameRequest, UserRequest } from '../../types/platform';
import type { SessionLobbyView } from '../../types/classrooms';
import type { ClassroomDetail, ClassroomPage, ClassroomRosterEntry, ClassroomJoinRequest, ClassroomSession, SessionPage, SessionSetup, SessionSetupResponse, StudentSessionSummary, MyClassroomJoinRequest, MyClassroom } from '../../types/classrooms';
import type { ClassroomClosureImpact, ClassroomClosureReceipt, CloseClassroomRequest } from '../../types/session-workflow-v1';
/** Authenticated classroom/session workflow; the backend owns admission and role rules. */
export const courseService = (api: ApiClient) => ({
  create: (body: NamedCourseRequest) => api.json<IdResult>('/api/v1/courses', { method: 'POST', body }),
  createClassroom: (courseId: string, body: NameRequest) => api.json<IdResult>(`/api/v1/courses/${encodeURIComponent(courseId)}/classrooms`, { method: 'POST', body }),
  createDefinition: (name: string) => api.json<IdResult>('/api/v1/simulation-definitions', { method: 'POST', body: { name } }),
  enroll: (classroomId: string, body: UserRequest) => api.json<void>(`/api/v1/classrooms/${encodeURIComponent(classroomId)}/enrollments`, { method: 'POST', body }),
  classrooms: (page = 1, pageSize = 25, signal?: AbortSignal) => api.json<ClassroomPage>(`/api/v1/classrooms?page=${page}&pageSize=${pageSize}`, { signal }),
  classroom: (id: string, signal?: AbortSignal) => api.json<ClassroomDetail>(`/api/v1/classrooms/${encodeURIComponent(id)}`, { signal }),
  deleteClassroom: (id: string) => api.json<void>(`/api/v1/classrooms/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  classroomClosureImpact: (id: string, signal?: AbortSignal) => api.json<ClassroomClosureImpact>(`/api/v1/classrooms/${encodeURIComponent(id)}/closure-impact`, { signal }),
  closeClassroom: (id: string, body: CloseClassroomRequest, idempotencyKey: string) => api.json<ClassroomClosureReceipt>(`/api/v1/classrooms/${encodeURIComponent(id)}/closure`, { method: 'POST', body, idempotencyKey }),
  classroomClosureReceipt: (id: string, signal?: AbortSignal) => api.json<ClassroomClosureReceipt>(`/api/v1/classrooms/${encodeURIComponent(id)}/closure`, { signal }),
  roster: (id: string, signal?: AbortSignal) => api.json<ClassroomRosterEntry[]>(`/api/v1/classrooms/${encodeURIComponent(id)}/roster`, { signal }),
  rotateClassroomJoinCode: (id: string) => api.json<{ classroomId: string; joinCode: string; active: boolean }>(`/api/v1/classrooms/${encodeURIComponent(id)}/join-code/rotate`, { method: 'POST', body: {} }),
  classroomJoinCode: (id: string, signal?: AbortSignal) => api.json<{ classroomId: string; joinCode: string; active: boolean }>(`/api/v1/classrooms/${encodeURIComponent(id)}/join-code`, { signal }),
  joinRequests: (id: string, signal?: AbortSignal) => api.json<ClassroomJoinRequest[]>(`/api/v1/classrooms/${encodeURIComponent(id)}/join-requests`, { signal }),
  requestClassroomJoin: (code: string) => api.json<{ requestId?: string; status: string; classroomId: string }>('/api/v1/classroom-join-requests', { method: 'POST', body: { code } }),
  myClassroomJoinRequests: (signal?: AbortSignal) => api.json<MyClassroomJoinRequest[]>('/api/v1/classroom-join-requests/mine', { signal }),
  myClassrooms: (signal?: AbortSignal) => api.json<MyClassroom[]>('/api/v1/me/classrooms', { signal }),
  approveJoin: (classroomId: string, requestId: string) => api.json<void>(`/api/v1/classrooms/${encodeURIComponent(classroomId)}/join-requests/${encodeURIComponent(requestId)}/approve`, { method: 'POST' }),
  rejectJoin: (classroomId: string, requestId: string) => api.json<void>(`/api/v1/classrooms/${encodeURIComponent(classroomId)}/join-requests/${encodeURIComponent(requestId)}/reject`, { method: 'POST' }),
  sessions: (params: { page?: number; pageSize?: number; classroomId?: string; status?: string; modelIdentifier?: string } = {}, signal?: AbortSignal) => { const q = new URLSearchParams({ page: String(params.page ?? 1), pageSize: String(params.pageSize ?? 25) }); if (params.classroomId) q.set('classroomId', params.classroomId); if (params.status) q.set('status', params.status); if (params.modelIdentifier) q.set('modelIdentifier', params.modelIdentifier); return api.json<SessionPage>(`/api/v1/sessions?${q}`, { signal }); },
  classroomSessions: (classroomId: string, signal?: AbortSignal) => api.json<ClassroomSession[]>(`/api/v1/classrooms/${encodeURIComponent(classroomId)}/sessions`, { signal }),
  joinOpenSession: (sessionId: string) => api.json<unknown>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/join`, { method: 'POST', body: {} }),
  lobby: (sessionId:string,signal?:AbortSignal)=>api.json<SessionLobbyView>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/lobby`,{signal}),
  selectTeam: (sessionId:string,teamId:string)=>api.json<SessionLobbyView>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/participants/me/team`,{method:'PUT',body:{teamId}}),
  selectRole: (sessionId:string,roleCode:string)=>api.json<SessionLobbyView>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/participants/me/role`,{method:'PUT',body:{roleCode}}),
  setSessionOpen: (sessionId:string,open:boolean)=>api.json<void>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/${open?'open':'close'}`,{method:'POST'}),
  mySessions: (signal?: AbortSignal) => api.json<StudentSessionSummary[]>('/api/v1/me/sessions', { signal }),
  setup: async (id: string, signal?: AbortSignal) => {
    const value = await api.json<SessionSetupResponse>(`/api/v1/sessions/${encodeURIComponent(id)}/setup`, { signal });
    return {
      ...value,
      teams: (value.teams ?? []).map(t => ({ ...t, members: t.members ?? [] })),
      participants: value.participants ?? [],
      availableRoles: (value.availableRoles ?? []).map(r => ({ ...r, capabilities: r.capabilities ?? [] })),
      roleAssignments: (value.roleAssignments ?? []).map(r => ({ ...r, effectiveCapabilities: r.effectiveCapabilities ?? [] })),
      readiness: { ...(value.readiness ?? { isReady: false }), blockers: value.readiness?.blockers ?? [] },
    };
  },
  createSession: (classroomId: string, body: { scenarioVersionId: string; seed: number }, idempotencyKey?: string) => api.json<IdResult>(`/api/v1/classrooms/${encodeURIComponent(classroomId)}/sessions`, { method: 'POST', body, idempotencyKey }),
  createTeam: (sessionId: string, name: string) => api.json<IdResult>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/teams`, { method: 'POST', body: { name } }),
  addMember: (sessionId: string, teamId: string, userId: string) => api.json<void>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/teams/${encodeURIComponent(teamId)}/members`, { method: 'POST', body: { userId } }),
  assignRole: (sessionId: string, body: { teamId: string; userId: string; roleCode: string }) => api.json<IdResult>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/role-assignments`, { method: 'POST', body }),
  renameTeam: (sessionId: string, teamId: string, body: { name: string; expectedVersion: number }, idempotencyKey?: string) => api.json<void>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/teams/${encodeURIComponent(teamId)}/rename`, { method: 'POST', body, idempotencyKey }),
  deleteTeam: (sessionId: string, teamId: string, expectedVersion: number, idempotencyKey?: string) => api.json<void>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/teams/${encodeURIComponent(teamId)}/delete`, { method: 'POST', body: { expectedVersion }, idempotencyKey }),
  removeMember: (sessionId: string, teamId: string, userId: string, expectedVersion: number, idempotencyKey?: string) => api.json<void>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/teams/${encodeURIComponent(teamId)}/members/${encodeURIComponent(userId)}/remove`, { method: 'POST', body: { expectedVersion }, idempotencyKey }),
  moveMember: (sessionId: string, userId: string, targetTeamId: string, expectedVersion: number, idempotencyKey?: string) => api.json<void>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/participants/${encodeURIComponent(userId)}/move`, { method: 'POST', body: { targetTeamId, expectedVersion }, idempotencyKey }),
  unassignRole: (sessionId: string, assignmentId: string, expectedVersion: number, idempotencyKey?: string) => api.json<void>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/role-assignments/${encodeURIComponent(assignmentId)}/unassign`, { method: 'POST', body: { expectedVersion }, idempotencyKey }),
  startSession: (sessionId: string) => api.json<void>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/commands/start`, { method: 'POST' }),
});
