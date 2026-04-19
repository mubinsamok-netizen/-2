import React, { useMemo } from 'react';
import { Project, Task, CATEGORIES, STATUSES } from '../types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line
} from 'recharts';
import { cn } from '../lib/utils';

interface DashboardProps {
  project: Project;
  tasks: Task[];
}

export default function Dashboard({ project, tasks }: DashboardProps) {
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'COMPLETED').length;
    const avgProgress = total ? Math.round(tasks.reduce((acc, t) => acc + t.progress, 0) / total) : 0;
    
    const byStatus = Object.keys(STATUSES).map(key => ({
      name: (STATUSES as any)[key].label,
      value: tasks.filter(t => t.status === key).length,
      color: (STATUSES as any)[key].cls.split(' ')[1].replace('text-', '#').replace('-600', '') // Hacky color extraction
    }));

    const byCategory = Object.keys(CATEGORIES).map(key => ({
      name: (CATEGORIES as any)[key].label,
      value: tasks.filter(t => t.category === key).length,
      color: (CATEGORIES as any)[key].color
    }));

    return { total, completed, avgProgress, byStatus, byCategory };
  }, [tasks]);

  const highPriorityTasks = useMemo(() => {
    return tasks.filter(t => t.priority === 'HIGH').slice(0, 5);
  }, [tasks]);

  return (
    <div className="space-y-6">
      <div className="border-l-[5px] border-pcm-red pl-4">
        <h1 className="font-display font-bold text-2xl text-pcm-charcoal tracking-tight">Dashboard</h1>
        <p className="text-xs text-gray-500 font-display tracking-wide mt-1">
          สรุปภาพรวมโครงการ — {project.name}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Project Summary Card */}
        <div className="lg:col-span-3 bg-white rounded-sm shadow-md border-l-4 border-pcm-red p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1">
              <div className="text-[10px] font-display font-bold text-gray-400 tracking-widest uppercase">Project Name</div>
              <div className="text-2xl font-display font-bold text-pcm-charcoal break-words">{project.name}</div>
              <div className="text-xs text-gray-500 break-words">{project.company} | ผู้จัดการ: {project.manager}</div>
            </div>
            <div className="w-full sm:flex-1 sm:max-w-md">
              <div className="flex justify-between items-end mb-2">
                <span className="text-xs font-display font-bold text-gray-500 uppercase tracking-wider">ความคืบหน้ารวม</span>
                <span className="text-2xl font-display font-bold text-pcm-red">{stats.avgProgress}%</span>
              </div>
              <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                <div 
                  className="h-full [background:linear-gradient(to_right,#c0392b,#d35400)] transition-all duration-1000"
                  style={{ width: `${stats.avgProgress}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Status Chart */}
        <div className="bg-white rounded-sm shadow-md border-l-4 border-pcm-red p-5 flex flex-col">
          <h3 className="font-display font-bold text-xs tracking-widest uppercase text-gray-500 mb-6">สถานะงาน</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.byStatus}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.byStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || '#ccc'} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ fontFamily: 'Kanit', fontSize: '12px', borderRadius: '4px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {stats.byStatus.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color || '#ccc' }} />
                <span className="text-[10px] font-display font-medium text-gray-500 truncate">{s.name}: {s.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Category Chart */}
        <div className="bg-white rounded-sm shadow-md border-l-4 border-pcm-red p-5 flex flex-col">
          <h3 className="font-display font-bold text-xs tracking-widest uppercase text-gray-500 mb-6">หมวดหมู่งาน</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.byCategory} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  width={80} 
                  tick={{ fontSize: 10, fontFamily: 'Kanit' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip 
                  cursor={{ fill: '#f9f9f9' }}
                  contentStyle={{ fontFamily: 'Kanit', fontSize: '12px', borderRadius: '4px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {stats.byCategory.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* High Priority Tasks */}
        <div className="bg-white rounded-sm shadow-md border-l-4 border-pcm-red p-5 flex flex-col">
          <h3 className="font-display font-bold text-xs tracking-widest uppercase text-gray-500 mb-4">งาน Priority สูง</h3>
          <div className="space-y-3 flex-1">
            {highPriorityTasks.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-400 text-xs italic">ไม่มีงานเร่งด่วน</div>
            ) : (
              highPriorityTasks.map((task) => (
                <div key={task.id} className="p-3 bg-red-50 rounded-sm border-l-3 border-pcm-red flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{task.taskName}</div>
                    <div className="text-[10px] text-gray-500 truncate">{task.assignee}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-[10px] font-bold text-pcm-red">{task.progress}%</div>
                    <div className="text-[9px] text-gray-400">{new Date(task.endDate).toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit' })}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
