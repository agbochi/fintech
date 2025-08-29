import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface DataPackage {
  id: string;
  name: string;
  data_amount: string;
  price: number;
  validity_days: number;
  network_provider: string;
}

interface BuyDataDialogProps {
  children: React.ReactNode;
  onTransactionComplete?: () => void;
}

export const BuyDataDialog = ({ children, onTransactionComplete }: BuyDataDialogProps) => {
  const [open, setOpen] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [selectedPackage, setSelectedPackage] = useState<string>("");
  const [dataPackages, setDataPackages] = useState<DataPackage[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingPackages, setFetchingPackages] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchDataPackages();
    }
  }, [open]);

  const fetchDataPackages = async () => {
    setFetchingPackages(true);
    const { data, error } = await supabase
      .from('data_packages')
      .select('*')
      .eq('is_active', true)
      .order('network_provider', { ascending: true })
      .order('price', { ascending: true });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load data packages",
        variant: "destructive",
      });
    } else {
      setDataPackages(data || []);
    }
    setFetchingPackages(false);
  };

  const handleBuyData = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber || !selectedPackage) return;

    setLoading(true);
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to buy data",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      const selectedPkg = dataPackages.find(pkg => pkg.id === selectedPackage);
      if (!selectedPkg) {
        toast({
          title: "Error",
          description: "Please select a valid data package",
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

      if (!profile || profile.account_balance < selectedPkg.price) {
        toast({
          title: "Insufficient Balance",
          description: "You don't have enough funds to buy this data package",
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
          transaction_type: 'data_purchase',
          amount: selectedPkg.price,
          description: `${selectedPkg.data_amount} ${selectedPkg.network_provider} data for ${phoneNumber}`,
          recipient_phone: phoneNumber,
        });

      if (transactionError) throw transactionError;

      // Update user balance
      const { error: balanceError } = await supabase
        .from('profiles')
        .update({ 
          account_balance: profile.account_balance - selectedPkg.price 
        })
        .eq('id', user.id);

      if (balanceError) throw balanceError;

      toast({
        title: "Data Purchase Successful",
        description: `${selectedPkg.data_amount} data purchased for ${phoneNumber}`,
      });

      // Reset form
      setPhoneNumber("");
      setSelectedPackage("");
      setOpen(false);
      
      if (onTransactionComplete) {
        onTransactionComplete();
      }
    } catch (error: any) {
      toast({
        title: "Purchase Failed",
        description: error.message || "Something went wrong",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  const selectedPkg = dataPackages.find(pkg => pkg.id === selectedPackage);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Buy Data</DialogTitle>
          <DialogDescription>
            Purchase data bundles for any network
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleBuyData} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="phone-number">Phone Number</Label>
            <Input
              id="phone-number"
              type="tel"
              placeholder="e.g., 08012345678"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="data-package">Select Data Package</Label>
            {fetchingPackages ? (
              <div className="p-2 text-center text-muted-foreground">Loading packages...</div>
            ) : (
              <Select value={selectedPackage} onValueChange={setSelectedPackage} required>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a data package" />
                </SelectTrigger>
                <SelectContent>
                  {dataPackages.map((pkg) => (
                    <SelectItem key={pkg.id} value={pkg.id}>
                      <div className="flex justify-between items-center w-full">
                        <span>{pkg.network_provider} - {pkg.data_amount}</span>
                        <span className="ml-4 font-medium">₦{pkg.price}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {selectedPkg && (
            <div className="bg-muted p-3 rounded-lg space-y-1">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Network:</span>
                <span className="text-sm font-medium">{selectedPkg.network_provider}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Data:</span>
                <span className="text-sm font-medium">{selectedPkg.data_amount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Validity:</span>
                <span className="text-sm font-medium">{selectedPkg.validity_days} days</span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="text-sm font-medium">Price:</span>
                <span className="text-sm font-bold">₦{selectedPkg.price}</span>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !selectedPackage} className="flex-1">
              {loading ? "Processing..." : "Buy Data"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};