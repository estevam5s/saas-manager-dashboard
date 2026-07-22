import {
  Banknote,
  Bot,
  Calendar,
  ChartBar,
  Forklift,
  Gauge,
  GraduationCap,
  Headset,
  Kanban,
  LayoutDashboard,
  ListTodo,
  Lock,
  type LucideIcon,
  FolderGit2,
  Mail,
  Megaphone,
  MessageSquare,
  ReceiptText,
  Server,
  KeyRound,
  ShoppingBag,
  Tag,
  Terminal,
  ShieldCheck,
  TriangleAlert,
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
    label: "Painéis",
    items: [
      { title: "Visão geral", url: "/dashboard/default", icon: LayoutDashboard },
      { title: "Agentes", url: "/dashboard/agents", icon: Bot, isNew: true },
      { title: "Produtos", url: "/dashboard/products", icon: ShoppingBag },
      { title: "Backups (VPS)", url: "/dashboard/backups", icon: Server, isNew: true },
      { title: "Cofre", url: "/dashboard/vault", icon: KeyRound, isNew: true },
      { title: "Portfólio", url: "/dashboard/portfolio", icon: FolderGit2, isNew: true },
      { title: "Console Admin", url: "/dashboard/admin", icon: ShieldCheck, isNew: true },
      { title: "CLI saas", url: "/dashboard/cli", icon: Terminal, isNew: true },
      { title: "Análises", url: "/dashboard/analytics", icon: Gauge },
      { title: "Financeiro", url: "/dashboard/finance", icon: Banknote },
    ],
  },
  {
    id: 2,
    label: "Comercial",
    items: [
      { title: "Ofertas", url: "/dashboard/offers", icon: Tag },
      { title: "Campanhas", url: "/dashboard/campaigns", icon: Megaphone, isNew: true },
      { title: "Faturas", url: "/dashboard/invoice", icon: ReceiptText },
      { title: "CRM", url: "/dashboard/crm", icon: ChartBar },
    ],
  },
  {
    id: 3,
    label: "Comunicação",
    items: [
      { title: "E-mail", url: "/dashboard/mail", icon: Mail },
      { title: "Chat", url: "/dashboard/chat", icon: MessageSquare },
    ],
  },
  {
    id: 4,
    label: "Gestão",
    items: [
      { title: "Usuários", url: "/dashboard/users", icon: Users },
      { title: "Contato", url: "/dashboard/contact", icon: Headset },
      { title: "Incidentes", url: "/dashboard/incidents", icon: TriangleAlert },
      { title: "Operações", url: "/dashboard/logistics", icon: Forklift },
    ],
  },
  {
    id: 5,
    label: "Ferramentas",
    items: [
      { title: "Produtividade", url: "/dashboard/productivity", icon: ListTodo },
      { title: "Calendário", url: "/dashboard/calendar", icon: Calendar },
      { title: "Academia", url: "/dashboard/academy", icon: GraduationCap, isNew: true },
    ],
  },
];
