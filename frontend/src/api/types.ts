// Types mirroring the backend API (docs/api.md) and the project document (docs/file-format.md).

export type Role = 'ADMIN' | 'USER'
/** Role in a project (#91); ADMIN = platform admin with an access approved by the owner (D89). */
export type ProjectRole = 'OWNER' | 'EDITOR' | 'ATHLETE' | 'ADMIN'
export type MemberRole = 'EDITOR' | 'ATHLETE'
export type AthleteCategory = 'FLAG_BEARER' | 'WIND' | 'PERCUSSION'
export type PieceSection = 'WINDS' | 'PERCUSSION' | 'BOTH'
export type Pace = 'FAST' | 'SLOW'
export type MeritClass = 'E' | 'D' | 'C' | 'B' | 'A'
export type AccessLevel = 'VIEW' | 'EDIT'
export type SmtpSecurity = 'NONE' | 'STARTTLS' | 'SSL'

export const CATEGORIES: AthleteCategory[] = ['WIND', 'PERCUSSION', 'FLAG_BEARER']
export const SECTIONS: PieceSection[] = ['BOTH', 'WINDS', 'PERCUSSION']
export const MERIT_CLASSES: MeritClass[] = ['E', 'D', 'C', 'B', 'A']
export const ROLES: Role[] = ['USER', 'ADMIN']
export const MEMBER_ROLES: MemberRole[] = ['EDITOR', 'ATHLETE']

export interface User {
  id: string
  email: string
  fullName: string
  role: Role
  enabled: boolean
  createdAt: string
  /** The introduction of the first access was already shown (#55). */
  onboardingSeen: boolean
  /** Owner or editor of at least one project (#91). */
  editsProjects: boolean
  /** False for a self-registered account not confirmed yet (#94). */
  emailVerified: boolean
}

export interface LoginResponse {
  token: string
  expiresAt: string
  user: User
}

export interface ProjectSettings {
  fieldWidth: number
  fieldDepth: number
  snapStep: number
  gridVisible: boolean
  gridSize: number
  categoryColors: Record<AthleteCategory, string>
  /** Formations drawn by the editors (#101). */
  customFormations?: Array<{ id: string; name: string; points: Array<{ x: number; y: number }> }>
}

export interface Project {
  id: string
  name: string
  description: string | null
  settings: ProjectSettings
  createdAt: string
  updatedAt: string
  access: AccessLevel
  role: ProjectRole
  owner: Owner
  /** End of an approved admin access (role ADMIN), else null (D89). */
  adminAccessUntil: string | null
  /** Admin access requests waiting for the owner (only for the owner). */
  pendingAccessRequests: number
  /** Why the project is read-only (#92), else null. */
  blocked: BlockReason | null
  /** Set aside by the owner to stay within the plan. */
  parked: boolean
  /** Export and replace from a .choreion file (not in the owner's trial). */
  filesAllowed: boolean
}

export type BlockReason = 'NO_LICENSE' | 'PARKED' | 'OVER_LIMIT'

/** The signed-in user's plan (#92): `plan` null = no license. */
export interface Plan {
  plan: LicensePlan | null
  maxProjects: number | null
  endsAt: string | null
  ownedProjects: number
  activeProjects: number
  canCreate: boolean
  canImport: boolean
  overLimit: boolean
  /** The free trial can still be started (once per account, without a license). */
  trialAvailable: boolean
}

export interface Owner {
  id: string
  fullName: string
  email: string | null
}

export interface Athlete {
  id: string
  name: string
  initial: string
  category: AthleteCategory
  sortOrder: number
}

export interface Position {
  x: number
  y: number
  facing?: number | null
}

export interface Movement {
  athleteId: string
  positions: Position[]
}

export interface ChoreographyDoc {
  id: string
  name: string
  startStep: number
  lengthSteps: number
  windPace: Pace
  percussionPace: Pace
  flagBearerPace: Pace
  movements: Movement[]
  /** Seen only by the owner and the editors until published (#108). */
  draft?: boolean
  /** When it was last published (null = before drafts existed). */
  publishedAt?: string | null
}

/** From timeline `beat` the piece goes at `bpm` (D72). */
export interface TempoChange {
  beat: number
  bpm: number
}

export interface PieceDoc {
  id: string
  name: string
  sortOrder: number
  section: PieceSection
  bpm: number
  /** Length of the piece in slow steps; the duration in seconds is derived (D69). */
  lengthSteps: number
  /** Tempo changes after the piece BPM, ascending by beat. */
  tempoChanges: TempoChange[]
  meritClassOverride: MeritClass | null
  flagBearersInvolved: boolean
  choreographies: ChoreographyDoc[]
  /** Fine offset of the audio against the tempo map, in milliseconds (D73). */
  audioOffsetMs?: number
  /** Audio of the piece, if uploaded. */
  audio?: AudioRef | null
  /** The whole piece is a draft (#108). */
  draft?: boolean
  publishedAt?: string | null
  /** For athletes: still in progress (drafts inside), shown without choreographies (#108). */
  inProgress?: boolean
  /** For athletes: where everyone is at the end of a piece in progress. */
  carry?: Array<{ athleteId: string; position: Position }> | null
}

export interface AudioRef {
  path: string
  fileName: string
  mime: string
}

export interface AudioInfo {
  pieceId: string
  fileName: string
  mime: string
  sizeBytes: number
}

export interface ProjectDocument {
  project: { id: string; name: string; description: string | null; settings: ProjectSettings }
  athletes: Athlete[]
  pieces: PieceDoc[]
}

export interface PieceRequest {
  name: string
  section: PieceSection
  bpm: number
  lengthSteps: number
  tempoChanges: TempoChange[]
  meritClassOverride: MeritClass | null
  flagBearersInvolved: boolean
  audioOffsetMs?: number
  /** On creation: start as a draft (#108). */
  draft?: boolean
}

export interface ChoreographyRequest {
  name: string
  startStep: number
  lengthSteps: number
  windPace?: Pace
  percussionPace?: Pace
  flagBearerPace?: Pace
  /** On creation: start as a draft (#108). */
  draft?: boolean
}

export interface AthleteRequest {
  name: string
  initial: string
  category: AthleteCategory
  sortOrder?: number
}

export interface LockStatus {
  locked: boolean
  holderId: string | null
  holderName: string | null
  mine: boolean
  acquiredAt: string | null
  expiresAt: string | null
}

export interface Member {
  userId: string
  email: string
  fullName: string
  role: ProjectRole
  enabled: boolean
  athleteId: string | null
}

export interface Snapshot {
  id: string
  name: string
  createdAt: string
  createdBy: string | null
}

/** Application configuration (#51): every value optional in `stored` (null = default). */
export interface AppSettingsValues {
  publicUrl: string | null
  guideUrl: string | null
  sessionMinutes: number | null
  lockTtlSeconds: number | null
  passwordResetMinutes: number | null
  loginFailuresPerEmail: number | null
  loginFailuresPerClient: number | null
  resetRequestsPerEmail: number | null
  audioMaxMb: number | null
  trialDays: number | null
  silverMaxProjects: number | null
  adminAccessDays: number | null
  inviteDays: number | null
  registrationEnabled: boolean | null
}

export interface AppSettings {
  stored: AppSettingsValues
  defaults: AppSettingsValues
  effective: AppSettingsValues
  updatedAt: string | null
}

export interface SmtpSettings {
  host: string
  port: number
  username: string | null
  hasPassword: boolean
  security: SmtpSecurity
  fromAddress: string
}

export interface SmtpSettingsRequest {
  host: string
  port: number
  username: string | null
  /** undefined keeps the stored password, '' clears it. */
  password?: string
  security: SmtpSecurity
  fromAddress: string
}

export interface SystemInfo {
  name: string
  version: string
  /** User guide site (CHOREION_GUIDE_URL), null if not configured. */
  guideUrl?: string | null
  /** Public registration is open (#94). */
  registrationEnabled?: boolean
  /** Version of the terms of use and privacy notice to accept at registration. */
  termsVersion?: string
}

// Licenses (#42, D76): admin management only for now.
export const LICENSE_PLANS = ['TRIAL', 'SILVER', 'GOLD'] as const
export type LicensePlan = (typeof LICENSE_PLANS)[number]
export type LicenseStatus = 'SCHEDULED' | 'ACTIVE' | 'EXPIRED' | 'REVOKED'

export interface License {
  id: string
  userId: string
  userEmail: string | null
  userFullName: string | null
  plan: LicensePlan
  source: 'MANUAL' | 'PAYMENT' | 'SELF'
  status: LicenseStatus
  /** Effective limit (null = unlimited). */
  maxProjects: number | null
  /** Limit set on the license (null = default of the plan). */
  maxProjectsOverride: number | null
  startsAt: string
  endsAt: string | null
  autoRenew: boolean
  revokedAt: string | null
  note: string | null
  createdAt: string
}

export interface LicenseRequest {
  plan: LicensePlan
  startsAt: string | null
  endsAt: string | null
  maxProjects: number | null
  note: string | null
}

export interface LicenseSettings {
  trialDays: number
  silverMaxProjects: number
}

// ---------------------------------------------------------------- admin access (D89)

export type AccessRequestStatus = 'PENDING' | 'APPROVED' | 'DENIED' | 'REVOKED' | 'WITHDRAWN'
export type AccessAction = 'REQUESTED' | 'APPROVED' | 'DENIED' | 'REVOKED' | 'WITHDRAWN' | 'OPENED'

export interface AccessRequest {
  id: string
  projectId: string
  adminId: string
  adminName: string
  reason: string
  status: AccessRequestStatus
  requestedAt: string
  decidedAt: string | null
  expiresAt: string | null
  active: boolean
}

export interface AccessOverview {
  requests: AccessRequest[]
  log: { at: string; action: AccessAction; userName: string | null }[]
  approvalDays: number
}

/** A project as listed to admins: no content (D89). */
export interface AdminProject {
  id: string
  name: string
  owner: Owner
  createdAt: string
  updatedAt: string
  members: number
  myRole: ProjectRole | null
  myRequest: AccessRequest | null
}

// ---------------------------------------------------------------- invitations (#93)

export type InvitationStatus = 'ACTIVE' | 'USED' | 'EXPIRED' | 'REVOKED'

export interface Invitation {
  id: string
  role: MemberRole
  athleteId: string | null
  athleteName: string | null
  createdBy: string | null
  createdAt: string
  expiresAt: string
  status: InvitationStatus
  usedBy: string | null
  usedAt: string | null
}

export type InvitationState =
  'VALID' | 'USED' | 'EXPIRED' | 'REVOKED' | 'ATHLETE_TAKEN' | 'UNAVAILABLE'

/** What an invitation link is about, also before signing in. */
export interface InvitationPreview {
  state: InvitationState
  projectName: string
  ownerName: string
  role: MemberRole
  athleteName: string | null
  expiresAt: string
}
