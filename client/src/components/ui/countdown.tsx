import { useState, useEffect } from "react";
import { differenceInSeconds } from "date-fns";
import { Clock } from "lucide-react";
import { Card } from "@/components/ui/card";

export function Countdown({ targetDate }: { targetDate: string | Date }) {
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    const target = new Date(targetDate);
    
    const calculateTimeLeft = () => {
      const diff = differenceInSeconds(target, new Date());
      setTimeLeft(Math.max(0, diff));
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, [targetDate]);

  if (timeLeft === 0) {
    return (
      <Card className="bg-destructive/10 border-destructive/20 p-4 rounded-xl flex items-center gap-3">
        <Clock className="text-destructive h-5 w-5" />
        <span className="font-semibold text-destructive">Deadline has passed</span>
      </Card>
    );
  }

  const days = Math.floor(timeLeft / (3600 * 24));
  const hours = Math.floor((timeLeft % (3600 * 24)) / 3600);
  const minutes = Math.floor((timeLeft % 3600) / 60);
  const seconds = timeLeft % 60;

  return (
    <Card className="bg-gradient-to-br from-primary to-accent text-primary-foreground p-5 rounded-2xl shadow-lg border-none flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
          <Clock className="h-6 w-6" />
        </div>
        <div>
          <h3 className="font-serif font-bold text-lg">Submission Deadline</h3>
          <p className="text-primary-foreground/80 text-sm">Time remaining to submit preferences</p>
        </div>
      </div>
      
      <div className="flex gap-3 text-center">
        <div className="bg-black/20 backdrop-blur-md rounded-xl p-3 min-w-[70px]">
          <div className="text-2xl font-bold font-sans">{days}</div>
          <div className="text-xs text-primary-foreground/70 uppercase font-semibold tracking-wider mt-1">Days</div>
        </div>
        <div className="bg-black/20 backdrop-blur-md rounded-xl p-3 min-w-[70px]">
          <div className="text-2xl font-bold font-sans">{hours.toString().padStart(2, '0')}</div>
          <div className="text-xs text-primary-foreground/70 uppercase font-semibold tracking-wider mt-1">Hrs</div>
        </div>
        <div className="bg-black/20 backdrop-blur-md rounded-xl p-3 min-w-[70px]">
          <div className="text-2xl font-bold font-sans">{minutes.toString().padStart(2, '0')}</div>
          <div className="text-xs text-primary-foreground/70 uppercase font-semibold tracking-wider mt-1">Min</div>
        </div>
        <div className="bg-black/20 backdrop-blur-md rounded-xl p-3 min-w-[70px]">
          <div className="text-2xl font-bold font-sans">{seconds.toString().padStart(2, '0')}</div>
          <div className="text-xs text-primary-foreground/70 uppercase font-semibold tracking-wider mt-1">Sec</div>
        </div>
      </div>
    </Card>
  );
}
