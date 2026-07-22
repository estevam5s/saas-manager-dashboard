import { FileSearch, KeyRound, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FeatureGate } from "@/components/feature-gate";

// SSO e auditoria — recurso do plano Enterprise.
export function SecurityCard({ planSlug, isAdmin = false }: { planSlug: string | null | undefined; isAdmin?: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="size-4" /> Segurança avançada
        </CardTitle>
        <CardDescription>SSO e trilha de auditoria para sua organização</CardDescription>
      </CardHeader>
      <CardContent>
        <FeatureGate feature="sso_audit" planSlug={planSlug} isAdmin={isAdmin} title="SSO e auditoria">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-2 rounded-lg border p-4">
              <div className="flex items-center gap-2">
                <KeyRound className="text-muted-foreground size-4" />
                <span className="text-sm font-medium">Single Sign-On (SSO)</span>
                <Badge variant="outline" className="ml-auto">SAML / OIDC</Badge>
              </div>
              <p className="text-muted-foreground text-xs">Conecte seu provedor de identidade (Okta, Azure AD, Google Workspace).</p>
              <Button size="sm" variant="outline" className="mt-1 w-fit">Configurar SSO</Button>
            </div>
            <div className="flex flex-col gap-2 rounded-lg border p-4">
              <div className="flex items-center gap-2">
                <FileSearch className="text-muted-foreground size-4" />
                <span className="text-sm font-medium">Trilha de auditoria</span>
                <Badge variant="outline" className="ml-auto">Logs</Badge>
              </div>
              <p className="text-muted-foreground text-xs">Histórico de acessos, alterações e exportações da conta.</p>
              <Button size="sm" variant="outline" className="mt-1 w-fit">Ver auditoria</Button>
            </div>
          </div>
        </FeatureGate>
      </CardContent>
    </Card>
  );
}
