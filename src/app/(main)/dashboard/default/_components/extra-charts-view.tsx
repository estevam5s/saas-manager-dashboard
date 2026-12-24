"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Label,
  Pie,
  PieChart,
  PolarGrid,
  RadialBar,
  RadialBarChart,
  XAxis,
} from "recharts";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

export type RevenueDatum = { product: string; receita: number };
export type PlanDatum = { plan: string; clientes: number; fill: string };
export type ChannelDatum = { canal: string; visitas: number; fill: string };

const revenueConfig = { receita: { label: "Receita est. (R$)", color: "var(--chart-1)" } } satisfies ChartConfig;

export function ExtraChartsView({
  revenueByProduct,
  planData,
  channelData,
  totalClientes,
  totalVisitas,
  revenueFooter,
}: {
  revenueByProduct: RevenueDatum[];
  planData: PlanDatum[];
  channelData: ChannelDatum[];
  totalClientes: number;
  totalVisitas: number;
  revenueFooter: string;
}) {
  const planConfig: ChartConfig = {
    clientes: { label: "Clientes" },
    ...Object.fromEntries(planData.map((d) => [d.plan, { label: d.plan, color: d.fill }])),
  };
  const channelConfig: ChartConfig = {
    visitas: { label: "Visitas" },
    ...Object.fromEntries(channelData.map((d) => [d.canal, { label: d.canal, color: d.fill }])),
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-3">
      {/* Receita por produto */}
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle>Receita por produto</CardTitle>
          <CardDescription>MRR estimado (clientes × preço mensal)</CardDescription>
        </CardHeader>
        <CardContent>
          {revenueByProduct.length > 0 ? (
            <ChartContainer config={revenueConfig} className="aspect-auto h-[260px] w-full">
              <BarChart accessibilityLayer data={revenueByProduct} margin={{ left: 4, right: 4 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="product" tickLine={false} axisLine={false} tickMargin={8} fontSize={11} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="receita" fill="var(--color-receita)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ChartContainer>
          ) : (
            <p className="flex h-[260px] items-center justify-center text-center text-muted-foreground text-sm">
              Sem receita ainda. Atualize as métricas dos produtos.
            </p>
          )}
        </CardContent>
        <CardFooter className="text-muted-foreground text-sm">{revenueFooter}</CardFooter>
      </Card>

      {/* Distribuição de planos */}
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle>Distribuição de planos</CardTitle>
          <CardDescription>Clientes ativos por faixa de plano</CardDescription>
        </CardHeader>
        <CardContent className="flex-1">
          {totalClientes > 0 ? (
            <ChartContainer config={planConfig} className="mx-auto aspect-square h-[260px]">
              <PieChart>
                <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                <Pie data={planData} dataKey="clientes" nameKey="plan" innerRadius={60} strokeWidth={4}>
                  {planData.map((d) => (
                    <Cell key={d.plan} fill={d.fill} />
                  ))}
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                            <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground font-bold text-2xl">
                              {totalClientes.toLocaleString("pt-BR")}
                            </tspan>
                            <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 22} className="fill-muted-foreground text-xs">
                              clientes
                            </tspan>
                          </text>
                        );
                      }
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>
          ) : (
            <p className="flex h-[260px] items-center justify-center text-center text-muted-foreground text-sm">
              Sem clientes ativos ainda.
            </p>
          )}
        </CardContent>
        <CardFooter className="text-muted-foreground text-sm">
          Distribuição real dos clientes do ecossistema por faixa de preço.
        </CardFooter>
      </Card>

      {/* Tráfego por canal */}
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle>Tráfego por canal</CardTitle>
          <CardDescription>
            Visitas por canal de origem · {totalVisitas.toLocaleString("pt-BR")} no total
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1">
          {channelData.length > 0 ? (
            <ChartContainer config={channelConfig} className="mx-auto aspect-square h-[260px]">
              <RadialBarChart data={channelData} innerRadius={30} outerRadius={110}>
                <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey="canal" />} />
                <PolarGrid gridType="circle" />
                <RadialBar dataKey="visitas" background cornerRadius={6}>
                  {channelData.map((d) => (
                    <Cell key={d.canal} fill={d.fill} />
                  ))}
                </RadialBar>
              </RadialBarChart>
            </ChartContainer>
          ) : (
            <p className="flex h-[260px] items-center justify-center text-center text-muted-foreground text-sm">
              Sem visitas registradas ainda.
            </p>
          )}
        </CardContent>
        <CardFooter className="text-muted-foreground text-sm">
          Dados reais de tráfego coletados pelo rastreador de visitas.
        </CardFooter>
      </Card>
    </div>
  );
}
