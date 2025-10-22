import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Sparkles, User, CalendarDays, CheckCircle2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface NoteCardProps {
  title: string;
  uploadedBy: string;
  uploaderName?: string;
  isAdmin: boolean;
  hasAI: boolean;
  createdAt: string;
  college?: string;
  subject?: string;
  verified?: boolean;
  onViewClick: () => void;
}

const NoteCard = ({
  title,
  uploadedBy,
  uploaderName,
  isAdmin,
  hasAI,
  createdAt,
  college,
  subject,
  verified = false,
  onViewClick,
}: NoteCardProps) => {
  const displayName = uploaderName || (uploadedBy ? "User" : "Guest");
  const showVerified = verified || isAdmin;
  return (
    <Card className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-primary/10 bg-gradient-to-br from-card to-card/50 relative">
      {showVerified && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="absolute top-3 right-3 z-10">
                <CheckCircle2 className="h-5 w-5 text-primary fill-primary/20" />
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p>Verified by university</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
      
      <CardHeader className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3 flex-1">
            <div className="bg-gradient-to-br from-primary/10 to-accent/10 p-2 rounded-lg group-hover:from-primary/20 group-hover:to-accent/20 transition-colors">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <CardTitle className="text-base line-clamp-2 group-hover:text-primary transition-colors">
                {title}
              </CardTitle>
              <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                <User className="h-3 w-3" />
                <span className="truncate">{displayName}</span>
              </div>
            </div>
          </div>
          {hasAI && (
            <Badge
              variant="secondary"
              className="bg-gradient-to-r from-primary/10 to-accent/10 text-primary border-primary/20 shrink-0"
            >
              <Sparkles className="h-3 w-3 mr-1" />
              AI
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {(college || subject) && (
          <div className="flex flex-wrap gap-2 text-xs">
            {college && (
              <Badge variant="outline" className="bg-primary/5">
                {college}
              </Badge>
            )}
            {subject && (
              <Badge variant="outline" className="bg-accent/5">
                {subject}
              </Badge>
            )}
          </div>
        )}
        
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <CalendarDays className="h-3 w-3" />
          <span>{new Date(createdAt).toLocaleDateString("en-US", { 
            month: "short", 
            day: "numeric", 
            year: "numeric" 
          })}</span>
        </div>

        <Button
          onClick={onViewClick}
          className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
          size="sm"
        >
          View Summary
        </Button>
      </CardContent>
    </Card>
  );
};

export default NoteCard;
