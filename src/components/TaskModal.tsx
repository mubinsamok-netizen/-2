import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { Task, TaskStatus, Priority } from '../types';
import { motion } from 'motion/react';
import { differenceInDays } from 'date-fns';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (t: Task) => void;
  task?: Task;
  projectId: string;
}

export default function TaskModal({ isOpen, onClose, onSave, task, projectId }: TaskModalProps) {
  const [formData, setFormData] = useState<Partial<Task>>({
    taskName: '',
    category: 'general',
    assignee: '',
    trade: '',
    startDate: '',
    endDate: '',
    duration: '',
    progress: 0,
    status: 'NOT_STARTED',
    priority: 'MEDIUM',
    notes: ''
  });

  useEffect(() => {
    if (task) {
      setFormData(task);
    } else {
      setFormData({
        taskName: '',
        category: 'general',
        assignee: '',
        trade: '',
        startDate: '',
        endDate: '',
        duration: '',
        progress: 0,
        status: 'NOT_STARTED',
        priority: 'MEDIUM',
        notes: ''
      });
    }
  }, [task, isOpen]);

  useEffect(() => {
    if (formData.startDate && formData.endDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      const diff = differenceInDays(end, start) + 1;
      setFormData(prev => ({ ...prev, duration: diff > 0 ? diff.toString() : '' }));
    }
  }, [formData.startDate, formData.endDate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.taskName || !formData.startDate || !formData.endDate) return;

    const newTask: Task = {
      id: task?.id || `TSK_${Date.now()}`,
      projectId,
      taskName: formData.taskName!,
      category: formData.category || 'general',
      assignee: formData.assignee || '',
      trade: formData.trade || '',
      startDate: formData.startDate!,
      endDate: formData.endDate!,
      duration: formData.duration || '',
      progress: Number(formData.progress) || 0,
      status: formData.status as TaskStatus,
      priority: formData.priority as Priority,
      notes: formData.notes || '',
      createdAt: task?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    onSave(newTask);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black-alpha-60 backdrop-blur-xs"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-2xl bg-white rounded-sm shadow-2xl overflow-hidden border-t-4 border-pcm-red"
      >
        <div className="bg-pcm-dark px-6 py-4 flex items-center justify-between">
          <h2 className="font-display font-bold text-white tracking-widest text-lg uppercase flex items-center gap-2">
            <span className="text-pcm-red">🔨</span>
            {task ? 'แก้ไขงาน' : 'เพิ่มงานใหม่'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 max-h-[calc(100vh-140px)] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="form-label-pcm">ชื่องาน *</label>
              <input 
                required
                className="form-input-pcm" 
                placeholder="เช่น งานเทพื้นคอนกรีต ชั้น 1"
                value={formData.taskName}
                onChange={e => setFormData({ ...formData, taskName: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label-pcm">หมวดหมู่งาน</label>
              <select 
                className="form-input-pcm"
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
              >
                <option value="foundation">งานฐานราก</option>
                <option value="structure">งานโครงสร้าง</option>
                <option value="roofing">งานหลังคา</option>
                <option value="mep">งานระบบ MEP</option>
                <option value="finishing">งานตกแต่งภายใน</option>
                <option value="exterior">งานภายนอก</option>
                <option value="inspection">งานตรวจสอบ</option>
                <option value="general">งานทั่วไป</option>
              </select>
            </div>
            <div>
              <label className="form-label-pcm">ช่าง/ทีมงาน</label>
              <input 
                className="form-input-pcm" 
                placeholder="ชื่อช่างหรือทีมงาน"
                value={formData.assignee}
                onChange={e => setFormData({ ...formData, assignee: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label-pcm">ประเภทช่าง/อาชีพ</label>
              <input 
                className="form-input-pcm" 
                placeholder="เช่น ช่างเหล็ก, ช่างไฟฟ้า"
                value={formData.trade}
                onChange={e => setFormData({ ...formData, trade: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label-pcm">วันเริ่มต้น *</label>
              <input 
                required
                type="date" 
                className="form-input-pcm"
                value={formData.startDate}
                onChange={e => setFormData({ ...formData, startDate: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label-pcm">วันสิ้นสุด *</label>
              <input 
                required
                type="date" 
                className="form-input-pcm"
                value={formData.endDate}
                onChange={e => setFormData({ ...formData, endDate: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label-pcm">ระยะเวลา (วัน)</label>
              <input 
                readOnly
                className="form-input-pcm bg-gray-50" 
                placeholder="คำนวณอัตโนมัติ"
                value={formData.duration}
              />
            </div>
            <div>
              <label className="form-label-pcm">ความคืบหน้า (%)</label>
              <div className="flex items-center gap-3">
                <input 
                  type="range"
                  min="0"
                  max="100"
                  className="flex-1 accent-pcm-red"
                  value={formData.progress}
                  onChange={e => setFormData({ ...formData, progress: Number(e.target.value) })}
                />
                <span className="w-12 text-center font-mono font-bold text-pcm-red">{formData.progress}%</span>
              </div>
            </div>
            <div>
              <label className="form-label-pcm">สถานะ</label>
              <select 
                className="form-input-pcm"
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as TaskStatus })}
              >
                <option value="NOT_STARTED">ยังไม่เริ่ม</option>
                <option value="IN_PROGRESS">กำลังดำเนินการ</option>
                <option value="COMPLETED">เสร็จแล้ว</option>
                <option value="DELAYED">ล่าช้า</option>
                <option value="ON_HOLD">หยุดชั่วคราว</option>
              </select>
            </div>
            <div>
              <label className="form-label-pcm">ลำดับความสำคัญ</label>
              <select 
                className="form-input-pcm"
                value={formData.priority}
                onChange={e => setFormData({ ...formData, priority: e.target.value as Priority })}
              >
                <option value="LOW">ต่ำ</option>
                <option value="MEDIUM">ปานกลาง</option>
                <option value="HIGH">สูง</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="form-label-pcm">หมายเหตุ</label>
              <textarea 
                className="form-input-pcm min-h-[80px]" 
                placeholder="หมายเหตุเพิ่มเติม..."
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>
          </div>

          <div className="mt-8 pt-6 border-t flex justify-end gap-3">
            <button type="button" onClick={onClose} className="btn-secondary">ยกเลิก</button>
            <button type="submit" className="btn-primary flex items-center gap-2">
              <Save size={18} />
              บันทึกงาน
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
