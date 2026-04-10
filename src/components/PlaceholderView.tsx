import React from 'react';
import { motion } from 'motion/react';
import { Construction } from 'lucide-react';

export default function PlaceholderView({ title }: { title: string }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center h-[60vh] bg-white rounded-3xl shadow-sm border border-slate-100 p-8 text-center"
    >
      <div className="w-24 h-24 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mb-6">
        <Construction className="w-12 h-12" />
      </div>
      <h2 className="text-3xl font-bold text-slate-800 mb-4">{title}</h2>
      <p className="text-slate-500 max-w-md text-lg leading-relaxed">
        هذا القسم قيد التطوير حالياً. نحن نعمل بجد لإضافة المزيد من الميزات لتجربة مصرفية متكاملة وأفضل قريباً.
      </p>
    </motion.div>
  );
}
