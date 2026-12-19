import { api } from './services'
import { mapAnnouncement, mapTask } from './mappers'
import type { DashboardData } from '../data/mock'

// Same shape the dashboard already renders, now fed by the Android API.
export async function fetchDashboardData(): Promise<DashboardData> {
  const [summary, taskList, announcementList, warehouseList] = await Promise.all([
    api.dashboardSummary(),
    api.tasks(),
    api.announcements(),
    api.warehouseItems(),
  ])
  return {
    stats: {
      totalTasks: summary.data.total_tasks,
      activeEmployees: summary.data.total_users,
      announcements: summary.data.pending_announcements,
      warehouseItems: warehouseList.data.length,
    },
    tasks: taskList.data.map(mapTask).slice(0, 5),
    announcements: announcementList.data.map(mapAnnouncement).slice(0, 5),
  }
}
