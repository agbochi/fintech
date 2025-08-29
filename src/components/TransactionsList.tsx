import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { ArrowUpRight, ArrowDownLeft, Smartphone, Zap, Plus, Minus } from "lucide-react";

interface Transaction {
  id: string;
  transaction_type: string;
  amount: number;
  recipient_phone: string | null;
  recipient_name: string | null;
  description: string | null;
  reference_number: string;
  status: string;
  created_at: string;
}

export const TransactionsList = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    setLoading(true);
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load transactions",
        variant: "destructive",
      });
    } else {
      setTransactions(data || []);
    }
    setLoading(false);
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'send':
        return <ArrowUpRight className="h-4 w-4 text-red-500" />;
      case 'receive':
        return <ArrowDownLeft className="h-4 w-4 text-green-500" />;
      case 'data_purchase':
        return <Smartphone className="h-4 w-4 text-blue-500" />;
      case 'bill_payment':
        return <Zap className="h-4 w-4 text-yellow-500" />;
      case 'deposit':
        return <Plus className="h-4 w-4 text-green-500" />;
      case 'withdrawal':
        return <Minus className="h-4 w-4 text-red-500" />;
      default:
        return <ArrowUpRight className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTransactionTitle = (transaction: Transaction) => {
    switch (transaction.transaction_type) {
      case 'send':
        return `Sent to ${transaction.recipient_name || transaction.recipient_phone || 'Unknown'}`;
      case 'receive':
        return `Received from ${transaction.recipient_name || transaction.recipient_phone || 'Unknown'}`;
      case 'data_purchase':
        return 'Data Purchase';
      case 'bill_payment':
        return 'Bill Payment';
      case 'deposit':
        return 'Account Deposit';
      case 'withdrawal':
        return 'Account Withdrawal';
      default:
        return 'Transaction';
    }
  };

  const isDebit = (type: string) => {
    return ['send', 'data_purchase', 'bill_payment', 'withdrawal'].includes(type);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3 bg-muted animate-pulse rounded-lg">
            <div className="w-8 h-8 bg-muted-foreground/20 rounded-full"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-muted-foreground/20 rounded w-3/4"></div>
              <div className="h-3 bg-muted-foreground/20 rounded w-1/2"></div>
            </div>
            <div className="h-4 bg-muted-foreground/20 rounded w-20"></div>
          </div>
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
          <ArrowUpRight className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="font-medium mb-2">No transactions yet</h3>
        <p className="text-sm text-muted-foreground">
          Your transactions will appear here once you start using the app
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {transactions.map((transaction) => (
        <div
          key={transaction.id}
          className="flex items-center gap-3 p-3 hover:bg-muted/50 rounded-lg transition-colors"
        >
          <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
            {getTransactionIcon(transaction.transaction_type)}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <h4 className="font-medium truncate">
                {getTransactionTitle(transaction)}
              </h4>
              <span className={`font-medium ${isDebit(transaction.transaction_type) ? 'text-red-500' : 'text-green-500'}`}>
                {isDebit(transaction.transaction_type) ? '-' : '+'}
                {formatCurrency(transaction.amount)}
              </span>
            </div>
            
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span className="truncate">
                {transaction.description || transaction.reference_number}
              </span>
              <span>
                {formatDistanceToNow(new Date(transaction.created_at), { addSuffix: true })}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};