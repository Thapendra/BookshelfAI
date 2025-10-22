import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Loader2, FileText, HelpCircle, MessageSquare, Send } from "lucide-react";
import { Json } from "@/integrations/supabase/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface AIResults {
  summary: string;
  faqs: Json;
}

interface FAQ {
  question: string;
  answer: string;
}

interface DocumentViewerProps {
  document: {
    id: string;
    title: string;
    extracted_text: string;
  };
  onClose: () => void;
}

const DocumentViewer = ({ document, onClose }: DocumentViewerProps) => {
  const [aiResults, setAiResults] = useState<AIResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("summary");
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([
    { role: "assistant", content: "Hi! Ask anything about this document." },
  ]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const storageKey = (docId: string) => `chat_history:${docId}`;

  useEffect(() => {
    // Load chat history for this document if available
    try {
      const raw = sessionStorage.getItem(storageKey(document.id));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.every((m) => typeof m?.role === 'string' && typeof m?.content === 'string')) {
          setMessages(parsed);
        }
      }
    } catch {}

    fetchAIResults();
  }, [document.id]);

  // Persist chat history per document so it survives component unmounts and note switches
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey(document.id), JSON.stringify(messages));
    } catch {}
  }, [messages, document.id]);

  const fetchAIResults = async () => {
    try {
      const { data, error } = await supabase
        .from("ai_results")
        .select("*")
        .eq("document_id", document.id)
        .single();

      if (error || !data) {
        // Fallback: read from local cache if present (written by uploader when RLS blocks)
        try {
          const cache = localStorage.getItem(`ai_results_cache:${document.id}`);
          if (cache) {
            const parsed = JSON.parse(cache) as AIResults;
            setAiResults(parsed);
            return;
          }
        } catch {}
        if (error) throw error;
      } else {
        setAiResults(data as unknown as AIResults);
      }
    } catch (error) {
      console.error("Error fetching AI results:", error);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || chatLoading) return;
    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setChatLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("chat-with-document", {
        body: {
          message: userMessage,
          documentContext: document.extracted_text?.substring(0, 5000) || "",
        },
      });
      if (error) throw error;
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err) {
      console.error("Chat error:", err);
      setMessages((prev) => [...prev, { role: "assistant", content: "Sorry, I couldn't answer that right now." }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">{document.title}</DialogTitle>
          <DialogDescription>AI-generated insights and analysis</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="summary">
                <FileText className="h-4 w-4 mr-2" />
                Summary
              </TabsTrigger>
              <TabsTrigger value="faqs">
                <HelpCircle className="h-4 w-4 mr-2" />
                FAQs
              </TabsTrigger>
              <TabsTrigger value="chat">
                <MessageSquare className="h-4 w-4 mr-2" />
                Chat
              </TabsTrigger>
            </TabsList>

            <TabsContent value="summary" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Document Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                    {aiResults?.summary}
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="faqs" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Frequently Asked Questions</CardTitle>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    {Array.isArray(aiResults?.faqs) && (aiResults.faqs as unknown as FAQ[]).map((faq, index) => (
                      <AccordionItem key={index} value={`item-${index}`}>
                        <AccordionTrigger className="text-left">
                          {faq.question}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground">
                          {faq.answer}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="chat" className="mt-4">
              <Card className="min-h-[360px] flex flex-col">
                <CardHeader>
                  <CardTitle>Ask about this document</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col gap-4">
                  <ScrollArea className="flex-1 pr-2">
                    <div className="space-y-3">
                      {messages.map((m, i) => (
                        <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                            {m.content}
                          </div>
                        </div>
                      ))}
                      {chatLoading && (
                        <div className="flex justify-start">
                          <div className="bg-muted rounded-lg px-3 py-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                          </div>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                  <div className="flex gap-2">
                    <Input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                      placeholder="Ask a question about this PDF..."
                      disabled={chatLoading}
                    />
                    <Button onClick={sendMessage} disabled={chatLoading || !input.trim()} size="icon" className="bg-gradient-to-r from-primary to-accent">
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default DocumentViewer;
