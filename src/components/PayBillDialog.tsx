import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface BillCategory {
  id: string;
  name: string;
  category_type: string;
  provider_name: string;
}

interface PayBillDialogProps {
  children: React.ReactNode;
  onTransactionComplete?: () => void;
}

export const PayBillDialog = ({ children, onTransactionComplete }: PayBillDialogProps) => {
  const [open, setOpen] = useState(false);
  const [accountNumber, setAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [selectedBill, setSelectedBill] = useState<string>("");
  const [billCategories, setBillCategories] = useState<BillCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingBills, setFetchingBills] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchBillCategories();
    }
  }, [open]);

  const fetchBillCategories = async () => {
    setFetchingBills(true);
    const { data, error } = await supabase
      .from('bill_categories')
      .select('*')
      .eq('is_active', true)
      .order('category_type', { ascending: true });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load bill categories",
        variant: "destructive",
      });
    } else {
      setBillCategories(data || []);
    }
    setFetchingBills(false);
  };

  const handlePayBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountNumber || !amount || !selectedBill) return;

    setLoading(true);
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to pay bills",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      const selectedCategory = billCategories.find(bill => bill.id === selectedBill);
      if (!selectedCategory) {
        toast({
          title: "Error",
          description: "Please select a valid bill category",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Check current balance
      const { data: profile } = await supabase
        .from('profiles')
        .select('account_balance')
        .eq('id', user.id)
        .single();

      if (!profile || profile.account_balance < parseFloat(amount)) {
        toast({
          title: "Insufficient Balance",
          description: "You don't have enough funds to pay this bill",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Create transaction record
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          transaction_type: 'bill_payment',
          amount: parseFloat(amount),
          description: `${selectedCategory.name} payment for account ${accountNumber}`,
          recipient_name: selectedCategory.provider_name,
        });

      if (transactionError) throw transactionError;

      // Update user balance
      const { error: balanceError } = await supabase
        .from('profiles')
        .update({ 
          account_balance: profile.account_balance - parseFloat(amount) 
        })
        .eq('id', user.id);

      if (balanceError) throw balanceError;

      toast({
        title: "Bill Payment Successful",
        description: `₦${amount} paid for ${selectedCategory.name}`,
      });

      // Reset form
      setAccountNumber("");
      setAmount("");
      setSelectedBill("");
      setOpen(false);
      
      if (onTransactionComplete) {
        onTransactionComplete();
      }
    } catch (error: any) {
      toast({
        title: "Payment Failed",
        description: error.message || "Something went wrong",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  const selectedCategory = billCategories.find(bill => bill.id === selectedBill);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pay Bills</DialogTitle>
          <DialogDescription>
            Pay your utility bills and subscriptions
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handlePayBill} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bill-category">Bill Category</Label>
            {fetchingBills ? (
              <div className="p-2 text-center text-muted-foreground">Loading categories...</div>
            ) : (
              <Select value={selectedBill} onValueChange={setSelectedBill} required>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a bill category" />
                </SelectTrigger>
                <SelectContent>
                  {billCategories.map((bill) => (
                    <SelectItem key={bill.id} value={bill.id}>
                      <div className="flex flex-col items-start">
                        <span className="font-medium">{bill.name}</span>
                        <span className="text-sm text-muted-foreground">{bill.provider_name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="account-number">Account/Meter Number</Label>
            <Input
              id="account-number"
              placeholder="e.g., 123456789"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bill-amount">Amount (₦)</Label>
            <Input
              id="bill-amount"
              type="number"
              step="0.01"
              min="1"
              placeholder="e.g., 5000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          {selectedCategory && (
            <div className="bg-muted p-3 rounded-lg space-y-1">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Provider:</span>
                <span className="text-sm font-medium">{selectedCategory.provider_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Service:</span>
                <span className="text-sm font-medium">{selectedCategory.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Type:</span>
                <span className="text-sm font-medium capitalize">{selectedCategory.category_type}</span>
              </div>
              {amount && (
                <div className="flex justify-between border-t pt-2">
                  <span className="text-sm font-medium">Amount:</span>
                  <span className="text-sm font-bold">₦{amount}</span>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !selectedBill} className="flex-1">
              {loading ? "Processing..." : "Pay Bill"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};