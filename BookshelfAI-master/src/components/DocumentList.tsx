import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, FileText, Trash2, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import DocumentViewer from "./DocumentViewer";

interface Document {
  id: string;
  title: string;
  file_path: string;
  file_size: number;
  is_admin_upload: boolean;
  created_at: string;
  extracted_text: string;
}

interface DocumentListProps {
  adminOnly?: boolean;
}

const DocumentList = ({ adminOnly = false }: DocumentListProps) => {
  const { toast } = useToast();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);

  useEffect(() => {
    fetchDocuments();
  }, [adminOnly]);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("documents")
        .select("*")
        .order("created_at", { ascending: false });

      if (adminOnly) {
        query = query.eq("is_admin_upload", true);
      }

      const { data, error } = await query;

      if (error) throw error;
      setDocuments(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load documents",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, filePath: string) => {
    try {
      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from("documents")
        .remove([filePath]);

      if (storageError) throw storageError;

      // Delete from database (cascade will handle ai_results)
      const { error: dbError } = await supabase
        .from("documents")
        .delete()
        .eq("id", id);

      if (dbError) throw dbError;

      toast({
        title: "Success",
        description: "Document deleted successfully",
      });

      fetchDocuments();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete document",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">
            {adminOnly ? "No admin documents uploaded yet" : "No documents uploaded yet"}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {documents.map((doc) => (
          <Card
            key={doc.id}
            className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-primary/10 bg-gradient-to-br from-card to-card/50"
          >
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3 flex-1">
                  <div className="bg-gradient-to-br from-primary/10 to-accent/10 p-2 rounded-lg group-hover:from-primary/20 group-hover:to-accent/20 transition-colors">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base line-clamp-2 group-hover:text-primary transition-colors">
                      {doc.title}
                    </CardTitle>
                    <CardDescription className="text-xs mt-2">
                      {new Date(doc.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric", 
                        year: "numeric"
                      })}
                    </CardDescription>
                  </div>
                </div>
                {doc.is_admin_upload && (
                  <Badge variant="secondary" className="ml-2 shrink-0">
                    Admin
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Button
                  onClick={() => setSelectedDoc(doc)}
                  size="sm"
                  className="flex-1 bg-gradient-to-r from-primary to-accent hover:opacity-90"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  View
                </Button>
                <Button
                  onClick={() => handleDelete(doc.id, doc.file_path)}
                  size="sm"
                  variant="destructive"
                  className="hover:bg-destructive/90"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedDoc && (
        <DocumentViewer
          document={selectedDoc}
          onClose={() => setSelectedDoc(null)}
        />
      )}
    </>
  );
};

export default DocumentList;
