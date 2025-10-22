import { useState } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Upload, LogOut, Shield, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";
import DocumentUpload from "./DocumentUpload";
import DocumentList from "./DocumentList";
import DocumentViewer from "./DocumentViewer";

interface AdminDashboardProps {
  user: User;
}

const AdminDashboard = ({ user }: AdminDashboardProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showUpload, setShowUpload] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [justUploadedDoc, setJustUploadedDoc] = useState<{ id: string; title: string; extracted_text: string } | null>(null);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    try { localStorage.removeItem('adminCollege'); } catch {}
    navigate("/auth");
  };

  const handleUploadSuccess = (doc: { id: string; title: string; extracted_text: string }) => {
    setShowUpload(false);
    setRefreshKey(prev => prev + 1);
    setJustUploadedDoc(doc);
    toast({
      title: "Success!",
      description: "Admin document uploaded and visible to all students.",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-primary/10">
      {/* Header */}
      <header className="bg-card/80 backdrop-blur-md border-b sticky top-0 z-10 shadow-lg">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <button 
            onClick={() => navigate("/")}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity"
          >
            <div className="bg-gradient-to-br from-accent to-primary p-2.5 rounded-xl shadow-lg">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent">
                Bookshelf AI
              </h1>
              <p className="text-xs text-muted-foreground">Admin Dashboard</p>
            </div>
          </button>
          <Button onClick={handleSignOut} variant="outline" size="sm" className="hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50">
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8 space-y-2">
          <h2 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent">
            Admin Dashboard
          </h2>
          <p className="text-muted-foreground text-lg">
            Manage shared study materials for all students
          </p>
        </div>

        {/* Upload Section */}
        <Card className="mb-8 shadow-xl border-accent/20 bg-gradient-to-br from-card to-accent/5 hover:shadow-2xl transition-shadow">
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <div className="bg-gradient-to-br from-accent/10 to-primary/10 p-2 rounded-lg">
                    <Upload className="h-5 w-5 text-accent" />
                  </div>
                  Upload Shared Document
                </CardTitle>
                <CardDescription className="mt-2">
                  Upload documents that will be visible to all students in the public library
                </CardDescription>
              </div>
              {!showUpload && (
                <Button
                  onClick={() => setShowUpload(true)}
                  className="bg-gradient-to-r from-accent to-primary hover:opacity-90 shadow-lg"
                  size="lg"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Upload for Students
                </Button>
              )}
            </div>
          </CardHeader>
          {showUpload && (
            <CardContent>
              <DocumentUpload 
                isAdminUpload 
                onSuccess={handleUploadSuccess} 
                onCancel={() => setShowUpload(false)}
              />
            </CardContent>
          )}
        </Card>

        {/* Admin Documents List */}
  <Card className="shadow-xl bg-gradient-to-br from-card to-card/50">
          <CardHeader>
            <CardTitle className="text-2xl">Shared Documents Library</CardTitle>
            <CardDescription>Documents uploaded by admins (visible to all students in the public library)</CardDescription>
          </CardHeader>
          <CardContent>
            <DocumentList key={refreshKey} adminOnly />
          </CardContent>
        </Card>
      </main>
      {justUploadedDoc && (
        <DocumentViewer
          document={justUploadedDoc}
          onClose={() => setJustUploadedDoc(null)}
        />
      )}
    </div>
  );
};

export default AdminDashboard;
