import { api, download } from './client'
import type {
  Athlete,
  AudioInfo,
  AthleteRequest,
  ChoreographyRequest,
  LockStatus,
  LoginResponse,
  Member,
  Movement,
  PieceRequest,
  Project,
  ProjectDocument,
  ProjectSettings,
  Role,
  SmtpSettings,
  AppSettings,
  AppSettingsValues,
  SmtpSettingsRequest,
  Snapshot,
  SystemInfo,
  User,
  License,
  LicenseRequest,
  LicenseSettings,
  AccessOverview,
  AccessRequest,
  AdminProject,
  MemberRole,
  Plan,
  Invitation,
  InvitationPreview,
} from './types'

const p = (projectId: string) => `/projects/${projectId}`

export const systemApi = {
  info: (signal?: AbortSignal) => api<SystemInfo>('/system/info', { signal }),
}

export const authApi = {
  login: (email: string, password: string) =>
    api<LoginResponse>('/auth/login', { method: 'POST', body: { email, password } }),
  me: () => api<User>('/auth/me'),
  onboardingSeen: () => api<void>('/auth/onboarding-seen', { method: 'POST' }),
  logout: () => api<void>('/auth/logout', { method: 'POST' }),
  changePassword: (currentPassword: string, newPassword: string) =>
    api<void>('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
  requestReset: (email: string) =>
    api<void>('/auth/password-reset/request', { method: 'POST', body: { email } }),
  confirmReset: (token: string, newPassword: string) =>
    api<void>('/auth/password-reset/confirm', { method: 'POST', body: { token, newPassword } }),
  register: (body: RegisterRequest) => api<void>('/auth/register', { method: 'POST', body }),
  resendVerification: (email: string, next: string | null) =>
    api<void>('/auth/verify-email/resend', { method: 'POST', body: { email, next } }),
  verifyEmail: (token: string) =>
    api<void>('/auth/verify-email', { method: 'POST', body: { token } }),
  deleteAccount: (password: string) =>
    api<void>('/auth/delete-account', { method: 'POST', body: { password } }),
}

export interface RegisterRequest {
  email: string
  fullName: string
  password: string
  acceptTerms: boolean
  ageConfirmed: boolean
  termsVersion: string
  next: string | null
}

export interface UserCreate {
  email: string
  fullName: string
  role: Role
  password: string
}

export interface UserUpdate {
  email: string
  fullName: string
  role: Role
  enabled: boolean
}

export const adminApi = {
  users: () => api<User[]>('/admin/users'),
  createUser: (body: UserCreate) => api<User>('/admin/users', { method: 'POST', body }),
  updateUser: (id: string, body: UserUpdate) =>
    api<User>(`/admin/users/${id}`, { method: 'PUT', body }),
  setPassword: (id: string, password: string) =>
    api<void>(`/admin/users/${id}/password`, { method: 'PUT', body: { password } }),
  deleteUser: (id: string) => api<void>(`/admin/users/${id}`, { method: 'DELETE' }),
  settings: () => api<AppSettings>('/admin/settings'),
  saveSettings: (body: AppSettingsValues) =>
    api<AppSettings>('/admin/settings', { method: 'PUT', body }),
  smtp: () => api<SmtpSettings>('/admin/smtp'),
  saveSmtp: (body: SmtpSettingsRequest) =>
    api<SmtpSettings>('/admin/smtp', { method: 'PUT', body }),
  testSmtp: (to: string) => api<void>('/admin/smtp/test', { method: 'POST', body: { to } }),
  licenses: (activeOnly: boolean) =>
    api<License[]>(`/admin/licenses${activeOnly ? '?activeOnly=true' : ''}`),
  licenseSettings: () => api<LicenseSettings>('/admin/licenses/settings'),
  createLicense: (userId: string, body: LicenseRequest) =>
    api<License>('/admin/licenses', { method: 'POST', body: { userId, ...body } }),
  updateLicense: (id: string, body: LicenseRequest) =>
    api<License>(`/admin/licenses/${id}`, { method: 'PUT', body }),
  revokeLicense: (id: string) => api<License>(`/admin/licenses/${id}/revoke`, { method: 'POST' }),
  projects: () => api<AdminProject[]>('/admin/projects'),
  requestAccess: (projectId: string, reason: string) =>
    api<AccessRequest>(`/admin/projects/${projectId}/access-requests`, {
      method: 'POST',
      body: { reason },
    }),
  withdrawAccess: (requestId: string) =>
    api<void>(`/admin/access-requests/${requestId}`, { method: 'DELETE' }),
}

export const invitationApi = {
  preview: (code: string) => api<InvitationPreview>(`/invitations/${encodeURIComponent(code)}`),
  accept: (code: string) =>
    api<{ projectId: string }>(`/invitations/${encodeURIComponent(code)}/accept`, {
      method: 'POST',
    }),
}

export const projectApi = {
  list: () => api<Project[]>('/projects'),
  get: (id: string) => api<Project>(p(id)),
  create: (name: string, description: string | null) =>
    api<Project>('/projects', { method: 'POST', body: { name, description } }),
  update: (id: string, name: string, description: string | null) =>
    api<Project>(p(id), { method: 'PUT', body: { name, description } }),
  updateSettings: (id: string, settings: ProjectSettings) =>
    api<Project>(`${p(id)}/settings`, { method: 'PUT', body: { settings } }),
  remove: (id: string) => api<void>(p(id), { method: 'DELETE' }),
  plan: () => api<Plan>('/projects/plan'),
  startTrial: () => api<Plan>('/projects/plan/trial', { method: 'POST' }),
  setParked: (id: string, parked: boolean) =>
    api<Project>(`${p(id)}/parked`, { method: 'PUT', body: { parked } }),
  document: (id: string) => api<ProjectDocument>(`${p(id)}/document`),

  members: (id: string) => api<Member[]>(`${p(id)}/members`),
  addMember: (id: string, email: string, role: MemberRole) =>
    api<Member>(`${p(id)}/members`, { method: 'POST', body: { email, role } }),
  setMemberRole: (id: string, userId: string, role: MemberRole) =>
    api<void>(`${p(id)}/members/${userId}/role`, { method: 'PUT', body: { role } }),
  invitations: (id: string) => api<Invitation[]>(`${p(id)}/invitations`),
  createInvitation: (id: string, role: MemberRole, athleteId: string | null) =>
    api<{ invitation: Invitation; link: string }>(`${p(id)}/invitations`, {
      method: 'POST',
      body: { role, athleteId },
    }),
  revokeInvitation: (id: string, invitationId: string) =>
    api<void>(`${p(id)}/invitations/${invitationId}`, { method: 'DELETE' }),
  accessRequests: (id: string) => api<AccessOverview>(`${p(id)}/access-requests`),
  approveAccess: (id: string, requestId: string) =>
    api<void>(`${p(id)}/access-requests/${requestId}/approve`, { method: 'POST' }),
  denyAccess: (id: string, requestId: string) =>
    api<void>(`${p(id)}/access-requests/${requestId}/deny`, { method: 'POST' }),
  revokeAccess: (id: string, requestId: string) =>
    api<void>(`${p(id)}/access-requests/${requestId}`, { method: 'DELETE' }),
  removeMember: (id: string, userId: string) =>
    api<void>(`${p(id)}/members/${userId}`, { method: 'DELETE' }),
  mapAthlete: (id: string, userId: string, athleteId: string) =>
    api<void>(`${p(id)}/members/${userId}/athlete`, { method: 'PUT', body: { athleteId } }),
  unmapAthlete: (id: string, userId: string) =>
    api<void>(`${p(id)}/members/${userId}/athlete`, { method: 'DELETE' }),
  myAthlete: (id: string) => api<{ athleteId: string | null }>(`${p(id)}/my-athlete`),

  lockStatus: (id: string) => api<LockStatus>(`${p(id)}/lock`),
  acquireLock: (id: string) => api<LockStatus>(`${p(id)}/lock`, { method: 'POST' }),
  releaseLock: (id: string, options: { force?: boolean; keepalive?: boolean } = {}) =>
    api<void>(`${p(id)}/lock${options.force ? '?force=true' : ''}`, {
      method: 'DELETE',
      keepalive: options.keepalive,
    }),

  exportFile: (id: string) => download(`${p(id)}/export`),
  importAsNew: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api<Project>('/projects/import', { method: 'POST', form })
  },
  importReplace: (id: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api<Project>(`${p(id)}/import`, { method: 'POST', form })
  },

  snapshots: (id: string) => api<Snapshot[]>(`${p(id)}/snapshots`),
  createSnapshot: (id: string, name: string) =>
    api<Snapshot>(`${p(id)}/snapshots`, { method: 'POST', body: { name } }),
  restoreSnapshot: (id: string, snapshotId: string) =>
    api<Project>(`${p(id)}/snapshots/${snapshotId}/restore`, { method: 'POST' }),
  deleteSnapshot: (id: string, snapshotId: string) =>
    api<void>(`${p(id)}/snapshots/${snapshotId}`, { method: 'DELETE' }),
}

export const contentApi = {
  createAthlete: (id: string, body: AthleteRequest) =>
    api<Athlete>(`${p(id)}/athletes`, { method: 'POST', body }),
  updateAthlete: (id: string, athleteId: string, body: AthleteRequest) =>
    api<Athlete>(`${p(id)}/athletes/${athleteId}`, { method: 'PUT', body }),
  deleteAthlete: (id: string, athleteId: string) =>
    api<void>(`${p(id)}/athletes/${athleteId}`, { method: 'DELETE' }),

  createPiece: (id: string, body: PieceRequest) =>
    api<unknown>(`${p(id)}/pieces`, { method: 'POST', body }),
  updatePiece: (id: string, pieceId: string, body: PieceRequest) =>
    api<unknown>(`${p(id)}/pieces/${pieceId}`, { method: 'PUT', body }),
  deletePiece: (id: string, pieceId: string) =>
    api<void>(`${p(id)}/pieces/${pieceId}`, { method: 'DELETE' }),
  reorderPieces: (id: string, ids: string[]) =>
    api<unknown>(`${p(id)}/pieces/order`, { method: 'PUT', body: { ids } }),

  createChoreography: (id: string, pieceId: string, body: ChoreographyRequest) =>
    api<{ id: string }>(`${p(id)}/pieces/${pieceId}/choreographies`, { method: 'POST', body }),
  updateChoreography: (id: string, choreographyId: string, body: ChoreographyRequest) =>
    api<unknown>(`${p(id)}/choreographies/${choreographyId}`, { method: 'PUT', body }),
  setPieceDraft: (id: string, pieceId: string, draft: boolean) =>
    api<unknown>(`${p(id)}/pieces/${pieceId}/draft`, { method: 'PUT', body: { draft } }),
  setChoreographyDraft: (id: string, choreographyId: string, draft: boolean) =>
    api<unknown>(`${p(id)}/choreographies/${choreographyId}/draft`, {
      method: 'PUT',
      body: { draft },
    }),
  deleteChoreography: (id: string, choreographyId: string) =>
    api<void>(`${p(id)}/choreographies/${choreographyId}`, { method: 'DELETE' }),

  /** Audio of a piece (D73): upload replaces the previous file. */
  uploadAudio: (id: string, pieceId: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api<AudioInfo>(`${p(id)}/pieces/${pieceId}/audio`, { method: 'PUT', form })
  },
  deleteAudio: (id: string, pieceId: string) =>
    api<void>(`${p(id)}/pieces/${pieceId}/audio`, { method: 'DELETE' }),
  downloadAudio: (id: string, pieceId: string) => download(`${p(id)}/pieces/${pieceId}/audio`),

  putMovements: (id: string, choreographyId: string, movements: Movement[]) =>
    api<Movement[]>(`${p(id)}/choreographies/${choreographyId}/movements`, {
      method: 'PUT',
      body: { movements },
    }),
  deleteMovement: (id: string, choreographyId: string, athleteId: string) =>
    api<void>(`${p(id)}/choreographies/${choreographyId}/movements/${athleteId}`, {
      method: 'DELETE',
    }),
}
