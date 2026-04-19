import React, { useState, useMemo } from 'react';
import { Plus, MapPin, User, Calendar, CheckCircle2, ListTodo, Edit2, Trash2, Filter, ChevronDown, Search, Sparkles, Loader2, X } from 'lucide-react';
import { Project, ProjectStatus } from '../types';
import { cn } from '../lib/utils';
import { analyzeAllProjects } from '../lib/gemini';
import { motion, AnimatePresence } from 'motion/react';

interface ProjectListProps {
  projects: Project[];
  onSelect: (p: Project) => void;
  onAdd: () => void;
  onEdit: (p: Project) => void;
  onDelete: (id: string) => void;
}

const statusConfig: Record<ProjectStatus, { label: string, color: string }> = {
  PLANNING: { label: 'วางแผน', color: 'text-orange-500 bg-orange-50 border-orange-200' },
  ACTIVE: { label: 'กำลังดำเนินการ', color: 'text-blue-600 bg-blue-50 border-blue-200' },
  ON_HOLD: { label: 'หยุดชั่วคราว', color: 'text-yellow-600 bg-yellow-50 border-yellow-200' },
  COMPLETED: { label: 'เสร็จสิ้น', color: 'text-green-600 bg-green-50 border-green-200' },
};

export default function ProjectList({ projects, onSelect, onAdd, onEdit, onDelete }: ProjectListProps) {
  const [managerFilter, setManagerFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiInsights, setAiInsights] = useState<string[]>([]);

  const handleGlobalAnalyze = async () => {
    setIsAnalyzing(true);
    const insights = await analyzeAllProjects(projects);
    setAiInsights(insights);
    setIsAnalyzing(false);
  };

  const managers = useMemo(() => {
    const uniqueManagers = Array.from(new Set(projects.map(p => p.manager).filter(Boolean)));
    return uniqueManagers.sort();
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      const matchesManager = !managerFilter || p.manager === managerFilter;
      const matchesSearch = !searchQuery || 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.manager && p.manager.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesManager && matchesSearch;
    });
  }, [projects, managerFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="border-l-[5px] border-pcm-red pl-4">
          <h1 className="font-display font-bold text-2xl text-pcm-charcoal tracking-tight">รายการโปรเจกต์</h1>
          <p className="text-xs text-gray-500 font-display tracking-wide mt-1">จัดการโครงการก่อสร้างทั้งหมดของคุณ</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          {projects.length > 0 && (
            <button 
              onClick={handleGlobalAnalyze} 
              disabled={isAnalyzing}
              className="btn-secondary flex items-center justify-center gap-2 text-xs py-2.5 px-4 border-pcm-red text-pcm-red hover:bg-pcm-red-alpha-5 w-full sm:w-auto"
            >
              {isAnalyzing ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              AI วิเคราะห์ภาพรวม
            </button>
          )}
          <button onClick={onAdd} className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto">
            <Plus size={18} />
            สร้างโปรเจกต์ใหม่
          </button>
        </div>
      </div>

      {/* AI Global Insights */}
      <AnimatePresence>
        {aiInsights.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-red-50 border-l-4 border-pcm-red p-5 rounded-sm shadow-sm"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-pcm-red font-display font-bold text-sm">
                <Sparkles size={18} />
                AI วิเคราะห์ภาพรวมโปรเจกต์ (Management Insights)
              </div>
              <button onClick={() => setAiInsights([])} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={18} />
              </button>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
              {aiInsights.map((insight, i) => (
                <li key={i} className="text-xs text-pcm-charcoal flex items-start gap-2 leading-relaxed">
                  <span className="text-pcm-red font-bold mt-0.5">•</span>
                  {insight}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {projects.length > 0 && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 bg-white p-4 rounded-sm shadow-sm border-l-4 border-pcm-gray">
          <div className="relative flex-1 w-full sm:min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input 
              type="text" 
              placeholder="ค้นหาชื่อโปรเจกต์, บริษัท, หรือผู้จัดการ..."
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-sm text-sm outline-hidden focus:border-pcm-red focus:bg-white transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="relative w-full sm:w-auto sm:min-w-[200px]">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <select 
              className="w-full pl-10 pr-10 py-2 bg-gray-50 border border-gray-200 rounded-sm text-sm outline-hidden appearance-none focus:border-pcm-red focus:bg-white transition-all"
              value={managerFilter}
              onChange={(e) => setManagerFilter(e.target.value)}
            >
              <option value="">ผู้จัดการทั้งหมด ({projects.length})</option>
              {managers.map(manager => {
                const count = projects.filter(p => p.manager === manager).length;
                return (
                  <option key={manager} value={manager}>{manager} ({count})</option>
                );
              })}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={14} />
          </div>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white-alpha-50 rounded-sm border-2 border-dashed border-gray-300">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-4">
            <FolderOpen size={40} />
          </div>
          <h3 className="font-display font-bold text-lg text-gray-500 tracking-widest uppercase">ยังไม่มีโปรเจกต์</h3>
          <p className="text-sm text-gray-400 mt-1">เริ่มต้นด้วยการสร้างโปรเจกต์แรกของคุณ</p>
          <button onClick={onAdd} className="btn-primary mt-6">สร้างโปรเจกต์แรก</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.length === 0 ? (
            <div className="col-span-full py-12 text-center bg-white-alpha-50 rounded-sm border-2 border-dashed border-gray-200">
              <p className="text-gray-400 font-display italic">ไม่พบโปรเจกต์ที่ตรงกับการค้นหา</p>
              <button 
                onClick={() => { setManagerFilter(''); setSearchQuery(''); }}
                className="text-pcm-red text-xs font-bold mt-2 hover:underline"
              >
                ล้างการกรองทั้งหมด
              </button>
            </div>
          ) : (
            filteredProjects.map((project) => (
            <div 
              key={project.id}
              onClick={() => onSelect(project)}
              className="group relative bg-white rounded-sm shadow-md border-l-[5px] border-pcm-red p-5 cursor-pointer transition-all hover:shadow-xl hover:-translate-y-1"
            >
              {/* Decorative background element */}
              <div className="absolute top-0 right-0 w-16 h-16 [background:linear-gradient(to_bottom_left,rgba(192,57,43,0.05),transparent)] pointer-events-none" />
              
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1 min-w-0 pr-4">
                  <h3 className="font-display font-bold text-xl text-pcm-charcoal leading-tight truncate group-hover:text-pcm-red transition-colors">
                    {project.name}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1.5 truncate">{project.company}</p>
                </div>
                <span className={cn(
                  "px-3 py-1.5 rounded-sm text-xs font-display font-bold border whitespace-nowrap",
                  statusConfig[project.status].color
                )}>
                  {statusConfig[project.status].label}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-y-4 gap-x-4 mb-6">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <MapPin size={14} className="text-pcm-red" />
                  <span className="truncate">{project.location || '-'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <User size={14} className="text-pcm-red" />
                  <span className="truncate">{project.manager || '-'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar size={14} className="text-pcm-red" />
                  <span>{new Date(project.startDate).toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: '2-digit' })}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <CheckCircle2 size={14} className="text-pcm-red" />
                  <span>{new Date(project.endDate).toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: '2-digit' })}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-gray-500 font-display">
                  <ListTodo size={14} />
                  <span>จัดการแผนงาน</span>
                </div>
                <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                  <button 
                    onClick={() => onEdit(project)}
                    className="p-2 text-gray-400 hover:text-pcm-red hover:bg-pcm-red-alpha-5 rounded-sm transition-all"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button 
                    onClick={() => onDelete(project.id)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-sm transition-all"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    )}
  </div>
);
}

function FolderOpen({ size, className }: { size?: number, className?: string }) {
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
      <path d="m6 14 1.45-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.55 6a2 2 0 0 1-1.94 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.93a2 2 0 0 1 1.66.9l.82 1.2a2 2 0 0 0 1.66.9H18a2 2 0 0 1 2 2v2" />
    </svg>
  );
}
