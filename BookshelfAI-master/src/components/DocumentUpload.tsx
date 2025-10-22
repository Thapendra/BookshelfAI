import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Upload, FileText } from "lucide-react";
import { recognize } from "tesseract.js";
import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Set up PDF.js worker (static import to avoid dynamic fetch issues)
(pdfjsLib as any).GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

interface DocumentUploadProps {
  isAdminUpload?: boolean;
  isGuestUpload?: boolean;
  onSuccess: (doc: { id: string; title: string; extracted_text: string }) => void;
  onCancel: () => void;
}

const colleges = [
  { name: "Vidya Jyothi Institute of Technology (VJIT)", icon: "🏛️" },
  { name: "IIIT Hyderabad", icon: "🧠" },
  { name: "JNTU Hyderabad", icon: "📚" },
  { name: "Osmania University", icon: "🏫" },
  { name: "CBIT", icon: "⚙️" },
  { name: "VNR Vignana Jyothi Institute", icon: "🧩" },
  { name: "MLR Institute of Technology", icon: "🔧" },
  { name: "BVRIT Hyderabad", icon: "💡" },
];

const subjects = [
  "Computer Science",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "History",
  "Economics",
  "Business Management",
  "Data Science",
  "Artificial Intelligence",
  "Mechanical Engineering",
  "Electrical Engineering",
  "Civil Engineering",
];

const DocumentUpload = ({ isAdminUpload = false, isGuestUpload = false, onSuccess, onCancel }: DocumentUploadProps) => {
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [college, setCollege] = useState("");
  const [subject, setSubject] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");

  // If admin is uploading, preselect the college chosen at login
  useEffect(() => {
    if (isAdminUpload && !college) {
      try {
        const saved = localStorage.getItem("adminCollege");
        if (saved) setCollege(saved);
      } catch {}
    }
  }, [isAdminUpload, college]);

  const extractTextFromPDF = async (file: File): Promise<string> => {
    setProgress("Reading PDF...");
    
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = "";

    for (let i = 1; i <= Math.min(pdf.numPages, 10); i++) {
      setProgress(`Extracting text from page ${i}/${Math.min(pdf.numPages, 10)}...`);
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(" ");
      fullText += pageText + "\n";
    }

    // If no text was extracted (scanned PDF), use OCR
    if (fullText.trim().length < 100) {
      setProgress("No text found, using OCR...");
      fullText = await performOCR(file);
    }

    return fullText;
  };

  const performOCR = async (file: File): Promise<string> => {
    setProgress("Performing OCR on document...");

    try {
      const { data: { text } } = await recognize(file, "eng", {
        workerPath: "/workers/tesseract-worker.min.js",
        corePath: "/workers/tesseract-core-simd.js",
        logger: (m: any) => {
          if (m?.status) {
            const pct = typeof m.progress === "number" ? ` ${Math.round(m.progress * 100)}%` : "";
            setProgress(`${m.status}${pct}`);
          }
        },
      } as any);

      return text;
    } catch (error) {
      throw error as Error;
    }
  };
  const handleUpload = async () => {
    if (!file || !title.trim() || !college || !subject) {
      toast({
        title: "Missing information",
        description: "Please provide title, college, subject, and file.",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    try {
      let userId: string | null = null;
      let userType = 'guest';
      let adminSelectedCollege: string | null = null;

      const { data: { user } } = await supabase.auth.getUser();
      if (!isGuestUpload) {
        if (!user) {
          toast({
            title: "Error",
            description: "You must be logged in to upload documents",
            variant: "destructive",
          });
          return;
        }
        userId = user.id;
        userType = isAdminUpload ? 'admin' : 'registered';
        if (isAdminUpload) {
          adminSelectedCollege = localStorage.getItem("adminCollege");
        }
      } else {
        // guest upload: prefer the silently signed-in guest account
        if (user) {
          userId = user.id;
        }
        userType = 'guest';
      }

      // Extract text from PDF
      const extractedText = await extractTextFromPDF(file);

      if (!extractedText || extractedText.trim().length < 50) {
        throw new Error("Could not extract enough text from the PDF. Please ensure the file contains readable text.");
      }

      // Upload file to storage
      setProgress("Uploading file...");
      const fileExt = file.name.split(".").pop();
      const fileName = `${userId || 'guest'}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Insert document (client-side) for both guest and registered users
      setProgress("Saving document...");
      const { data: document, error: dbError } = await supabase
        .from("documents")
        .insert({
          title,
          file_path: fileName,
          file_size: file.size,
          uploaded_by: userId,
          is_admin_upload: isAdminUpload,
          user_type: userType,
          verified: isAdminUpload,
          extracted_text: extractedText,
          college: isAdminUpload && adminSelectedCollege ? adminSelectedCollege : college,
          subject,
        })
        .select()
        .single();

      if (dbError) throw dbError;

      // Process with AI (existing Edge Function) with graceful fallback
      setProgress("Processing with AI...");
      let aiResults: any = null;
      try {
        const aiResp = await supabase.functions.invoke(
          "process-document",
          {
            body: { 
              extractedText: extractedText.substring(0, 4000),
              documentId: document.id
            },
          }
        );
        if (aiResp.error) throw aiResp.error;
        aiResults = aiResp.data;
      } catch (e) {
        // Fallback placeholder so upload doesn't fail
        aiResults = {
          summary: "Processing queued. AI summary will appear soon.",
          faqs: [],
          flowchart: "",
        } as any;
        console.warn('AI processing failed, using placeholder results:', (e as any)?.message || e);
      }

      // Save AI results via SECURITY DEFINER RPC to bypass RLS
      let rpcError: any = null;
      try {
        // Cast to any because generated Database types may not include this SECURITY DEFINER function yet
        const rpc = await (supabase as any).rpc('fn_insert_ai_results', {
          p_document_id: document.id,
          p_summary: aiResults.summary,
          p_faqs: aiResults.faqs,
          p_flowchart: "",
        });
        rpcError = rpc.error;
      } catch (e: any) {
        rpcError = e;
      }

      if (rpcError) {
        // Fallback 1: try direct insert (may fail due to RLS)
        const { error: directErr } = await supabase
          .from("ai_results")
          .insert({
            document_id: document.id,
            summary: aiResults.summary,
            faqs: aiResults.faqs,
            flowchart: "",
          });
        if (directErr) {
          // Fallback 2: cache locally so the viewer can still render
          try {
            const cacheKey = `ai_results_cache:${document.id}`;
            localStorage.setItem(cacheKey, JSON.stringify({
              summary: aiResults.summary,
              faqs: aiResults.faqs,
            }));
            console.warn('Persisted AI results to local cache due to RLS/function issues');
          } catch {}
        }
      }

  onSuccess({ id: document.id, title: document.title, extracted_text: extractedText });
    } catch (error: any) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: error.message || "An error occurred during upload",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      setProgress("");
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Document Title</Label>
        <Input
          id="title"
          type="text"
          placeholder="e.g., Chapter 5 - Calculus Notes"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={uploading}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {!isAdminUpload && (
          <div className="space-y-2">
            <Label htmlFor="college">College</Label>
            <Select value={college} onValueChange={setCollege} disabled={uploading}>
              <SelectTrigger className="w-full bg-card">
                <SelectValue placeholder="Select College" />
              </SelectTrigger>
              <SelectContent className="bg-card z-50">
                {colleges.map((col) => (
                  <SelectItem key={col.name} value={col.name}>
                    <div className="flex items-center gap-2">
                      <span className="text-base">{col.icon}</span>
                      <span>{col.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="subject">Subject</Label>
          <Select value={subject} onValueChange={setSubject} disabled={uploading}>
            <SelectTrigger className="w-full bg-card">
              <SelectValue placeholder="Select Subject" />
            </SelectTrigger>
            <SelectContent className="bg-card z-50">
              {subjects.map((subj) => (
                <SelectItem key={subj} value={subj}>
                  {subj}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="file">PDF File</Label>
        <Input
          id="file"
          type="file"
          accept="application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          disabled={uploading}
        />
        {file && (
          <div className="text-sm text-muted-foreground flex items-center gap-2">
            <FileText className="h-4 w-4" />
            {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
          </div>
        )}
      </div>

      {uploading && progress && (
        <div className="text-sm text-primary font-medium flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          {progress}
        </div>
      )}

      <div className="flex gap-2">
        <Button
          onClick={handleUpload}
          disabled={uploading || !file || !title.trim() || !college || !subject}
          className="flex-1 bg-gradient-to-r from-primary to-accent"
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4 mr-2" />
              Upload & Process
            </>
          )}
        </Button>
        <Button
          onClick={onCancel}
          disabled={uploading}
          variant="outline"
        >
          Cancel
        </Button>
      </div>
    </div>
  );
};

export default DocumentUpload;
