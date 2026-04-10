import React, { useState } from 'react';
import { motion } from 'motion/react';
import { MessageSquare, PhoneCall, Mail, FileQuestion, Send, Headset } from 'lucide-react';

export default function SupportView() {
  const [message, setMessage] = useState('');

  const faqs = [
    { q: 'كيف يمكنني تغيير الرقم السري للبطاقة؟', a: 'يمكنك تغيير الرقم السري من خلال قسم "البطاقات" ثم اختيار "تغيير الرقم السري" واتباع التعليمات.' },
    { q: 'ما هي رسوم التحويل الدولي؟', a: 'تختلف الرسوم حسب بلد المستفيد والمبلغ المحول. يمكنك معرفة الرسوم الدقيقة قبل تأكيد عملية التحويل.' },
    { q: 'كيف أفتح حساب استثماري؟', a: 'من خلال قسم "الاستثمار"، اضغط على "استثمار جديد" وسنقوم بتوجيهك لفتح محفظة استثمارية في دقائق.' },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-4xl mx-auto"
    >
      <h1 className="text-2xl font-bold text-slate-800 mb-6">الدعم الفني والمساعدة</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {[
          { name: 'محادثة فورية', desc: 'متاح 24/7', icon: MessageSquare, color: 'text-blue-600', bg: 'bg-blue-50' },
          { name: 'اتصل بنا', desc: '800-123-4567', icon: PhoneCall, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { name: 'البريد الإلكتروني', desc: 'support@bank.com', icon: Mail, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((contact) => (
          <button key={contact.name} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center gap-3 hover:border-blue-500 transition-colors group">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center ${contact.bg} ${contact.color} group-hover:scale-110 transition-transform`}>
              <contact.icon className="w-6 h-6" />
            </div>
            <div className="text-center">
              <div className="font-bold text-slate-800">{contact.name}</div>
              <div className="text-sm text-slate-500">{contact.desc}</div>
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chat Interface */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 flex flex-col h-[400px] overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white">
              <Headset className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-slate-800">المساعد الذكي</div>
              <div className="text-xs text-emerald-600 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                متصل الآن
              </div>
            </div>
          </div>
          
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/50">
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-600 shrink-0 flex items-center justify-center text-white">
                <Headset className="w-4 h-4" />
              </div>
              <div className="bg-white p-3 rounded-2xl rounded-tr-none shadow-sm border border-slate-100 text-sm text-slate-700">
                مرحباً بك في بنك المستقبل. كيف يمكنني مساعدتك اليوم؟
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-slate-100 bg-white">
            <div className="relative">
              <input 
                type="text" 
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="اكتب رسالتك هنا..." 
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 transition-all outline-none"
              />
              <button className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                <Send className="w-5 h-5 rotate-180" />
              </button>
            </div>
          </div>
        </div>

        {/* FAQs */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-6">
            <FileQuestion className="w-6 h-6 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-800">الأسئلة الشائعة</h2>
          </div>
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div key={index} className="p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer">
                <h3 className="font-bold text-slate-800 mb-2">{faq.q}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
          <button className="w-full mt-6 text-blue-600 font-medium hover:underline text-center">
            عرض كل الأسئلة الشائعة
          </button>
        </div>
      </div>
    </motion.div>
  );
}
