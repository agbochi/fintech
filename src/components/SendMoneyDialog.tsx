import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface SendMoneyDialogProps {
  children: React.ReactNode;
  onTransactionComplete?: () => void;
}

export const SendMoneyDialog = ({ children, onTransactionComplete }: SendMoneyDialogProps) => {
  const [open, setOpen] = useState(false);
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSendMoney = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientPhone || !amount) return;

    setLoading(true);
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to send money",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      // Check current balance
      const { data: profile } = await supabase
        .from('profiles')
        .select('account_balance')
        .eq('id', user.id)
        .single();

      if (!profile || profile.account_balance < parseFloat(amount)) {
        toast({
          title: "Insufficient Balance",
          description: "You don't have enough funds for this transfer",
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
          transaction_type: 'send',
          amount: parseFloat(amount),
          recipient_phone: recipientPhone,
          recipient_name: recipientName || undefined,
          description: description || undefined,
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
        title: "Money Sent Successfully",
        description: `₦${amount} sent to ${recipientPhone}`,
      });

      // Reset form
      setRecipientPhone("");
      setRecipientName("");
      setAmount("");
      setDescription("");
      setOpen(false);
      
      if (onTransactionComplete) {
        onTransactionComplete();
      }
    } catch (error: any) {
      toast({
        title: "Transaction Failed",
        description: error.message || "Something went wrong",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send Money</DialogTitle>
          <DialogDescription>
            Transfer money to another user quickly and securely
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSendMoney} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="recipient-phone">Recipient Phone Number</Label>
            <Input
              id="recipient-phone"
              type="tel"
              placeholder="e.g., +234801234567"
              value={recipientPhone}
              onChange={(e) => setRecipientPhone(e.target.value)}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="recipient-name">Recipient Name (Optional)</Label>
            <Input
              id="recipient-name"
              placeholder="e.g., John Doe"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Amount (₦)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="1"
              placeholder="e.g., 1000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Input
              id="description"
              placeholder="e.g., Lunch money"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? "Sending..." : "Send Money"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};