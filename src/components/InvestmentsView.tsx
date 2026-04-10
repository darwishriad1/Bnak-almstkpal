import React from 'react';
import { motion } from 'motion/react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, PieChart, ArrowUpRight, ArrowDownRight, Target } from 'lucide-react';

const data = [
  { name: 'يناير', value: 4000 },
  { name: 'فبراير', value: 4500 },
  { name: 'مارس', value: 4200 },
  { name: 'أبريل', value: 5800 },
  { name: 'مايو', value: 5100 },
  { name: 'يونيو', value: 6500 },
];

export default function InvestmentsView() {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-6xl mx-auto"
    >
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">الاستثمار والتمويل</h1>
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl font-medium transition-colors">
          استثمار جديد
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Portfolio Summary */}
        <div className="md:col-span-2 bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <div className="flex justify-between items-start mb-8">
            <div>
              <p className="text-slate-500 mb-1">إجمالي المحفظة الاستثمارية</p>
              <h2 className="text-3xl font-bold text-slate-800">124,500.00 <span className="text-lg text-slate-500">ر.س</span></h2>
            </div>
            <div className="flex items-center gap-1 text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg font-medium">
              <ArrowUpRight className="w-4 h-4" />
              <span>+12.5%</span>
            </div>
          </div>

          <div className="h-[250px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dx={-10} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: number) => [`${value} ر.س`, 'القيمة']}
                />
                <Area type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Assets Allocation */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-6">توزيع الأصول</h2>
          <div className="space-y-6">
            {[
              { name: 'أسهم محلية', value: '45%', amount: '56,025', color: 'bg-blue-500' },
              { name: 'صناديق استثمارية', value: '30%', amount: '37,350', color: 'bg-emerald-500' },
              { name: 'صكوك وسندات', value: '15%', amount: '18,675', color: 'bg-purple-500' },
              { name: 'نقد', value: '10%', amount: '12,450', color: 'bg-slate-300' },
            ].map((asset) => (
              <div key={asset.name}>
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${asset.color}`}></div>
                    <span className="font-medium text-slate-700">{asset.name}</span>
                  </div>
                  <span className="font-bold text-slate-900">{asset.value}</span>
                </div>
                <div className="text-left text-sm text-slate-500 mb-2">{asset.amount} ر.س</div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full ${asset.color} rounded-full`} style={{ width: asset.value }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Financial Goals */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-slate-800">الأهداف المالية</h2>
          <button className="text-blue-600 text-sm font-medium hover:underline">إضافة هدف</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { name: 'شراء سيارة جديدة', target: 150000, current: 45000, icon: Target, color: 'text-blue-600', bg: 'bg-blue-50' },
            { name: 'صندوق الطوارئ', target: 50000, current: 35000, icon: Target, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          ].map((goal) => {
            const progress = (goal.current / goal.target) * 100;
            return (
              <div key={goal.name} className="p-4 border border-slate-100 rounded-2xl hover:border-blue-200 transition-colors">
                <div className="flex items-center gap-4 mb-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${goal.bg} ${goal.color}`}>
                    <goal.icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">{goal.name}</h3>
                    <p className="text-sm text-slate-500">{progress.toFixed(0)}% مكتمل</p>
                  </div>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-2">
                  <div className="h-full bg-blue-600 rounded-full transition-all duration-1000" style={{ width: `${progress}%` }}></div>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-slate-700">{goal.current.toLocaleString()} ر.س</span>
                  <span className="text-slate-500">الهدف: {goal.target.toLocaleString()} ر.س</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
