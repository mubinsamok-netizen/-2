import React, { useState, useMemo } from 'react';
import { 
  ArrowLeft, 
  Plus, 
  FileSpreadsheet, 
  Printer, 
  Search, 
  Filter,
  Edit2,
  Trash2,
  ChevronDown,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PauseCircle,
  Circle,
  AlertCircle,
  GripVertical
} from 'lucide-react';
import { Project, Task, CATEGORIES, STATUSES, PRIORITIES, TaskStatus } from '../types';
import { cn } from '../lib/utils';
import * as XLSX from 'xlsx';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';

interface ScheduleViewProps {
  project: Project;
  tasks: Task[];
  onBack: () => void;
  onAddTask: () => void;
  onEditTask: (t: Task) => void;
  onDeleteTask: (id: string) => void;
  onReorderTasks: (tasks: Task[]) => void;
}

import { analyzeProjectSchedule } from '../lib/gemini';
import { Sparkles, Loader2 } from 'lucide-react';

export default function ScheduleView({ 
  project, 
  tasks, 
  onBack, 
  onAddTask, 
  onEditTask, 
  onDeleteTask,
  onReorderTasks
}: ScheduleViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiInsights, setAiInsights] = useState<string[]>([]);
  const [isProjectAnalyzing, setIsProjectAnalyzing] = useState(false);
  const [printTime, setPrintTime] = useState<Date | null>(null);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    const insights = await analyzeProjectSchedule(project, tasks);
    setAiInsights(insights);
    setIsAnalyzing(false);
  };

  const handleProjectAnalyze = async () => {
    setIsProjectAnalyzing(true);
    // Use the same analysis for now but can be specialized
    const insights = await analyzeProjectSchedule(project, tasks);
    setAiInsights(insights);
    setIsProjectAnalyzing(false);
  };

  const workerConflicts = useMemo(() => {
    const conflicts: { worker: string, date: string, taskIds: string[] }[] = [];
    const workerDays: Record<string, Record<string, string[]>> = {};

    tasks.forEach(task => {
      if (!task.assignee || task.status === 'COMPLETED') return;
      
      const start = new Date(task.startDate);
      const end = new Date(task.endDate);
      
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        if (!workerDays[task.assignee]) workerDays[task.assignee] = {};
        if (!workerDays[task.assignee][dateStr]) workerDays[task.assignee][dateStr] = [];
        workerDays[task.assignee][dateStr].push(task.id);
      }
    });

    Object.entries(workerDays).forEach(([worker, days]) => {
      Object.entries(days).forEach(([date, taskIds]) => {
        if (taskIds.length > 1) {
          conflicts.push({ worker, date, taskIds });
        }
      });
    });

    return conflicts;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      const matchesSearch = t.taskName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.assignee.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.trade.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = !statusFilter || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    }).sort((a, b) => {
      const orderA = a.order ?? Number.MAX_SAFE_INTEGER;
      const orderB = b.order ?? Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  }, [tasks, searchQuery, statusFilter]);

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    
    // Only allow reordering if no filters are active
    if (searchQuery || statusFilter) return;

    const items = [...filteredTasks];
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    onReorderTasks(items);
  };

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'COMPLETED').length;
    const inProgress = tasks.filter(t => t.status === 'IN_PROGRESS').length;
    const delayed = tasks.filter(t => t.status === 'DELAYED').length;
    const avgProgress = total ? Math.round(tasks.reduce((acc, t) => acc + t.progress, 0) / total) : 0;

    return [
      { label: 'งานทั้งหมด', value: total, icon: ListTodo, color: 'text-pcm-charcoal' },
      { label: 'เสร็จแล้ว', value: completed, icon: CheckCircle2, color: 'text-green-600' },
      { label: 'กำลังดำเนินการ', icon: Clock, value: inProgress, color: 'text-blue-600' },
      { label: 'ล่าช้า', icon: AlertTriangle, value: delayed, color: 'text-red-600' },
      { label: 'ความคืบหน้ารวม', value: `${avgProgress}%`, icon: Circle, color: 'text-pcm-orange' },
    ];
  }, [tasks]);

  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();
    const headers = ['#', 'ชื่องาน', 'หมวดหมู่', 'ช่าง/ผู้รับผิดชอบ', 'ประเภทช่าง', 'วันเริ่ม', 'วันสิ้นสุด', 'ระยะเวลา (วัน)', 'ความคืบหน้า (%)', 'สถานะ', 'Priority', 'หมายเหตุ'];
    const data = [headers, ...tasks.map((t, i) => [
      i + 1, 
      t.taskName, 
      (CATEGORIES as any)[t.category]?.label || t.category,
      t.assignee, 
      t.trade, 
      t.startDate, 
      t.endDate, 
      t.duration,
      t.progress, 
      (STATUSES as any)[t.status]?.label || t.status,
      (PRIORITIES as any)[t.priority]?.label || t.priority, 
      t.notes
    ])];
    const ws = XLSX.utils.aoa_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, 'แผนงาน');
    XLSX.writeFile(wb, `PCM_Schedule_${project.name}.xlsx`);
  };

  const handlePrint = () => {
    setPrintTime(new Date());
    // Small delay to ensure UI is ready and handle potential iframe focus issues
    setTimeout(() => {
      window.print();
    }, 200);
  };

  return (
    <div className="space-y-6">
      {/* Print Header */}
      <div className="hidden print:block mb-6">
        <div className="flex justify-between items-end pb-4 border-b-[3px] border-pcm-red">
          <div>
            <div className="text-pcm-red font-bold text-[10px] tracking-widest uppercase mb-2">Project Report</div>
            <h1 className="text-4xl font-display font-black text-pcm-charcoal mb-2">รายการงาน</h1>
            <div className="text-gray-500 text-sm">{project.name} | {project.company}</div>
          </div>
          <div className="text-right">
            <div className="text-pcm-red font-bold text-[10px] tracking-widest mb-2">บันทึกการดาวน์โหลด</div>
            <div className="text-sm font-bold text-pcm-charcoal">
              ดาวน์โหลดเมื่อ: {printTime ? `${printTime.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' })} เวลา ${printTime.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : ''}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="border-l-[5px] border-pcm-red pl-4">
          <h1 className="font-display font-bold text-2xl text-pcm-charcoal tracking-tight">{project.name}</h1>
          <p className="text-xs text-gray-500 font-display tracking-wide mt-1">
            {project.company} | {project.manager} | {new Date().toLocaleDateString('th-TH')}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-wrap">
          <button onClick={onBack} className="btn-secondary flex items-center justify-center gap-2 text-xs py-2 px-4 w-full sm:w-auto">
            <ArrowLeft size={14} />
            กลับไปหน้าโปรเจกต์
          </button>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button onClick={exportToExcel} className="btn-secondary flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs py-2 px-4">
              <FileSpreadsheet size={14} />
              Excel
            </button>
            <button onClick={handlePrint} className="btn-secondary flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs py-2 px-4">
              <Printer size={14} />
              Print
            </button>
          </div>
          <button 
            onClick={handleAnalyze} 
            disabled={isAnalyzing}
            className="btn-secondary flex items-center justify-center gap-2 text-xs py-2 px-4 border-pcm-orange text-pcm-orange hover:bg-pcm-orange-alpha-5 w-full sm:w-auto"
          >
            {isAnalyzing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            AI วิเคราะห์แผนงาน
          </button>
          <button onClick={onAddTask} className="btn-primary flex items-center justify-center gap-2 text-xs py-2 px-4 w-full sm:w-auto">
            <Plus size={14} />
            เพิ่มงานใหม่
          </button>
        </div>
      </div>

      {/* Worker Conflicts Alert */}
      <AnimatePresence>
        {workerConflicts.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-red-50 border-l-4 border-red-500 p-4 rounded-sm"
          >
            <div className="flex items-center gap-2 text-red-700 font-display font-bold text-sm mb-2">
              <AlertCircle size={18} />
              แจ้งเตือน: พบช่างทำงานซ้ำซ้อน (Worker Conflict)
            </div>
            <div className="space-y-2">
              {workerConflicts.slice(0, 3).map((conflict, i) => (
                <div key={i} className="text-xs text-red-600 flex items-start gap-2">
                  <span className="mt-0.5">•</span>
                  <span>
                    <strong>{conflict.worker}</strong> มีงานชนกันในวันที่ {new Date(conflict.date).toLocaleDateString('th-TH')} 
                    ({conflict.taskIds.length} งาน)
                  </span>
                </div>
              ))}
              {workerConflicts.length > 3 && (
                <div className="text-[10px] text-red-400 italic pl-4">และอีก {workerConflicts.length - 3} รายการ...</div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-4 rounded-sm shadow-sm border-b-[3px] border-pcm-red flex items-center justify-between">
            <div>
              <div className={cn("font-display font-bold text-2xl", stat.color)}>{stat.value}</div>
              <div className="text-[10px] text-gray-400 font-display font-medium tracking-wider uppercase mt-1">{stat.label}</div>
            </div>
            <stat.icon size={24} className={cn("opacity-10", stat.color)} />
          </div>
        ))}
      </div>

      {/* AI Insights */}
      <AnimatePresence>
        {aiInsights.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-orange-50 border-l-4 border-pcm-orange p-4 rounded-sm overflow-hidden"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-pcm-orange font-display font-bold text-sm">
                <Sparkles size={16} />
                AI Insights & Recommendations
              </div>
              <button onClick={() => setAiInsights([])} className="text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            </div>
            <ul className="space-y-1">
              {aiInsights.map((insight, i) => (
                <li key={i} className="text-xs text-pcm-charcoal flex items-start gap-2">
                  <span className="text-pcm-orange mt-0.5">•</span>
                  {insight}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Task Table Card */}
      <div id="schedule-table-card" className="bg-white rounded-sm shadow-md border-l-4 border-pcm-red overflow-hidden p-1">
        <div className="p-6 bg-white border-b">
          <h2 className="text-3xl font-display font-bold text-pcm-charcoal mb-1">แผนงานโครงการ</h2>
          <p className="text-sm text-gray-500 font-display font-medium uppercase tracking-wider">
            {project.name} | {project.company}
          </p>
        </div>
        <div className="p-4 bg-gray-50 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
          <span className="font-display font-bold text-xs tracking-widest uppercase text-gray-500 hidden sm:block">รายการงาน</span>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto sm:flex-1 sm:max-w-md">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <input 
                type="text" 
                placeholder="ค้นหางาน, ช่าง, ทีม..."
                className="w-full pl-9 pr-4 py-2 sm:py-1.5 bg-white border border-gray-200 rounded-sm text-xs outline-hidden focus:border-pcm-red"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <select 
                className="w-full sm:w-auto pl-9 pr-8 py-2 sm:py-1.5 bg-white border border-gray-200 rounded-sm text-xs outline-hidden appearance-none focus:border-pcm-red"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
              >
                <option value="">ทุกสถานะ ({tasks.length})</option>
                {Object.entries(STATUSES).map(([key, val]) => {
                  const count = tasks.filter(t => t.status === key).length;
                  return (
                    <option key={key} value={key}>{val.label} ({count})</option>
                  );
                })}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={12} />
            </div>
          </div>
        </div>

        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1000px]">
              <thead>
                <tr className="bg-pcm-dark text-white font-display text-sm tracking-wider uppercase">
                  <th className="px-4 py-3 font-semibold text-center w-16">#</th>
                  <th className="px-4 py-3 font-semibold">ชื่องาน</th>
                  <th className="px-4 py-3 font-semibold">หมวดหมู่</th>
                  <th className="px-4 py-3 font-semibold">ช่าง/ผู้รับผิดชอบ</th>
                  <th className="px-4 py-3 font-semibold text-center">เริ่ม</th>
                  <th className="px-4 py-3 font-semibold text-center">สิ้นสุด</th>
                  <th className="px-4 py-3 font-semibold text-center w-16">วัน</th>
                  <th className="px-4 py-3 font-semibold w-32">ความคืบหน้า</th>
                  <th className="px-4 py-3 font-semibold text-center w-32">สถานะ</th>
                  <th className="px-4 py-3 font-semibold text-center w-24">Priority</th>
                  <th className="px-4 py-3 font-semibold w-48">หมายเหตุ</th>
                  <th className="px-4 py-3 font-semibold text-center w-24 print:hidden">จัดการ</th>
                </tr>
              </thead>
              <Droppable droppableId="schedule-tasks" isDropDisabled={!!searchQuery || !!statusFilter}>
                {(provided) => (
                  <tbody 
                    className="divide-y divide-gray-100"
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                  >
                    {filteredTasks.length === 0 ? (
                      <tr>
                        <td colSpan={12} className="px-4 py-12 text-center text-gray-400 italic text-sm">
                          ไม่พบข้อมูลงาน
                        </td>
                      </tr>
                    ) : (
                      filteredTasks.map((task, i) => (
                        // @ts-ignore - known issue with @hello-pangea/dnd and React 18+ types
                        <Draggable key={task.id} draggableId={task.id} index={i} isDragDisabled={!!searchQuery || !!statusFilter}>
                          {(provided, snapshot) => (
                            <tr 
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className={cn(
                                "hover:bg-gray-50 transition-colors",
                                snapshot.isDragging && "bg-white shadow-lg ring-1 ring-pcm-red ring-opacity-50"
                              )}
                            >
                              <td className="px-4 py-3 text-center text-sm font-mono text-gray-400">
                                <div className="flex items-center justify-center gap-2">
                                  <div 
                                    {...provided.dragHandleProps} 
                                    className={cn(
                                      "cursor-grab active:cursor-grabbing text-gray-300 hover:text-pcm-red",
                                      (searchQuery || statusFilter) && "opacity-30 cursor-not-allowed hover:text-gray-300"
                                    )}
                                  >
                                    <GripVertical size={14} />
                                  </div>
                                  {i + 1}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div 
                                    className="w-2.5 h-2.5 rounded-full flex-shrink-0" 
                                    style={{ backgroundColor: (CATEGORIES as any)[task.category]?.color || '#ccc' }} 
                                  />
                                  <div className="min-w-0">
                                    <div className="text-xs font-display font-bold uppercase text-pcm-charcoal truncate">{task.taskName}</div>
                                    {task.trade && <div className="text-[10px] text-gray-500 truncate font-medium">{task.trade}</div>}
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span 
                                  className="text-xs font-display font-bold uppercase"
                                  style={{ color: (CATEGORIES as any)[task.category]?.color || '#ccc' }}
                                >
                                  {(CATEGORIES as any)[task.category]?.label || task.category}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-base text-pcm-charcoal font-medium">{task.assignee || '-'}</td>
                              <td className="px-4 py-3 text-center text-sm font-mono font-bold text-pcm-charcoal">
                                {new Date(task.startDate).toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                              </td>
                              <td className="px-4 py-3 text-center text-sm font-mono font-bold text-pcm-charcoal">
                                {new Date(task.endDate).toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                              </td>
                              <td className="px-4 py-3 text-center text-xs font-bold">{task.duration}</td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                    <div 
                                      className="h-full [background:linear-gradient(to_right,#c0392b,#d35400)] transition-all duration-500"
                                      style={{ width: `${task.progress}%` }}
                                    />
                                  </div>
                                  <span className="text-[10px] font-bold text-pcm-red w-6">{task.progress}%</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className={cn(
                                  "px-2 py-0.5 rounded-sm text-[9px] font-display font-bold border whitespace-nowrap",
                                  (STATUSES as any)[task.status]?.cls
                                )}>
                                  {(STATUSES as any)[task.status]?.label}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className={cn(
                                  "text-[10px] font-bold flex items-center justify-center gap-0.5",
                                  (PRIORITIES as any)[task.priority]?.cls
                                )}>
                                  {(PRIORITIES as any)[task.priority]?.icon} {(PRIORITIES as any)[task.priority]?.label}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-xs text-gray-500 max-w-[150px] break-words whitespace-pre-wrap">
                                {task.notes || '-'}
                              </td>
                              <td className="px-4 py-3 text-center print:hidden">
                                <div className="flex items-center justify-center gap-1">
                                  <button 
                                    onClick={() => onEditTask(task)}
                                    className="p-1.5 text-gray-400 hover:text-pcm-red hover:bg-pcm-red-alpha-5 rounded-sm transition-all"
                                  >
                                    <Edit2 size={14} />
                                  </button>
                                  <button 
                                    onClick={() => onDeleteTask(task.id)}
                                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-sm transition-all"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Draggable>
                      ))
                    )}
                    {provided.placeholder}
                  </tbody>
                )}
              </Droppable>
            </table>
          </div>
        </DragDropContext>
      </div>
    </div>
  );
}

function ListTodo({ size, className }: { size?: number, className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <rect x="3" y="5" width="6" height="6" rx="1" />
      <path d="m3 17 2 2 4-4" />
      <path d="M13 6h8" />
      <path d="M13 12h8" />
      <path d="M13 18h8" />
    </svg>
  );
}
