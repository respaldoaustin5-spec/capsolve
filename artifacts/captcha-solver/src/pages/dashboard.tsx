import { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/layout";
import { 
  useGetCaptchaStats, 
  useListCaptchaHistory, 
  useSolveCaptcha 
} from "@workspace/api-client-react";
import { Activity, ArrowRight, Bot, CheckCircle2, Clock, Crosshair, Image as ImageIcon, Loader2, Terminal, UploadCloud, XCircle, Zap } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

function StatCard({ title, value, subtitle, icon: Icon, trend }: any) {
  return (
    <Card className="bg-card/40 backdrop-blur-sm border-border/50 overflow-hidden relative group">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground font-mono">
          {title}
        </CardTitle>
        <Icon className="size-4 text-primary/70" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold font-display tracking-tight text-foreground/90">
          {value}
        </div>
        {subtitle && (
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
            <span className={cn("font-medium", trend === 'up' ? "text-emerald-400" : trend === 'down' ? "text-destructive" : "")}>
              {subtitle}
            </span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: stats } = useGetCaptchaStats();
  const { data: history } = useListCaptchaHistory({ limit: 5 });
  const solveMutation = useSolveCaptcha();
  const { toast } = useToast();

  const [solveMethod, setSolveMethod] = useState<"url" | "upload">("url");
  const [captchaUrl, setCaptchaUrl] = useState("https://example.com/sample-captcha.jpg");
  const [captchaType, setCaptchaType] = useState<"auto" | "image_text" | "math" | "recaptcha" | "hcaptcha">("auto");
  const [fileBase64, setFileBase64] = useState<string>("");
  const [result, setResult] = useState<any>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFileBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSolve = () => {
    if (solveMethod === "url" && !captchaUrl) {
      toast({ title: "Error", description: "Please enter a valid URL", variant: "destructive" });
      return;
    }
    if (solveMethod === "upload" && !fileBase64) {
      toast({ title: "Error", description: "Please upload an image", variant: "destructive" });
      return;
    }

    setResult(null);

    const payload = solveMethod === "url" 
      ? { imageUrl: captchaUrl, type: captchaType }
      : { imageBase64: fileBase64, type: captchaType };

    solveMutation.mutate({ data: payload }, {
      onSuccess: (data) => {
        setResult(data);
        if (data.status === "failed") {
          toast({ title: "Solving failed", description: "Could not decipher CAPTCHA", variant: "destructive" });
        }
      },
      onError: (err) => {
        toast({ title: "API Error", description: err.error || "Failed to contact solver", variant: "destructive" });
      }
    });
  };

  return (
    <Layout>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Live metrics and rapid testing console.</p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="font-mono bg-primary/5 text-primary border-primary/20">
            v0.1.0-alpha
          </Badge>
          <Badge variant="outline" className="font-mono bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
            Node: sg-1
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard 
          title="TOTAL SOLVED" 
          value={stats?.total.toLocaleString() ?? "—"} 
          subtitle={`+${stats?.todayTotal ?? 0} today`}
          trend="up"
          icon={CheckCircle2} 
        />
        <StatCard 
          title="SUCCESS RATE" 
          value={stats ? `${(stats.successRate * 100).toFixed(1)}%` : "—"} 
          subtitle="Trailing 24h"
          icon={Crosshair} 
        />
        <StatCard 
          title="AVG LATENCY" 
          value={stats?.avgSolveTimeMs ? `${stats.avgSolveTimeMs}ms` : "—"} 
          subtitle="P95: 1.2s"
          icon={Clock} 
        />
        <StatCard 
          title="ACTIVE WORKERS" 
          value="14" 
          subtitle="Auto-scaling enabled"
          icon={Activity} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Solver Console */}
        <Card className="lg:col-span-2 bg-black/40 border-border/50 shadow-xl relative overflow-hidden">
          <div className="absolute inset-0 grid-bg opacity-[0.15] pointer-events-none" />
          <CardHeader className="border-b border-border/40 bg-card/20 pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Terminal className="size-5 text-primary" />
                Live API Console
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0 flex flex-col md:flex-row h-[400px]">
            {/* Form Side */}
            <div className="flex-1 p-6 border-r border-border/30 flex flex-col justify-between">
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Captcha Type</Label>
                  <Select value={captchaType} onValueChange={(val: any) => setCaptchaType(val)}>
                    <SelectTrigger className="bg-background/50 font-mono text-sm border-border/50">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">auto-detect</SelectItem>
                      <SelectItem value="image_text">image_text</SelectItem>
                      <SelectItem value="math">math</SelectItem>
                      <SelectItem value="recaptcha">recaptcha</SelectItem>
                      <SelectItem value="hcaptcha">hcaptcha</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Input Source</Label>
                    <Tabs value={solveMethod} onValueChange={(v: any) => setSolveMethod(v)} className="w-[140px]">
                      <TabsList className="h-7 p-0.5 bg-background/50 grid grid-cols-2">
                        <TabsTrigger value="url" className="text-xs font-mono h-6 data-[state=active]:bg-primary/20 data-[state=active]:text-primary">URL</TabsTrigger>
                        <TabsTrigger value="upload" className="text-xs font-mono h-6 data-[state=active]:bg-primary/20 data-[state=active]:text-primary">File</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>

                  {solveMethod === "url" ? (
                    <Input 
                      placeholder="https://..." 
                      value={captchaUrl}
                      onChange={e => setCaptchaUrl(e.target.value)}
                      className="font-mono text-sm bg-background/50 border-border/50 focus-visible:ring-primary/50"
                    />
                  ) : (
                    <div 
                      className="border-2 border-dashed border-border/50 rounded-md p-4 text-center cursor-pointer hover:border-primary/50 transition-colors bg-background/30"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/png, image/jpeg, image/webp" 
                        onChange={handleFileChange}
                      />
                      {fileBase64 ? (
                        <div className="text-xs text-primary font-mono truncate px-4">
                          [Image Loaded: {Math.round(fileBase64.length / 1024)}KB]
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <UploadCloud className="size-6 text-muted-foreground" />
                          <span className="text-xs font-mono text-muted-foreground">Click to upload image</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <Button 
                onClick={handleSolve} 
                disabled={solveMutation.isPending}
                className="w-full mt-6 bg-primary text-primary-foreground hover:bg-primary/90 font-mono uppercase tracking-wider shadow-[0_0_20px_rgba(0,229,255,0.2)] hover:shadow-[0_0_30px_rgba(0,229,255,0.4)] transition-all"
              >
                {solveMutation.isPending ? (
                  <><Loader2 className="mr-2 size-4 animate-spin" /> Processing...</>
                ) : (
                  <><Zap className="mr-2 size-4" /> Execute Solve</>
                )}
              </Button>
            </div>

            {/* Results Side */}
            <div className="flex-1 bg-black/60 relative p-6 font-mono flex flex-col">
              <Label className="text-xs text-muted-foreground uppercase tracking-wider mb-4">Output / Result</Label>
              
              {!result && !solveMutation.isPending && (
                <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground/50 gap-3">
                  <Bot className="size-12 opacity-20" />
                  <span className="text-xs">AWAITING INPUT</span>
                </div>
              )}

              {solveMutation.isPending && (
                <div className="flex-1 flex flex-col items-center justify-center gap-4">
                  <div className="relative">
                    <div className="size-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Crosshair className="size-5 text-primary/50" />
                    </div>
                  </div>
                  <div className="text-xs text-primary animate-pulse tracking-widest">ANALYZING TENSORS...</div>
                </div>
              )}

              {result && (
                <div className="animate-in fade-in zoom-in duration-300 flex-1 flex flex-col">
                  <div className="mb-6 p-4 rounded bg-primary/10 border border-primary/20">
                    <div className="text-xs text-primary/70 mb-1">SOLUTION:</div>
                    <div className="text-2xl font-bold text-primary glow-text tracking-widest">
                      {result.solution || "FAILED"}
                    </div>
                  </div>

                  <div className="space-y-4 text-sm mt-auto">
                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                      <span className="text-muted-foreground">Status</span>
                      <Badge variant="outline" className={cn(
                        "font-mono text-[10px]",
                        result.status === "solved" ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10" : "text-destructive border-destructive/30 bg-destructive/10"
                      )}>
                        {result.status.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                      <span className="text-muted-foreground">Confidence</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <div 
                            className={cn("h-full rounded-full", result.confidence > 0.8 ? "bg-primary" : "bg-amber-400")} 
                            style={{ width: `${result.confidence * 100}%` }}
                          />
                        </div>
                        <span className="text-foreground">{(result.confidence * 100).toFixed(1)}%</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                      <span className="text-muted-foreground">Latency</span>
                      <span className="text-foreground">{result.solveTimeMs}ms</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Feed */}
        <Card className="bg-card/40 backdrop-blur-sm border-border/50">
          <CardHeader className="pb-4">
            <CardTitle className="text-sm font-medium font-mono flex items-center justify-between">
              RECENT ACTIVITY
              <Activity className="size-4 text-muted-foreground" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {history?.map((task) => (
                <div key={task.id} className="flex items-start justify-between group cursor-default">
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      "mt-1 size-2 rounded-full shadow-sm",
                      task.status === "solved" ? "bg-emerald-500 shadow-emerald-500/50" : 
                      task.status === "failed" ? "bg-destructive shadow-destructive/50" : "bg-amber-500 animate-pulse"
                    )} />
                    <div>
                      <div className="font-mono text-xs font-bold text-foreground/80 group-hover:text-primary transition-colors">
                        {task.solution || "PENDING"}
                      </div>
                      <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
                        {task.type} • {task.solveTimeMs ? `${task.solveTimeMs}ms` : '--'}
                      </div>
                    </div>
                  </div>
                  <div className="text-[10px] font-mono text-muted-foreground/60">
                    {new Date(task.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              ))}
              {!history?.length && (
                <div className="text-xs font-mono text-muted-foreground text-center py-4">No recent activity</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
