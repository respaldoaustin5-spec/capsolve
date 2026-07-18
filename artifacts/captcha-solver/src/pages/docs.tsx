import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Check, Copy, TerminalSquare } from "lucide-react";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function CodeBlock({ code, language = "bash" }: { code: string, language?: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group rounded-md overflow-hidden bg-black border border-border/50 my-4">
      <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-border/50">
        <span className="text-xs font-mono text-muted-foreground">{language}</span>
        <Button 
          size="icon" 
          variant="ghost" 
          className="size-6 text-muted-foreground hover:text-foreground"
          onClick={onCopy}
        >
          {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
        </Button>
      </div>
      <pre className="p-4 overflow-x-auto text-sm font-mono text-primary/90 leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function Docs() {
  return (
    <Layout>
      <div className="max-w-4xl">
        <div className="mb-10">
          <h1 className="text-4xl font-bold font-display text-foreground">API Reference</h1>
          <p className="text-muted-foreground mt-3 text-lg leading-relaxed max-w-2xl">
            Integrate zCaptcha into your automation pipelines. We provide a REST API for language-agnostic usage, and a typed Node.js SDK for instant integration.
          </p>
        </div>

        <div className="grid gap-10">
          {/* SDK Section */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <div className="size-8 rounded bg-primary/10 flex items-center justify-center border border-primary/20">
                <TerminalSquare className="size-4 text-primary" />
              </div>
              <h2 className="text-2xl font-display font-semibold">Node.js SDK</h2>
            </div>
            
            <Card className="bg-card/40 border-border/50 backdrop-blur-sm">
              <CardContent className="p-6">
                <p className="text-muted-foreground mb-4">
                  The official <code className="text-primary bg-primary/10 px-1.5 py-0.5 rounded text-sm">zcaptcha-solver</code> package provides a robust wrapper with automatic polling and typescript definitions.
                </p>
                
                <h3 className="text-sm font-mono text-foreground mt-6 mb-2 uppercase tracking-wider">1. Installation</h3>
                <CodeBlock code="npm install zcaptcha-solver" />
                
                <h3 className="text-sm font-mono text-foreground mt-8 mb-2 uppercase tracking-wider">2. Usage</h3>
                <CodeBlock language="javascript" code={`import { ZCaptcha } from 'zcaptcha-solver';

const captcha = new ZCaptcha({ 
  baseUrl: 'https://your-deployment.replit.app/api',
  // apiKey: process.env.ZCAPTCHA_API_KEY // Optional if configured
});

async function run() {
  console.log("Solving captcha...");
  
  const result = await captcha.solve({ 
    imageUrl: 'https://example.com/captcha.jpg', 
    type: 'auto' 
  });
  
  if (result.status === 'solved') {
    console.log("Solution:", result.solution); // "K3X9P"
    console.log("Confidence:", result.confidence); // 0.98
  }
}

run();`} />
              </CardContent>
            </Card>
          </section>

          {/* REST API Section */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <div className="size-8 rounded bg-accent/20 flex items-center justify-center border border-accent/30">
                <span className="font-mono text-accent font-bold text-xs">API</span>
              </div>
              <h2 className="text-2xl font-display font-semibold">REST Endpoints</h2>
            </div>

            <Tabs defaultValue="sync" className="w-full">
              <TabsList className="bg-card/40 border border-border/50 p-1">
                <TabsTrigger value="sync" className="font-mono text-xs data-[state=active]:bg-primary/20 data-[state=active]:text-primary">Sync Solve</TabsTrigger>
                <TabsTrigger value="async" className="font-mono text-xs data-[state=active]:bg-primary/20 data-[state=active]:text-primary">Async Tasks</TabsTrigger>
              </TabsList>
              
              <TabsContent value="sync" className="mt-4">
                <Card className="bg-card/40 border-border/50">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Synchronous Solve</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-mono">POST</Badge>
                        <code className="text-sm font-mono text-muted-foreground">/api/captcha/solve</code>
                      </div>
                    </div>
                    <CardDescription>Upload an image and hold the connection until solved.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <CodeBlock language="bash" code={`curl -X POST https://your-deployment.replit.app/api/captcha/solve \\
  -H "Content-Type: application/json" \\
  -d '{
    "type": "image_text",
    "imageUrl": "https://example.com/captcha.jpg"
  }'`} />

                    <h4 className="text-xs font-mono text-muted-foreground uppercase mt-6 mb-2">Response</h4>
                    <CodeBlock language="json" code={`{
  "taskId": "tsk_12345abc",
  "solution": "a8B2x",
  "confidence": 0.992,
  "solveTimeMs": 842,
  "type": "image_text",
  "status": "solved"
}`} />
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="async" className="mt-4">
                <Card className="bg-card/40 border-border/50">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Create Async Task</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-mono">POST</Badge>
                        <code className="text-sm font-mono text-muted-foreground">/api/captcha/task</code>
                      </div>
                    </div>
                    <CardDescription>Submit a task and poll for completion (recommended for complex captchas).</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <CodeBlock language="bash" code={`curl -X POST https://your-deployment.replit.app/api/captcha/task \\
  -H "Content-Type: application/json" \\
  -d '{
    "type": "recaptcha",
    "imageBase64": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
  }'`} />

                    <div className="flex items-center gap-2 mt-6 mb-2">
                      <h4 className="text-xs font-mono text-muted-foreground uppercase">Poll Status</h4>
                      <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20 font-mono text-[10px]">GET</Badge>
                      <code className="text-xs font-mono text-muted-foreground">/api/captcha/tasks/:taskId</code>
                    </div>
                    <CodeBlock language="bash" code={`curl https://your-deployment.replit.app/api/captcha/tasks/tsk_12345abc`} />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </section>
        </div>
      </div>
    </Layout>
  );
}
