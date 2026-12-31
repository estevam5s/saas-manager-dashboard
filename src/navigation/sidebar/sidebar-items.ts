import {
  Banknote,
  ChartBar,
  CreditCard,
  FolderGit2,
  Gauge,
  KeyRound,
  LayoutDashboard,
  type LucideIcon,
  Megaphone,
  MessageSquareText,
  Palette,
  ReceiptText,
  ScrollText,
  Server,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Terminal,
  Users,
} from "lucide-react";

export interface NavSubItem {
  title: string;
  url: string;
  icon?: LucideIcon;
  comingSoon?: boolean;
  newTab?: boolean;
  isNew?: boolean;
}

export interface NavMainItem {
  title: string;
  url: string;
  icon?: LucideIcon;
  subItems?: NavSubItem[];
  comingSoon?: boolean;
  newTab?: boolean;
  isNew?: boolean;
}

export interface NavGroup {
  id: number;
  label?: string;
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "Acompanhar",
    items: [
      { title: "Visão geral", url: "/dashboard/default", icon: LayoutDashboard },
      { title: "Análises", url: "/dashboard/analytics", icon: Gauge },
      { title: "Financeiro", url: "/dashboard/finance", icon: Banknote },
    ],
  },
  {
    id: 2,
    label: "Sistemas",
    items: [
      { title: "Produtos", url: "/dashboard/products", icon: ShoppingBag },
      { title: "Portfólio", url: "/dashboard/portfolio", icon: FolderGit2 },
      { title: "Backups", url: "/dashboard/backups", icon: Server },
      { title: "Cofre", url: "/dashboard/vault", icon: KeyRound },
      { title: "Console Admin", url: "/dashboard/admin", icon: ShieldCheck },
      { title: "CLI saas", url: "/dashboard/cli", icon: Terminal },
    ],
  },
  {
    id: 3,
    label: "Comercial",
    items: [
      { title: "CRM", url: "/dashboard/crm", icon: ChartBar },
      { title: "Ofertas", url: "/dashboard/offers", icon: Tag },
      { title: "Campanhas", url: "/dashboard/campaigns", icon: Megaphone },
      { title: "Faturas", url: "/dashboard/invoice", icon: ReceiptText },
    ],
  },
  {
    id: 4,
    label: "Gestão",
    items: [
      { title: "Usuários", url: "/dashboard/users", icon: Users },
      { title: "Opiniões", url: "/dashboard/feedback", icon: MessageSquareText },
      { title: "Registro", url: "/dashboard/registro", icon: ScrollText },
      { title: "Marca", url: "/dashboard/marca", icon: Palette },
      { title: "Planos", url: "/dashboard/billing", icon: CreditCard },
    ],
  },
];
