import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { Project, ProjectStatus } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface ProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (p: Project) => void;
  project?: Project;
}

export default function ProjectModal({ isOpen, onClose, onSave, project }: ProjectModalProps) {
  const [formData, setFormData] = useState<Partial<Project>>({
    name: '',
    company: '',
    location: '',
    startDate: '',
    endDate: '',
    budget: '',
    manager: '',
    status: 'PLANNING'
  });

  useEffect(() => {
    if (project) {
      setFormData(project);
    } else {
      setFormData({
        name: '',
        company: '',
        location: '',
        startDate: '',
        endDate: '',
        budget: '',
        manager: '',
        status: 'PLANNING'
      });
    }
  }, [project, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.startDate || !formData.endDate) return;

    const newProject: Project = {
      id: project?.id || `PRJ_${Date.now()}`,
      name: formData.name!,
      company: formData.company || '',
      location: formData.location || '',
      startDate: formData.startDate!,
      endDate: formData.endDate!,
      budget: formData.budget || '',
      manager: formData.manager || '',
      status: formData.status as ProjectStatus,
      createdAt: project?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    onSave(newProject);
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
            <span className="text-pcm-red">🏗</span>
            {project ? 'แก้ไขโปรเจกต์' : 'สร้างโปรเจกต์ใหม่'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 max-h-[calc(100vh-140px)] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="form-label-pcm">ชื่อโปรเจกต์ *</label>
              <input 
                required
                className="form-input-pcm" 
                placeholder="เช่น อาคาร A ชั้น 1-5"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label-pcm">ชื่อหน่วยงาน/บริษัท</label>
              <input 
                className="form-input-pcm" 
                placeholder="ชื่อเจ้าของโปรเจกต์"
                value={formData.company}
                onChange={e => setFormData({ ...formData, company: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label-pcm">สถานที่</label>
              <input 
                className="form-input-pcm" 
                placeholder="ที่ตั้งโปรเจกต์"
                value={formData.location}
                onChange={e => setFormData({ ...formData, location: e.target.value })}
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
              <label className="form-label-pcm">งบประมาณ (บาท)</label>
              <input 
                type="number" 
                className="form-input-pcm" 
                placeholder="0"
                value={formData.budget}
                onChange={e => setFormData({ ...formData, budget: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label-pcm">ผู้จัดการโปรเจกต์</label>
              <input 
                className="form-input-pcm" 
                placeholder="ชื่อวิศวกร/PM"
                value={formData.manager}
                onChange={e => setFormData({ ...formData, manager: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <label className="form-label-pcm">สถานะ</label>
              <select 
                className="form-input-pcm"
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as ProjectStatus })}
              >
                <option value="PLANNING">วางแผน</option>
                <option value="ACTIVE">กำลังดำเนินการ</option>
                <option value="ON_HOLD">หยุดชั่วคราว</option>
                <option value="COMPLETED">เสร็จสิ้น</option>
              </select>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t flex justify-end gap-3">
            <button type="button" onClick={onClose} className="btn-secondary">ยกเลิก</button>
            <button type="submit" className="btn-primary flex items-center gap-2">
              <Save size={18} />
              บันทึกข้อมูล
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
