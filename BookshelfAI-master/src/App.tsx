// src/App.tsx
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useState, useEffect } from "react";

import { supabase } from "@/integrations/supabase/client"; // Correct alias import
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import LibraryHeader from "@/components/LibraryHeader";
import LibraryFilters from "@/components/LibraryFilters";
import NoteCard from "@/components/NoteCard";
import DocumentViewer from "@/components/DocumentViewer";

import Auth from "@/pages/Auth";
import Dashboard from "@/pages/Dashboard";
import NotFound from "@/pages/NotFound";

// ===================== INLINE INDEX COMPONENT =====================
function Index() {
  const [searchQuery, setSearchQuery] = useState("");
  const [appliedSearchQuery, setAppliedSearchQuery] = useState("");
  const [college, setCollege] = useState("All Colleges");
  const [appliedCollege, setAppliedCollege] = useState("All Colleges");
  const [subject, setSubject] = useState("All Subjects");
  const [appliedSubject, setAppliedSubject] = useState("All Subjects");
  const [documents, setDocuments] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState<any | null>(null);

  useEffect(() => {
    fetchPublicDocuments();
  }, []);

  const fetchPublicDocuments = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("documents")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setDocuments(data || []);

      const userIds = [...new Set(data?.map(d => d.uploaded_by).filter(Boolean))];
      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", userIds);

        const profilesMap: Record<string, any> = {};
        profilesData?.forEach(p => {
          profilesMap[p.user_id] = { full_name: p.full_name };
        });
        setProfiles(profilesMap);
      }
    } catch (error) {
      console.error("Error fetching documents:", error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    setAppliedCollege(college);
    setAppliedSubject(subject);
    setAppliedSearchQuery(searchQuery);
  };

  const filteredDocuments = documents.filter(doc => {
    const q = appliedSearchQuery.trim().toLowerCase();
    const matchesSearch = !q ||
      doc.title?.toLowerCase().includes(q) ||
      doc.subject?.toLowerCase().includes(q) ||
      doc.college?.toLowerCase().includes(q) ||
      doc.extracted_text?.toLowerCase().includes(q);

    const matchesCollege = appliedCollege === "All Colleges" || doc.college === appliedCollege || (!doc.college && appliedCollege === "All Colleges");
    const matchesSubject = appliedSubject === "All Subjects" || doc.subject === appliedSubject || (!doc.subject && appliedSubject === "All Subjects");

    return matchesSearch && matchesCollege && matchesSubject;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10">
      <LibraryHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => setAppliedSearchQuery(searchQuery)}
      />

      <main className="container mx-auto px-4 py-8">
        <div className="text-center mb-12 space-y-4">
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Explore Notes Library
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Find summarized and AI-enhanced notes from your college
          </p>
        </div>

        <div className="mb-8 max-w-4xl mx-auto space-y-3">
          <LibraryFilters
            college={college}
            subject={subject}
            onCollegeChange={setCollege}
            onSubjectChange={setSubject}
          />
          <div className="flex justify-end">
            <Button onClick={applyFilters} className="bg-gradient-to-r from-primary to-accent">
              Apply Filters
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-lg">
              No notes found. Try applying filters or adjust your search.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredDocuments.map(doc => (
              <NoteCard
                key={doc.id}
                title={doc.title}
                uploadedBy={doc.uploaded_by || ""}
                uploaderName={doc.user_type === "guest"
                  ? "Guest"
                  : (doc.uploaded_by ? profiles[doc.uploaded_by]?.full_name : undefined)}
                isAdmin={doc.is_admin_upload}
                hasAI={!!doc.extracted_text}
                createdAt={doc.created_at}
                college={doc.college}
                subject={doc.subject}
                verified={doc.verified}
                onViewClick={() => setSelectedDoc(doc)}
              />
            ))}
          </div>
        )}
      </main>

      <footer className="bg-card/50 border-t mt-16 py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-muted-foreground">
            Made by Students for Students | Powered by AI
          </p>
        </div>
      </footer>

      {selectedDoc && (
        <DocumentViewer
          document={selectedDoc}
          onClose={() => setSelectedDoc(null)}
        />
      )}
    </div>
  );
}

// ===================== APP COMPONENT =====================
const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
