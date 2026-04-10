import React, { forwardRef } from 'react';
import { Wallet } from 'lucide-react';

interface ReceiptProps {
  data: {
    ref: string;
    date: string;
    amount: string;
    currency: string;
    recipient: string;
    account: string;
    senderName?: string;
  };
}

export const Receipt = forwardRef<HTMLDivElement, ReceiptProps>(({ data }, ref) => {
  return (
    <div 
      ref={ref} 
      className="w-full bg-white rounded-xl overflow-hidden relative"
      style={{ 
        boxShadow: '0 0 0 1px rgba(0,0,0,0.05), 0 10px 30px -10px rgba(0,0,0,0.1)',
        width: '400px', // Fixed width for consistent rendering
        maxWidth: '100%',
        margin: '0 auto'
      }}
    >
      {/* Top Accent */}
      <div className="h-3 bg-slate-900 w-full"></div>
      
      {/* Watermark */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
        <Wallet className="w-64 h-64" />
      </div>

      <div className="p-8 relative z-10">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center text-white">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-black text-xl text-slate-900 leading-tight">بنك المستقبل</h2>
              <p className="text-xs font-bold text-slate-500 tracking-wider">FUTURE BANK</p>
            </div>
          </div>
          <div className="text-left">
            <div className="inline-block border-2 border-slate-900 text-slate-900 font-black text-sm px-3 py-1 rounded-lg mb-1">
              سند تحويل مالي
            </div>
            <p className="text-[10px] text-slate-500 font-mono mt-1" dir="ltr">REF: {data.ref}</p>
          </div>
        </div>

        {/* Amount Section */}
        <div className="bg-slate-50 rounded-2xl p-6 mb-8 text-center border border-slate-100">
          <p className="text-sm font-bold text-slate-500 mb-2">مبلغ التحويل</p>
          <div className="flex items-center justify-center gap-2">
            <span className="text-4xl font-black text-slate-900 tracking-tight" dir="ltr">
              {Number(data.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xl font-bold text-slate-400 mt-2">{data.currency}</span>
          </div>
        </div>

        {/* Details Grid */}
        <div className="space-y-5">
          <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <span className="text-sm font-bold text-slate-500">اسم المستفيد</span>
            <span className="text-base font-black text-slate-900">{data.recipient}</span>
          </div>
          
          <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <span className="text-sm font-bold text-slate-500">رقم الحساب</span>
            <span className="text-base font-mono font-bold text-slate-900 tracking-wider">{data.account}</span>
          </div>

          {data.senderName && (
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <span className="text-sm font-bold text-slate-500">المرسل</span>
              <span className="text-base font-black text-slate-900">{data.senderName}</span>
            </div>
          )}

          <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <span className="text-sm font-bold text-slate-500">التاريخ والوقت</span>
            <span className="text-sm font-bold text-slate-900">{data.date}</span>
          </div>

          <div className="flex justify-between items-center pb-2">
            <span className="text-sm font-bold text-slate-500">حالة العملية</span>
            <div className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
              <span className="text-sm font-bold">ناجحة ومكتملة</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-10 pt-6 border-t-2 border-dashed border-slate-200">
          <div className="flex justify-between items-end">
            <div>
              <p className="text-[10px] font-bold text-slate-400 mb-1">تم إصدار هذا السند إلكترونياً</p>
              <p className="text-[10px] font-bold text-slate-400">لا يحتاج إلى ختم أو توقيع معتمد</p>
            </div>
            {/* Fake QR Code / Stamp area */}
            <div className="w-16 h-16 border-2 border-slate-200 rounded-lg flex items-center justify-center opacity-50">
              <div className="w-12 h-12 border border-slate-300 rounded flex items-center justify-center">
                <div className="w-8 h-8 bg-slate-200 rounded-sm"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

Receipt.displayName = 'Receipt';
