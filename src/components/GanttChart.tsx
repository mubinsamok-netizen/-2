import React, { useMemo, useRef, useState } from 'react';
import { Project, Task, CATEGORIES, STATUSES } from '../types';
import { cn } from '../lib/utils';
import { format, addDays, differenceInDays, startOfDay, isToday, isWeekend } from 'date-fns';
import { th } from 'date-fns/locale';
import { Printer } from 'lucide-react';

interface GanttChartProps {
  project: Project;
  tasks: Task[];
}

export default function GanttChart({ project, tasks }: GanttChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [printTime, setPrintTime] = useState<Date | null>(null);

  const sortedTasks = useMemo(() => {
    return [...tasks]
      .filter(t => t.startDate && t.endDate)
      .sort((a, b) => {
        const orderA = a.order ?? Number.MAX_SAFE_INTEGER;
        const orderB = b.order ?? Number.MAX_SAFE_INTEGER;
        if (orderA !== orderB) return orderA - orderB;
        return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
      });
  }, [tasks]);

  const { minDate, maxDate, daysCount } = useMemo(() => {
    // Base dates on project start and end dates
    let min = project.startDate ? startOfDay(new Date(project.startDate)) : startOfDay(new Date());
    let max = project.endDate ? startOfDay(new Date(project.endDate)) : addDays(min, 30);

    // If there are tasks that fall outside the project dates, expand the timeline to include them
    if (sortedTasks.length > 0) {
      const allDates = sortedTasks.flatMap(t => [new Date(t.startDate), new Date(t.endDate)]);
      const tasksMin = startOfDay(new Date(Math.min(...allDates.map(d => d.getTime()))));
      const tasksMax = startOfDay(new Date(Math.max(...allDates.map(d => d.getTime()))));
      
      if (tasksMin < min) min = tasksMin;
      if (tasksMax > max) max = tasksMax;
    }
    
    // Add 1 day padding left and right so tasks at the very edge don't get cut off visually
    const paddedMin = addDays(min, -1);
    const paddedMax = addDays(max, 1);
    
    return {
      minDate: paddedMin,
      maxDate: paddedMax,
      daysCount: differenceInDays(paddedMax, paddedMin) + 1
    };
  }, [sortedTasks, project.startDate, project.endDate]);

  const DAY_WIDTH = 40;
  const ROW_HEIGHT = 60;
  const LABEL_WIDTH = 340;

  const timelineDays = Array.from({ length: daysCount }, (_, i) => addDays(minDate, i));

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
            <h1 className="text-4xl font-display font-black text-pcm-charcoal mb-2">Gantt Chart</h1>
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

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="border-l-[5px] border-pcm-red pl-4">
          <h1 className="font-display font-bold text-2xl text-pcm-charcoal tracking-tight">Gantt Chart</h1>
          <p className="text-xs text-gray-500 font-display tracking-wide mt-1">
            {project.name} — แผนภูมิแกนต์แสดงไทม์ไลน์งาน
          </p>
        </div>
        <button onClick={handlePrint} className="btn-secondary flex items-center justify-center gap-2 text-xs py-2 px-4 w-full sm:w-auto">
          <Printer size={14} />
          Print
        </button>
      </div>

      <div id="gantt-chart-card" className="bg-white rounded-sm shadow-md border-l-4 border-pcm-red overflow-hidden p-1">
        <div className="p-6 bg-white border-b print:hidden">
          <h2 className="text-3xl font-display font-bold text-pcm-charcoal mb-1">แผนภูมิแกนต์ (Gantt Chart)</h2>
          <p className="text-sm text-gray-500 font-display font-medium uppercase tracking-wider">
            {project.name} | {project.company}
          </p>
        </div>
        <div 
          ref={containerRef}
          className="overflow-auto max-h-[70vh] relative"
        >
          {/* Header Row */}
          <div className="flex sticky top-0 z-30 bg-pcm-dark text-white w-max min-w-full">
            <div 
              className="flex-shrink-0 border-r border-white-alpha-10 flex items-center px-4 font-display font-bold text-sm tracking-widest uppercase"
              style={{ width: LABEL_WIDTH, height: ROW_HEIGHT * 2 }}
            >
              ชื่องาน / ผู้รับผิดชอบ
            </div>
            <div className="flex flex-col">
              {/* Month Header */}
              <div className="flex border-b border-white-alpha-10">
                {useMemo(() => {
                  const months: { label: string, width: number }[] = [];
                  timelineDays.forEach(day => {
                    const label = format(day, 'MMMM yyyy', { locale: th });
                    if (months.length === 0 || months[months.length - 1].label !== label) {
                      months.push({ label, width: DAY_WIDTH });
                    } else {
                      months[months.length - 1].width += DAY_WIDTH;
                    }
                  });
                  return months.map((m, i) => (
                    <div 
                      key={i}
                      className="flex-shrink-0 border-r border-white-alpha-10 px-2 flex items-center justify-center font-display font-bold text-xs tracking-widest uppercase"
                      style={{ width: m.width, height: ROW_HEIGHT }}
                    >
                      {m.label}
                    </div>
                  ));
                }, [timelineDays])}
              </div>
              {/* Day Header */}
              <div className="flex">
                {timelineDays.map((day, i) => {
                  const isTodayDay = isToday(day);
                  const isWeekendDay = isWeekend(day);
                  return (
                    <div 
                      key={i}
                      className={cn(
                        "flex-shrink-0 border-r border-white-alpha-10 flex flex-col items-center justify-center text-[10px] font-mono font-bold",
                        isTodayDay ? "bg-pcm-red text-white" : isWeekendDay ? "bg-white-alpha-5 text-gray-500" : "text-gray-400"
                      )}
                      style={{ width: DAY_WIDTH, height: ROW_HEIGHT }}
                    >
                      <span>{format(day, 'E', { locale: th })}</span>
                      <span>{format(day, 'd')}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Body Rows */}
          <div className="relative">
            {sortedTasks.map((task, idx) => {
              const start = new Date(task.startDate);
              const end = new Date(task.endDate);
              const left = differenceInDays(start, minDate) * DAY_WIDTH;
              const width = (differenceInDays(end, start) + 1) * DAY_WIDTH;
              const cat = (CATEGORIES as any)[task.category] || CATEGORIES.general;
              const isDelayed = task.status === 'DELAYED' || (new Date(task.endDate) < new Date() && task.status !== 'COMPLETED');

              return (
                <div 
                  key={task.id}
                  className={cn(
                    "flex border-b border-gray-100 group",
                    idx % 2 === 0 ? "bg-white" : "bg-gray-50-alpha-50"
                  )}
                  style={{ height: ROW_HEIGHT }}
                >
                  {/* Task Label */}
                  <div 
                    className="flex-shrink-0 border-r border-gray-100 px-4 flex items-center gap-2 sticky left-0 z-20 bg-inherit"
                    style={{ width: LABEL_WIDTH }}
                  >
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-display font-bold uppercase text-pcm-charcoal truncate group-hover:text-pcm-red transition-colors">{task.taskName}</div>
                      <div className="text-[10px] text-gray-500 truncate font-medium">{task.assignee}</div>
                    </div>
                    <div className="ml-auto text-xs font-black text-pcm-red bg-red-50 px-1.5 py-0.5 rounded-sm">{task.progress}%</div>
                  </div>

                  {/* Timeline Row */}
                  <div className="flex relative" style={{ width: daysCount * DAY_WIDTH }}>
                    {/* Grid Lines */}
                    {timelineDays.map((day, i) => (
                      <div 
                        key={i}
                        className={cn(
                          "flex-shrink-0 border-r border-gray-100-alpha-50 h-full",
                          isWeekend(day) && "bg-gray-100-alpha-30"
                        )}
                        style={{ width: DAY_WIDTH }}
                      />
                    ))}

                    {/* Today Line */}
                    {useMemo(() => {
                      const todayIndex = timelineDays.findIndex(d => isToday(d));
                      if (todayIndex === -1) return null;
                      return (
                        <div 
                          className="absolute top-0 bottom-0 w-px bg-pcm-red z-10 pointer-events-none"
                          style={{ left: todayIndex * DAY_WIDTH + (DAY_WIDTH / 2) }}
                        >
                          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-full bg-pcm-red text-white text-[10px] font-bold px-1.5 py-0.5 rounded-t-sm shadow-sm">TODAY</div>
                        </div>
                      );
                    }, [timelineDays])}

                    {/* Task Bar */}
                    <div 
                      className="absolute top-1/2 -translate-y-1/2 h-8 rounded-sm shadow-sm flex items-center px-2 overflow-hidden group/bar cursor-pointer transition-opacity hover:opacity-90"
                      style={{ 
                        left: left + 2, 
                        width: width - 4, 
                        backgroundColor: isDelayed ? '#c0392b' : cat.color,
                        opacity: 0.85
                      }}
                      title={`${task.taskName} (${task.progress}%)`}
                    >
                      {/* Progress Overlay */}
                      <div 
                        className="absolute inset-0 bg-white-alpha-20 transition-all duration-500"
                        style={{ width: `${task.progress}%` }}
                      />
                      <span className="relative z-10 text-xs font-bold text-white truncate drop-shadow-md print:overflow-visible print:whitespace-normal">
                        {width > 60 ? task.taskName : ''}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="p-4 bg-gray-50 border-t flex flex-wrap gap-x-6 gap-y-2">
          {Object.entries(CATEGORIES).map(([key, val]) => (
            <div key={key} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: val.color }} />
              <span className="text-[10px] font-display font-semibold text-gray-500">{val.label}</span>
            </div>
          ))}
          <div className="flex items-center gap-2 ml-auto">
            <div className="w-3 h-0.5 bg-pcm-red" />
            <span className="text-[10px] font-display font-bold text-pcm-red uppercase tracking-wider">Today Line</span>
          </div>
        </div>
      </div>
    </div>
  );
}
