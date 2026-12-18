import type { TFunction } from 'i18next'
import type { Athlete } from '../api/types'
import type { PlanIssue } from '../domain/pathPlanner'
import { notify } from '../components/notifyStore'

/** Tells the editor how the suggested paths went (#102): all good, or what does not fit. */
export function reportPlan(t: TFunction, athletes: Athlete[], issues: PlanIssue[], count: number) {
  if (count === 0) return
  if (issues.length === 0) {
    notify(t('editor.planner.ok', { count }), 'success')
    return
  }
  const initials = new Map(athletes.map((a) => [a.id, a.initial]))
  const lines = issues.map((issue) =>
    t(`editor.planner.issues.${issue.code}`, {
      names: issue.athleteIds.map((id) => initials.get(id) ?? '?').join(', '),
    }),
  )
  notify(`${t('editor.planner.partial')} ${lines.join(' ')}`, 'warning')
}
