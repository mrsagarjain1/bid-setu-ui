import {
  FileText,
  GitCompare,
  Home,
  LayoutDashboard,
  MessageSquare,
  RefreshCw,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const navItems: readonly NavItem[] = [
  { label: "Home", href: "/", icon: Home },
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Tenders", href: "/tenders", icon: FileText },
  { label: "Ask", href: "/ask", icon: MessageSquare },
  { label: "Compare", href: "/compare", icon: GitCompare },
  { label: "Collect & read", href: "/admin", icon: RefreshCw },
  { label: "Settings", href: "/settings", icon: Settings },
];

/** The section stays highlighted on its sub-pages (a tender page keeps "Tenders" lit). */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/" || href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
