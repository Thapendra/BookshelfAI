import { BookOpen, Search, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import UploadOptionsModal from "./UploadOptionsModal";
import DocumentUpload from "./DocumentUpload";
import DocumentViewer from "./DocumentViewer";
import { supabase } from "@/integrations/supabase/client";

interface LibraryHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
}

const LibraryHeader = ({ searchQuery, onSearchChange, onSearchSubmit }: LibraryHeaderProps) => {
  const navigate = useNavigate();
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showGuestUpload, setShowGuestUpload] = useState(false);
  const [justUploadedDoc, setJustUploadedDoc] = useState<{ id: string; title: string; extracted_text: string } | null>(null);

  const handleGuestUpload = async () => {
    // Silently sign in to the demo guest account; if it doesn't exist, keep UX but warn in console
    const guestEmail = import.meta.env.VITE_GUEST_EMAIL || 'guest@gmail.com';
    const guestPassword = import.meta.env.VITE_GUEST_PASSWORD || 'guest123';
    const { error } = await supabase.auth.signInWithPassword({ email: guestEmail, password: guestPassword });
    if (error) {
      console.warn('Guest sign-in failed. Create the account in Supabase Auth:', guestEmail, error?.message);
      // Still allow opening upload overlay to unblock demo; upload may be limited if not authenticated
    }
    setShowUploadModal(false);
    setShowGuestUpload(true);
  };

  const handleSignIn = () => {
    setShowUploadModal(false);
    navigate("/auth");
  };

  return (
    <>
      <UploadOptionsModal
        open={showUploadModal}
        onOpenChange={setShowUploadModal}
        onGuestUpload={handleGuestUpload}
        onSignIn={handleSignIn}
      />
      
      {showGuestUpload && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl">
            <DocumentUpload
              isAdminUpload={false}
              isGuestUpload={true}
              onSuccess={(doc) => {
                setShowGuestUpload(false);
                setJustUploadedDoc(doc);
              }}
              onCancel={() => setShowGuestUpload(false)}
            />
          </div>
        </div>
      )}

      {justUploadedDoc && (
        <DocumentViewer
          document={justUploadedDoc}
          onClose={() => setJustUploadedDoc(null)}
        />
      )}
    
    <header className="bg-card/80 backdrop-blur-md border-b sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          {/* Logo */}
          <button 
            onClick={() => navigate("/")}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity"
          >
            <div className="bg-gradient-to-br from-primary to-accent p-2.5 rounded-xl shadow-lg">
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Bookshelf AI
              </h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                Your Digital Study Library
              </p>
            </div>
          </button>

          {/* Search Bar */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Input
                type="text"
                placeholder="Search notes by keyword..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="bg-background/50 pr-10"
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={onSearchSubmit}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                aria-label="Search notes"
              >
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setShowUploadModal(true)}
              size="sm"
              className="bg-gradient-to-r from-primary to-accent hover:opacity-90"
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload Notes
            </Button>
          </div>
        </div>
      </div>
    </header>
    </>
  );
};

export default LibraryHeader;
