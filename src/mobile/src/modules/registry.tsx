import type { ComponentType } from 'react'
import AnnouncementsScreen from './announcements/AnnouncementsScreen'
import AttendanceScreen from './attendance/AttendanceScreen'
import DocumentVaultScreen from './document-vault/DocumentVaultScreen'
import FinancialReportScreen from './financial-report/FinancialReportScreen'
import IotHubScreen from './iot-hub/IotHubScreen'
import ModularAppsScreen from './modular-apps/ModularAppsScreen'
import PaymentManagementScreen from './payment-management/PaymentManagementScreen'
import PayrollScreen from './payroll/PayrollScreen'
import ProfileScreen from './profile/ProfileScreen'
import TaskManagementScreen from './task-management/TaskManagementScreen'
import UsersRolesScreen from './users-roles/UsersRolesScreen'
import WarehouseScreen from './warehouse/WarehouseScreen'

// Screens that already exist in the mobile app. Everything else falls back to
// the "coming soon" screen in module/[slug].tsx.
export const moduleScreens: Record<string, ComponentType> = {
  'task-management': TaskManagementScreen,
  warehouse: WarehouseScreen,
  attendance: AttendanceScreen,
  'iot-hub': IotHubScreen,
  payroll: PayrollScreen,
  'payment-management': PaymentManagementScreen,
  'financial-report': FinancialReportScreen,
  announcements: AnnouncementsScreen,
  'document-vault': DocumentVaultScreen,
  'users-roles': UsersRolesScreen,
  'modular-apps': ModularAppsScreen,
  'my-profile': ProfileScreen,
}
