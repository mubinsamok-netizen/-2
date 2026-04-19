import React, { useState, useEffect } from 'react';
import { 
  FolderOpen, 
  CalendarDays, 
  ChartGantt, 
  LayoutDashboard, 
  Plus, 
  ArrowLeft,
  FileSpreadsheet,
  FileText,
  Clock,
  LogOut,
  User,
  Settings
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Project, Task } from './types';
import ProjectList from './components/ProjectList';
import ScheduleView from './components/ScheduleView';
import GanttChart from './components/GanttChart';
import Dashboard from './components/Dashboard';
import ProjectModal from './components/ProjectModal';
import TaskModal from './components/TaskModal';
import ConfirmModal from './components/ConfirmModal';
import { cn } from './lib/utils';

import { db, handleFirestoreError, OperationType } from './firebase';
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, getDocs, writeBatch } from 'firebase/firestore';

export default function App() {
  const [activeView, setActiveView] = useState<'projects' | 'schedule' | 'gantt' | 'dashboard'>('projects');
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | undefined>();
  const [editingTask, setEditingTask] = useState<Task | undefined>();
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Confirmation state
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Real-time Projects
  useEffect(() => {
    const q = query(collection(db, 'projects'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projectsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project));
      setProjects(projectsData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'projects');
    });

    return () => unsubscribe();
  }, []);

  // Real-time Tasks
  useEffect(() => {
    if (!currentProject) {
      setTasks([]);
      return;
    }

    const q = query(collection(db, 'tasks'), where('projectId', '==', currentProject.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tasksData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
      setTasks(tasksData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    });

    return () => unsubscribe();
  }, [currentProject]);

  const handleSelectProject = (project: Project) => {
    setCurrentProject(project);
    setActiveView('schedule');
  };

  const handleSaveProject = async (project: Project) => {
    try {
      const projectData = { ...project };
      if (editingProject) {
        const { id, ...data } = projectData;
        await updateDoc(doc(db, 'projects', id), data);
      } else {
        const { id, ...data } = projectData;
        await addDoc(collection(db, 'projects'), data);
      }
      setIsProjectModalOpen(false);
      setEditingProject(undefined);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'projects');
    }
  };

  const handleDeleteProject = async (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'ลบโปรเจกต์',
      message: 'คุณแน่ใจหรือไม่ว่าต้องการลบโปรเจกต์นี้? ข้อมูลแผนงานทั้งหมดในโปรเจกต์จะถูกลบไปด้วยและไม่สามารถกู้คืนได้',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'projects', id));
          // Also delete tasks
          const q = query(collection(db, 'tasks'), where('projectId', '==', id));
          const taskSnap = await getDocs(q);
          const batch = writeBatch(db);
          taskSnap.docs.forEach(d => batch.delete(d.ref));
          await batch.commit();
          
          if (currentProject?.id === id) setCurrentProject(null);
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, 'projects');
        }
      }
    });
  };

  const handleSaveTask = async (task: Task) => {
    if (!currentProject) return;
    try {
      const taskData = { ...task, projectId: currentProject.id };
      if (editingTask) {
        const { id, ...data } = taskData;
        await updateDoc(doc(db, 'tasks', id), data);
      } else {
        const { id, ...data } = taskData;
        // Set order for new tasks to be at the end
        const maxOrder = tasks.reduce((max, t) => Math.max(max, t.order ?? 0), -1);
        await addDoc(collection(db, 'tasks'), { ...data, order: maxOrder + 1 });
      }
      setIsTaskModalOpen(false);
      setEditingTask(undefined);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'tasks');
    }
  };

  const handleReorderTasks = async (reorderedTasks: Task[]) => {
    try {
      const batch = writeBatch(db);
      reorderedTasks.forEach((task, index) => {
        const taskRef = doc(db, 'tasks', task.id);
        batch.update(taskRef, { order: index });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'tasks');
    }
  };

  const handleDeleteTask = async (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'ลบงาน',
      message: 'คุณแน่ใจหรือไม่ว่าต้องการลบงานนี้ออกจากแผนงาน?',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'tasks', id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, 'tasks');
        }
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="[background:linear-gradient(to_bottom_right,#1a1a1a,#2c1810,#1a1a1a)] border-b-[3px] border-pcm-red shadow-2xl z-50">
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative w-12 h-12 flex items-center justify-center [background:linear-gradient(to_bottom_right,#d35400,#8B1a10)] rounded-sm overflow-hidden">
              <span className="font-display font-extrabold text-2xl text-white">P</span>
              <div className="absolute inset-0 border-[1.5px] border-white-alpha-20 pointer-events-none" />
            </div>
            <div>
              <div className="font-display font-bold text-white tracking-widest text-lg leading-none">PICHAYAMONGKOL</div>
              <div className="font-display text-red-400 tracking-widest text-[10px] font-semibold uppercase mt-0.5">Construction Co.,Ltd.</div>
            </div>
          </div>

          <div className="flex items-center gap-8">
            <div className="hidden md:flex flex-col items-center">
              <div className="font-mono font-semibold text-lg text-white tracking-widest">
                {currentTime.toLocaleTimeString('th-TH', { hour12: false })}
              </div>
              <div className="text-[10px] text-gray-500 font-display tracking-widest uppercase">
                {currentTime.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' })}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-pcm-red-alpha-20 border border-pcm-red-alpha-40 flex items-center justify-center text-pcm-red overflow-hidden">
                <User size={16} />
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="px-6 flex items-center gap-1 border-t border-white-alpha-10 overflow-x-auto no-scrollbar">
          {[
            { id: 'projects', label: 'โปรเจกต์', icon: FolderOpen },
            { id: 'schedule', label: 'แผนงาน', icon: CalendarDays, disabled: !currentProject },
            { id: 'gantt', label: 'Gantt Chart', icon: ChartGantt, disabled: !currentProject },
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, disabled: !currentProject },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => !tab.disabled && setActiveView(tab.id as any)}
              disabled={tab.disabled}
              className={cn(
                "flex items-center gap-2 px-5 py-3 font-display font-medium text-xs tracking-wider transition-all border-b-[3px]",
                activeView === tab.id 
                  ? "text-white border-pcm-red" 
                  : "text-gray-500 border-transparent hover:text-gray-300",
                tab.disabled && "opacity-30 cursor-not-allowed"
              )}
            >
              <tab.icon size={14} />
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-3 sm:p-4 md:p-6 relative max-w-[1600px] mx-auto w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {activeView === 'projects' && (
              <ProjectList 
                projects={projects} 
                onSelect={handleSelectProject}
                onAdd={() => { setEditingProject(undefined); setIsProjectModalOpen(true); }}
                onEdit={(p) => { setEditingProject(p); setIsProjectModalOpen(true); }}
                onDelete={handleDeleteProject}
              />
            )}
            {activeView === 'schedule' && currentProject && (
              <ScheduleView 
                project={currentProject}
                tasks={tasks}
                onBack={() => setActiveView('projects')}
                onAddTask={() => { setEditingTask(undefined); setIsTaskModalOpen(true); }}
                onEditTask={(t) => { setEditingTask(t); setIsTaskModalOpen(true); }}
                onDeleteTask={handleDeleteTask}
                onReorderTasks={handleReorderTasks}
              />
            )}
            {activeView === 'gantt' && currentProject && (
              <GanttChart 
                project={currentProject}
                tasks={tasks}
              />
            )}
            {activeView === 'dashboard' && currentProject && (
              <Dashboard 
                project={currentProject}
                tasks={tasks}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Modals */}
      <ProjectModal 
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleSaveProject}
        project={editingProject}
      />
      <TaskModal 
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSave={handleSaveTask}
        task={editingTask}
        projectId={currentProject?.id || ''}
      />

      <ConfirmModal 
        isOpen={confirmConfig.isOpen}
        onClose={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmConfig.onConfirm}
        title={confirmConfig.title}
        message={confirmConfig.message}
      />

      {/* Watermark */}
      <div className="fixed bottom-3 left-4 font-display text-[10px] text-gray-400 tracking-widest pointer-events-none opacity-50">
        PICHAYAMONGKOL CONSTRUCTION Co.,Ltd. © 2026
      </div>
    </div>
  );
}
