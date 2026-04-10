import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, Search, CheckCircle2, Loader2, AlertCircle, UserCheck, Download, RefreshCw, Wallet, DollarSign, Coins } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import Logo from './Logo';
import { Receipt } from './Receipt';

type Currency = 'YER' | 'USD' | 'SAR';

interface TransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function TransferModal({ isOpen, onClose, onSuccess }: TransferModalProps) {
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('YER');
  const [recipientInput, setRecipientInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferSuccess, setTransferSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);
  
  const [recipientDetails, setRecipientDetails] = useState<{ name: string, account: string } | null>(null);
  const [receiptData, setReceiptData] = useState<any>(null);

  const receiptRef = useRef<HTMLDivElement>(null);

  const recentContacts = [
    { id: 1, name: 'سارة أحمد', account: '100200300', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sara' },
    { id: 2, name: 'محمد علي', account: '400500600', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mohamed' },
    { id: 3, name: 'خالد عمر', account: '700800900', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Khaled' },
  ];

  const handleVerifyRecipient = async () => {
    setErrorMsg('');
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      setErrorMsg('الرجاء إدخال مبلغ صحيح');
      return;
    }
    if (!recipientInput) {
      setErrorMsg('الرجاء إدخال رقم الحساب');
      return;
    }

    setIsVerifying(true);

    try {
      const recentMatch = recentContacts.find(c => c.account === recipientInput || c.name === recipientInput);
      if (recentMatch) {
        setRecipientDetails({ name: recentMatch.name, account: recentMatch.account });
        setIsVerifying(false);
        return;
      }

      const { data, error } = await supabase
        .from('app_users')
        .select('full_name, account_number')
        .eq('account_number', recipientInput)
        .single();

      if (error || !data) {
        setErrorMsg('لم يتم العثور على حساب بهذا الرقم.');
      } else {
        setRecipientDetails({ name: data.full_name, account: data.account_number });
      }
    } catch (err) {
      setErrorMsg('حدث خطأ أثناء التحقق.');
    } finally {
      setIsVerifying(false);
    }
  };

  const executeTransfer = async () => {
    setIsTransferring(true);
    try {
      const { error } = await supabase.from('transactions').insert([
        {
          title: `تحويل إلى ${recipientDetails?.name}`,
          amount: -Math.abs(Number(amount)),
          type: 'expense',
          currency: currency
        }
      ]);

      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const transactionRef = Math.floor(Math.random() * 10000000000).toString();
      const date = new Date().toLocaleString('ar-SA', { dateStyle: 'full', timeStyle: 'short' });
      
      setReceiptData({
        ref: transactionRef,
        date: date,
        amount: amount,
        currency: currency,
        recipient: recipientDetails?.name,
        account: recipientDetails?.account
      });

      setTransferSuccess(true);
      if (onSuccess) onSuccess();

    } catch (error) {
      setErrorMsg('فشلت عملية التحويل.');
    } finally {
      setIsTransferring(false);
    }
  };

  const downloadReceipt = async () => {
    if (!receiptRef.current) return;
    setIsDownloading(true);
    try {
      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false
      });
      const dataUrl = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`سند_تحويل_${receiptData.ref}.pdf`);
    } catch (err) {
      setErrorMsg('فشل إنشاء ملف PDF.');
    } finally {
      setIsDownloading(false);
    }
  };

  const currencyInfo = {
    YER: { name: 'ريال يمني', icon: Wallet, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    USD: { name: 'دولار أمريكي', icon: DollarSign, color: 'text-blue-600', bg: 'bg-blue-50' },
    SAR: { name: 'ريال سعودي', icon: Coins, color: 'text-amber-600', bg: 'bg-amber-50' },
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center p-0 md:p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-lg bg-white rounded-t-[2.5rem] md:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        dir="rtl"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <h2 className="text-xl font-bold text-slate-900">تحويل سريع</h2>
          <button 
            onClick={onClose}
            className="w-10 h-10 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center hover:bg-slate-200 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 hide-scrollbar">
          <AnimatePresence mode="wait">
            {transferSuccess ? (
              <motion.div 
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center py-4"
              >
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-8">تم التحويل بنجاح</h3>
                
                {/* Receipt */}
                <div className="mb-8 w-full flex justify-center">
                  <Receipt ref={receiptRef} data={receiptData} />
                </div>

                <div className="flex gap-3 w-full">
                  <button onClick={downloadReceipt} disabled={isDownloading} className="flex-1 bg-slate-900 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2">
                    {isDownloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                    تحميل السند
                  </button>
                  <button onClick={onClose} className="flex-1 bg-slate-100 text-slate-700 font-bold py-4 rounded-2xl">إغلاق</button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                {errorMsg && (
                  <div className="bg-rose-50 text-rose-600 p-4 rounded-2xl text-sm font-bold border border-rose-100 flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Currency Selection */}
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-3">اختر العملة</label>
                  <div className="grid grid-cols-3 gap-3">
                    {(Object.keys(currencyInfo) as Currency[]).map((cur) => {
                      const info = currencyInfo[cur];
                      const Icon = info.icon;
                      return (
                        <button
                          key={cur}
                          onClick={() => setCurrency(cur)}
                          className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all ${
                            currency === cur ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-100 bg-slate-50 text-slate-600 hover:border-slate-200'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                          <span className="text-[10px] font-bold">{cur}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Amount */}
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-3">المبلغ</label>
                  <div className="relative">
                    <input 
                      type="number" 
                      value={amount || ''}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full text-3xl font-bold text-center py-6 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-slate-900 focus:bg-white transition-all outline-none"
                      dir="ltr"
                    />
                    <span className="absolute left-6 top-1/2 -translate-y-1/2 font-bold text-slate-400">{currency}</span>
                  </div>
                </div>

                {/* Recipient */}
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-3">رقم حساب المستفيد</label>
                  <div className="relative">
                    <Search className="w-5 h-5 absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                      type="text" 
                      value={recipientInput}
                      onChange={(e) => {
                        setRecipientInput(e.target.value);
                        setRecipientDetails(null);
                      }}
                      placeholder="أدخل رقم الحساب..."
                      className="w-full pr-12 pl-4 py-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-slate-900 focus:bg-white transition-all outline-none font-bold"
                    />
                  </div>
                </div>

                {/* Recipient Details */}
                <AnimatePresence>
                  {recipientDetails && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 flex items-center gap-4">
                      <div className="w-12 h-12 bg-emerald-200 text-emerald-700 rounded-full flex items-center justify-center font-bold text-xl">
                        {recipientDetails.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 mb-0.5">
                          <UserCheck className="w-3 h-3" /> تم التحقق من الحساب
                        </p>
                        <p className="font-bold text-slate-800">{recipientDetails.name}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Action Button */}
                {!recipientDetails ? (
                  <button 
                    onClick={handleVerifyRecipient}
                    disabled={isVerifying || !amount || !recipientInput}
                    className="w-full bg-slate-900 text-white font-bold py-5 rounded-2xl flex items-center justify-center gap-2 disabled:bg-slate-200 transition-colors shadow-xl shadow-slate-900/10"
                  >
                    {isVerifying ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                    التحقق من المستفيد
                  </button>
                ) : (
                  <button 
                    onClick={executeTransfer}
                    disabled={isTransferring}
                    className="w-full bg-amber-500 text-slate-900 font-bold py-5 rounded-2xl flex items-center justify-center gap-2 disabled:bg-amber-200 transition-colors shadow-xl shadow-amber-500/20"
                  >
                    {isTransferring ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                    تأكيد وإرسال المبلغ
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
