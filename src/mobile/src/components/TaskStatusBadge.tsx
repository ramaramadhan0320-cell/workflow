import { Badge, type BadgeTone } from './Badge'
import type { TaskStatus } from '../data/mock'

const tones: Record<TaskStatus, BadgeTone> = {
  Pending: 'pending',
  'Payment Pending': 'danger',
  Proses: 'info',
  Finishing: 'violet',
  Done: 'online',
}

export function statusTone(status: TaskStatus): BadgeTone {
  return tones[status] ?? 'neutral'
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <Badge label={status} tone={statusTone(status)} />
}
