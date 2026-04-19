export type ProjectStatus = 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED';

export interface Project {
  id: string;
  name: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  budget: string;
  manager: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export type TaskStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'DELAYED' | 'ON_HOLD';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Task {
  id: string;
  projectId: string;
  taskName: string;
  category: string;
  assignee: string;
  trade: string;
  startDate: string;
  endDate: string;
  duration: string;
  progress: number;
  status: TaskStatus;
  priority: Priority;
  notes: string;
  order?: number; // Optional for backward compatibility
  createdAt: string;
  updatedAt: string;
}

export const CATEGORIES = {
  foundation: { label: 'งานฐานราก', color: '#5d4037' },
  structure:  { label: 'งานโครงสร้าง', color: '#c0392b' },
  roofing:    { label: 'งานหลังคา', color: '#d35400' },
  mep:        { label: 'งานระบบ MEP', color: '#1565c0' },
  finishing:  { label: 'งานตกแต่งภายใน', color: '#2e7d32' },
  exterior:   { label: 'งานภายนอก', color: '#6a1b9a' },
  inspection: { label: 'งานตรวจสอบ', color: '#f57f17' },
  general:    { label: 'งานทั่วไป', color: '#546e7a' }
};

export const STATUSES = {
  NOT_STARTED: { label: 'ยังไม่เริ่ม', cls: 'bg-gray-100 text-gray-600 border-gray-200' },
  IN_PROGRESS: { label: 'กำลังดำเนินการ', cls: 'bg-blue-50 text-blue-600 border-blue-200' },
  COMPLETED:   { label: 'เสร็จแล้ว', cls: 'bg-green-50 text-green-600 border-green-200' },
  DELAYED:     { label: 'ล่าช้า', cls: 'bg-red-50 text-red-600 border-red-200' },
  ON_HOLD:     { label: 'หยุดชั่วคราว', cls: 'bg-yellow-50 text-yellow-600 border-yellow-200' }
};

export const PRIORITIES = {
  HIGH:   { label: 'สูง', cls: 'text-red-600', icon: '↑' },
  MEDIUM: { label: 'กลาง', cls: 'text-orange-500', icon: '→' },
  LOW:    { label: 'ต่ำ', cls: 'text-green-600', icon: '↓' }
};
