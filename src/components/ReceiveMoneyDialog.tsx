import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QrCode, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ReceiveMoneyDialogProps {
  children: React.ReactNode;
}

export const ReceiveMoneyDialog = ({ children }: ReceiveMoneyDialogProps) => {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const { toast } = useToast();

  // Mock phone number - in real app, this would come from user profile
  const userPhone = "+234801234567";

  const generatePaymentLink = () => {
    const baseUrl = window.location.origin;
    const params = new URLSearchParams({
      phone: userPhone,
      amount: amount || "0",
      description: description || "",
    });
    return `${baseUrl}/pay?${params.toString()}`;
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied to clipboard",
        description: "Payment link has been copied",
      });
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Please copy the link manually",
        variant: "destructive",
      });
    }
  };

  const sharePaymentInfo = () => {
    const message = amount 
      ? `Send me ₦${amount} to ${userPhone}${description ? ` for ${description}` : ''}`
      : `Send money to ${userPhone}`;
    
    if (navigator.share) {
      navigator.share({
        title: 'Request Payment',
        text: message,
        url: generatePaymentLink(),
      });
    } else {
      copyToClipboard(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request Money</DialogTitle>
          <DialogDescription>
            Create a payment request to receive money
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="request-amount">Amount (₦) - Optional</Label>
            <Input
              id="request-amount"
              type="number"
              step="0.01"
              min="1"
              placeholder="e.g., 1000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="request-description">Description (Optional)</Label>
            <Input
              id="request-description"
              placeholder="e.g., Lunch money, Split bill"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Payment Info Display */}
          <div className="bg-muted p-4 rounded-lg space-y-3">
            <div className="text-center">
              <QrCode className="h-24 w-24 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">QR Code for easy payment</p>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Phone:</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm">{userPhone}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(userPhone)}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              
              {amount && (
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Amount:</span>
                  <span className="text-sm font-bold">₦{amount}</span>
                </div>
              )}
              
              {description && (
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">For:</span>
                  <span className="text-sm">{description}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => copyToClipboard(generatePaymentLink())}
              className="flex-1"
            >
              <Copy className="h-4 w-4 mr-2" />
              Copy Link
            </Button>
            <Button onClick={sharePaymentInfo} className="flex-1">
              Share Request
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};