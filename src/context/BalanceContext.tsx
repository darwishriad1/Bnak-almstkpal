import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface Balances {
  YER: number;
  USD: number;
  SAR: number;
  EUR: number;
  AED: number;
  EGP: number;
}

interface BalanceContextType {
  balances: Balances;
  updateBalance: (currency: keyof Balances, amount: number) => void;
  setAllBalances: (balances: Balances) => void;
  refreshBalances: () => Promise<void>;
}

const initialBalances: Balances = {
  YER: 500000.00,
  USD: 1000.00,
  SAR: 5000.00,
  EUR: 1000.00,
  AED: 5000.00,
  EGP: 10000.00,
};

const BalanceContext = createContext<BalanceContextType | undefined>(undefined);

export function BalanceProvider({ children }: { children: React.ReactNode }) {
  const [balances, setBalances] = useState<Balances>(initialBalances);

  const refreshBalances = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('amount, currency');
      
      if (error) throw error;

      if (data) {
        const newBalances = { ...initialBalances };
        data.forEach((tx: any) => {
          const currency = tx.currency || 'YER'; // Default to YER if not specified
          if (newBalances[currency as keyof Balances] !== undefined) {
            newBalances[currency as keyof Balances] += Number(tx.amount);
          }
        });
        setBalances(newBalances);
      }
    } catch (error) {
      console.error('Error fetching transactions for balances:', error);
    }
  };

  useEffect(() => {
    refreshBalances();
    
    // Subscribe to real-time changes on transactions table
    const channel = supabase
      .channel('transactions_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => {
        refreshBalances();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const updateBalance = (currency: keyof Balances, amount: number) => {
    // Optimistic update
    setBalances(prev => ({
      ...prev,
      [currency]: prev[currency] + amount
    }));
  };

  const setAllBalances = (newBalances: Balances) => {
    setBalances(newBalances);
  };

  return (
    <BalanceContext.Provider value={{ balances, updateBalance, setAllBalances, refreshBalances }}>
      {children}
    </BalanceContext.Provider>
  );
}

export function useBalances() {
  const context = useContext(BalanceContext);
  if (context === undefined) {
    throw new Error('useBalances must be used within a BalanceProvider');
  }
  return context;
}
