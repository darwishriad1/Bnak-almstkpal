import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Filter, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Calendar, 
  DollarSign,
  Loader2,
  X,
  Download
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  currency?: string;
  created_at: string;
}

export default function TransactionsView() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');

  useEffect(() => {
    fetchTransactions();

    const channel = supabase
      .channel('transactions_view_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => {
        fetchTransactions();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setTransactions(data);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
      // Search filter
      const matchesSearch = tx.title?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
      
      // Type filter
      const matchesType = filterType === 'all' || tx.type === filterType;
      
      // Date filter
      const txDate = new Date(tx.created_at).getTime();
      const fromDate = dateFrom ? new Date(dateFrom).getTime() : 0;
      const toDate = dateTo ? new Date(dateTo).getTime() + 86400000 : Infinity; // Add 1 day to include the end date fully
      const matchesDate = txDate >= fromDate && txDate <= toDate;
      
      // Amount filter
      const absAmount = Math.abs(tx.amount);
      const min = minAmount ? parseFloat(minAmount) : 0;
      const max = maxAmount ? parseFloat(maxAmount) : Infinity;
      const matchesAmount = absAmount >= min && absAmount <= max;

      return matchesSearch && matchesType && matchesDate && matchesAmount;
    });
  }, [transactions, searchQuery, filterType, dateFrom, dateTo, minAmount, maxAmount]);

  const clearFilters = () => {
    setSearchQuery('');
    setFilterType('all');
    setDateFrom('');
    setDateTo('');
    setMinAmount('');
    setMaxAmount('');
  };

  const exportToCSV = () => {
    if (filteredTransactions.length === 0) return;

    const headers = ['ID', 'Title', 'Amount', 'Type', 'Currency', 'Date'];
    
    const rows = filteredTransactions.map(tx => {
      const date = new Date(tx.created_at).toLocaleString('ar-SA', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
      
      const title = `"${(tx.title || '').replace(/"/g, '""')}"`;
      const type = tx.type === 'income' ? 'إيداع' : 'سحب';
      
      return [
        tx.id,
        title,
        tx.amount,
        type,
        tx.currency || 'YER',
        `"${date}"`
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    
    // Add BOM for UTF-8 to ensure Excel reads Arabic correctly
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `transactions_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeFiltersCount = [
    filterType !== 'all',
    dateFrom !== '',
    dateTo !== '',
    minAmount !== '',
    maxAmount !== ''
  ].filter(Boolean).length;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">سجل العمليات</h1>
          <p className="text-slate-500 text-sm mt-1">عرض وتصفية جميع حركاتك المالية</p>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-64">
            <Search className="w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="بحث عن عملية..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none transition-all text-sm"
            />
          </div>
          <button 
            onClick={exportToCSV}
            disabled={filteredTransactions.length === 0}
            title="تصدير إلى CSV"
            className="p-2.5 rounded-xl border transition-colors bg-white text-slate-600 border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2.5 rounded-xl border transition-colors relative ${showFilters || activeFiltersCount > 0 ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
          >
            <Filter className="w-5 h-5" />
            {activeFiltersCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white">
                {activeFiltersCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showFilters && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 mb-2">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-slate-800 text-sm">تصفية متقدمة</h3>
                {activeFiltersCount > 0 && (
                  <button onClick={clearFilters} className="text-xs text-rose-500 font-medium hover:text-rose-600 flex items-center gap-1">
                    <X className="w-3 h-3" /> مسح الكل
                  </button>
                )}
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Type Filter */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500">نوع العملية</label>
                  <div className="flex bg-slate-100 p-1 rounded-lg">
                    <button 
                      onClick={() => setFilterType('all')}
                      className={`flex-1 text-xs py-1.5 rounded-md font-medium transition-colors ${filterType === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      الكل
                    </button>
                    <button 
                      onClick={() => setFilterType('income')}
                      className={`flex-1 text-xs py-1.5 rounded-md font-medium transition-colors ${filterType === 'income' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      إيداع
                    </button>
                    <button 
                      onClick={() => setFilterType('expense')}
                      className={`flex-1 text-xs py-1.5 rounded-md font-medium transition-colors ${filterType === 'expense' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      سحب
                    </button>
                  </div>
                </div>

                {/* Date Filter */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500">التاريخ</label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Calendar className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="date" 
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className="w-full pl-2 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-slate-400"
                      />
                    </div>
                    <span className="text-slate-400 text-xs">-</span>
                    <div className="relative flex-1">
                      <Calendar className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="date" 
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        className="w-full pl-2 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-slate-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Amount Filter */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500">المبلغ</label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <DollarSign className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="number" 
                        placeholder="من"
                        value={minAmount}
                        onChange={(e) => setMinAmount(e.target.value)}
                        className="w-full pl-2 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-slate-400"
                      />
                    </div>
                    <span className="text-slate-400 text-xs">-</span>
                    <div className="relative flex-1">
                      <DollarSign className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="number" 
                        placeholder="إلى"
                        value={maxAmount}
                        onChange={(e) => setMaxAmount(e.target.value)}
                        className="w-full pl-2 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-slate-400"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-slate-400 animate-spin mb-4" />
            <p className="text-slate-500 font-medium">جاري تحميل العمليات...</p>
          </div>
        ) : filteredTransactions.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filteredTransactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors group">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                    tx.type === 'income' ? 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100' : 'bg-slate-100 text-slate-700 group-hover:bg-slate-200'
                  }`}>
                    {tx.type === 'income' ? <ArrowDownLeft className="w-6 h-6" /> : <ArrowUpRight className="w-6 h-6" />}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-sm mb-0.5">{tx.title || (tx.type === 'expense' ? 'سحب نقدي' : 'إيداع نقدي')}</p>
                    <p className="text-xs text-slate-500 font-medium">
                      {new Date(tx.created_at).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })} • {new Date(tx.created_at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                <div className={`font-bold text-base flex items-center gap-1 ${tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'}`}>
                  <span dir="ltr">{tx.type === 'income' ? '+' : '-'}{Math.abs(tx.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  <span className="text-xs">{tx.currency || 'YER'}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-1">لا توجد عمليات</h3>
            <p className="text-slate-500 text-sm max-w-xs">لم نتمكن من العثور على أي عمليات تطابق معايير البحث الخاصة بك.</p>
            {activeFiltersCount > 0 && (
              <button 
                onClick={clearFilters}
                className="mt-4 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors"
              >
                مسح التصفية
              </button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
