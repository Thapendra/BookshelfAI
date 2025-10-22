import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GraduationCap, BookOpen } from "lucide-react";

interface LibraryFiltersProps {
  college: string;
  subject: string;
  onCollegeChange: (value: string) => void;
  onSubjectChange: (value: string) => void;
}

const colleges = [
  { name: "All Colleges", icon: "🎓" },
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
  "All Subjects",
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

const LibraryFilters = ({
  college,
  subject,
  onCollegeChange,
  onSubjectChange,
}: LibraryFiltersProps) => {
  const selectedCollege = colleges.find(c => c.name === college);
  
  return (
    <div className="flex flex-col sm:flex-row gap-4 w-full">
      {/* College Filter */}
      <div className="flex-1">
        <Select value={college} onValueChange={onCollegeChange}>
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

      {/* Subject Filter */}
      <div className="flex-1">
        <Select value={subject} onValueChange={onSubjectChange}>
          <SelectTrigger className="w-full bg-card">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-accent" />
              <SelectValue placeholder="Select Subject" />
            </div>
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
  );
};

export default LibraryFilters;
