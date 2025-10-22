import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { UserPlus, LogIn } from "lucide-react";

interface UploadOptionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGuestUpload: () => void;
  onSignIn: () => void;
}

const UploadOptionsModal = ({ open, onOpenChange, onGuestUpload, onSignIn }: UploadOptionsModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Upload Your Notes
          </DialogTitle>
          <DialogDescription>
            Choose how you'd like to proceed with uploading your study notes
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col gap-4 mt-4">
          <Button
            onClick={onGuestUpload}
            className="w-full h-auto py-6 flex flex-col items-center gap-2 bg-gradient-to-r from-primary to-accent hover:opacity-90"
          >
            <UserPlus className="h-6 w-6" />
            <div className="flex flex-col">
              <span className="text-lg font-semibold">Continue as Guest</span>
              <span className="text-xs opacity-90">Upload without signing in</span>
            </div>
          </Button>
          
          <Button
            onClick={onSignIn}
            variant="outline"
            className="w-full h-auto py-6 flex flex-col items-center gap-2 border-2 hover:bg-accent/10"
          >
            <LogIn className="h-6 w-6" />
            <div className="flex flex-col">
              <span className="text-lg font-semibold">Sign In / Login</span>
              <span className="text-xs opacity-90">Access your account</span>
            </div>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UploadOptionsModal;
