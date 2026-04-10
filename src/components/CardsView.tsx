import React, { useState } from 'react';
import { motion } from 'motion/react';
import { CreditCard, Lock, Eye, EyeOff, Settings, Plus, Snowflake } from 'lucide-react';

export default function CardsView() {
  const [showNumber, setShowNumber] = useState(false);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-4xl mx-auto"
    >
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">إدارة البطاقات</h1>
        <button className="flex items-center gap-2 text-blue-600 font-medium hover:bg-blue-50 px-4 py-2 rounded-lg transition-colors">
          <Plus className="w-5 h-5" />
          <span>طلب بطاقة جديدة</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Card Display */}
        <div className="space-y-6">
          <div className="relative w-full aspect-[1.586/1] rounded-3xl overflow-hidden shadow-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-8 flex flex-col justify-between">
            {/* Card Background Pattern */}
            <div className="absolute inset-0 opacity-10 pointer-events-none">
              <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1"/>
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
              </svg>
            </div>

            <div className="relative z-10 flex justify-between items-start">
              <div className="text-2xl font-bold tracking-wider">MADA</div>
              <CreditCard className="w-8 h-8 opacity-80" />
            </div>

            <div className="relative z-10 space-y-4">
              <div className="flex items-center gap-4">
                <div className="text-2xl tracking-[0.2em] font-mono">
                  {showNumber ? '4532 1234 5678 9012' : '•••• •••• •••• 9012'}
                </div>
                <button 
                  onClick={() => setShowNumber(!showNumber)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  {showNumber ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <div className="flex justify-between items-end">
                <div>
                  <div className="text-xs opacity-70 mb-1 uppercase tracking-wider">Card Holder</div>
                  <div className="font-medium tracking-wide">AHMED MOHAMED</div>
                </div>
                <div>
                  <div className="text-xs opacity-70 mb-1 uppercase tracking-wider">Expires</div>
                  <div className="font-medium tracking-wide">12/28</div>
                </div>
              </div>
            </div>
          </div>

          {/* Card Actions */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { name: 'تجميد البطاقة', icon: Snowflake, color: 'text-blue-600', bg: 'bg-blue-50' },
              { name: 'تغيير الرقم السري', icon: Lock, color: 'text-slate-600', bg: 'bg-slate-50' },
              { name: 'إعدادات البطاقة', icon: Settings, color: 'text-slate-600', bg: 'bg-slate-50' },
            ].map((action) => (
              <button key={action.name} className="flex flex-col items-center gap-3 p-4 rounded-2xl border border-slate-100 hover:border-blue-200 hover:bg-slate-50 transition-all">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${action.bg} ${action.color}`}>
                  <action.icon className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium text-slate-700 text-center">{action.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Card Settings & Limits */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold text-slate-800 mb-6">حدود الاستخدام</h2>
            
            <div className="space-y-6">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-slate-700">الحد اليومي للمشتريات</span>
                  <span className="text-sm font-bold text-slate-900">5,000 / 20,000 ر.س</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: '25%' }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-slate-700">السحب النقدي</span>
                  <span className="text-sm font-bold text-slate-900">1,500 / 5,000 ر.س</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: '30%' }}></div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold text-slate-800 mb-4">خيارات الأمان</h2>
            <div className="space-y-4">
              {[
                { name: 'المدفوعات عبر الإنترنت', desc: 'السماح بالشراء من المتاجر الإلكترونية', active: true },
                { name: 'المدفوعات الدولية', desc: 'السماح باستخدام البطاقة خارج المملكة', active: false },
                { name: 'المدفوعات اللاتلامسية (NFC)', desc: 'السماح بالدفع عبر تمرير البطاقة', active: true },
              ].map((setting) => (
                <div key={setting.name} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors">
                  <div>
                    <div className="font-medium text-slate-800">{setting.name}</div>
                    <div className="text-xs text-slate-500">{setting.desc}</div>
                  </div>
                  <button className={`w-12 h-6 rounded-full relative transition-colors ${setting.active ? 'bg-blue-600' : 'bg-slate-200'}`}>
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${setting.active ? 'left-1' : 'right-1'}`}></div>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
