import { useState } from "react";
import { Layout } from "@/components/layout";
import { useListCaptchaHistory, useDeleteCaptchaTask, getListCaptchaHistoryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Database, Filter, Loader2, RefreshCw, Search, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function History() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [limit, setLimit] = useState<number>(50);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const queryParams = { 
    limit, 
    ...(statusFilter !== "all" ? { status: statusFilter as any } : {}) 
  };

  const { data: history, isLoading, isFetching, refetch } = useListCaptchaHistory(queryParams);
  const deleteMutation = useDeleteCaptchaTask();

  const handleDelete = (id: string) => {
    deleteMutation.mutate({ taskId: id }, {
      onSuccess: () => {
        toast({ description: "Task deleted successfully" });
        queryClient.invalidateQueries({ queryKey: getListCaptchaHistoryQueryKey(queryParams) });
      },
      onError: (err) => {
        toast({ title: "Failed to delete", description: err.error, variant: "destructive" });
      }
    });
  };

  return (
    <Layout>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground">Task History</h1>
          <p className="text-muted-foreground mt-1">Review, debug, and monitor CAPTCHA solutions.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input 
              placeholder="Search by ID or solution..." 
              className="pl-9 w-[250px] bg-card/40 border-border/50 font-mono text-sm"
            />
          </div>
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px] bg-card/40 border-border/50 font-mono text-sm">
              <div className="flex items-center gap-2">
                <Filter className="size-3" />
                <SelectValue placeholder="Status" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="solved">Solved</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>

          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => refetch()} 
            disabled={isFetching}
            className="bg-card/40 border-border/50"
          >
            <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
          </Button>
        </div>
      </div>

      <Card className="bg-card/40 backdrop-blur-sm border-border/50 overflow-hidden">
        <CardHeader className="bg-black/20 border-b border-border/30 py-3">
          <CardTitle className="text-sm font-mono flex items-center gap-2 text-muted-foreground">
            <Database className="size-4" />
            QUERY RESULTS
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-border/30">
                <TableHead className="font-mono text-xs w-[120px]">Task ID</TableHead>
                <TableHead className="font-mono text-xs w-[100px]">Type</TableHead>
                <TableHead className="font-mono text-xs w-[100px]">Status</TableHead>
                <TableHead className="font-mono text-xs">Solution</TableHead>
                <TableHead className="font-mono text-xs text-right">Confidence</TableHead>
                <TableHead className="font-mono text-xs text-right">Latency</TableHead>
                <TableHead className="font-mono text-xs text-right">Created</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="font-mono text-sm">
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center">
                    <Loader2 className="size-6 animate-spin text-primary mx-auto" />
                  </TableCell>
                </TableRow>
              ) : history?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                    No records found matching criteria.
                  </TableCell>
                </TableRow>
              ) : (
                history?.map((task) => (
                  <TableRow key={task.id} className="hover:bg-white/5 border-border/30 transition-colors group">
                    <TableCell className="text-muted-foreground truncate max-w-[120px]">
                      {task.id.split('-')[0]}...
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] border-primary/20 bg-primary/5 text-primary">
                        {task.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn(
                        "text-[10px]",
                        task.status === 'solved' ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400" :
                        task.status === 'failed' ? "border-destructive/20 bg-destructive/10 text-destructive" :
                        "border-amber-500/20 bg-amber-500/10 text-amber-500"
                      )}>
                        {task.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-bold text-foreground">
                      {task.solution || (task.error ? <span className="text-destructive font-normal text-xs">{task.error}</span> : "—")}
                    </TableCell>
                    <TableCell className="text-right">
                      {task.confidence ? `${(task.confidence * 100).toFixed(1)}%` : "—"}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {task.solveTimeMs ? `${task.solveTimeMs}ms` : "—"}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground text-xs">
                      {new Date(task.createdAt).toLocaleString(undefined, {
                        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
                      })}
                    </TableCell>
                    <TableCell>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="size-7 opacity-0 group-hover:opacity-100 hover:bg-destructive/20 hover:text-destructive transition-all"
                        onClick={() => handleDelete(task.id)}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          
          <div className="p-4 border-t border-border/30 bg-black/20 flex justify-between items-center">
            <span className="text-xs font-mono text-muted-foreground">
              Showing {history?.length || 0} records
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-muted-foreground">Limit:</span>
              <Select value={limit.toString()} onValueChange={(v) => setLimit(Number(v))}>
                <SelectTrigger className="h-7 w-[70px] text-xs font-mono bg-card/40 border-border/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
    </Layout>
  );
}
