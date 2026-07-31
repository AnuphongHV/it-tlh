import {
  Printer, Wifi, Mail, KeyRound, Shield, AppWindow, Monitor, CircleHelp,
  HelpCircle, Laptop, HardDrive, Cloud, Lock, User, Settings, FileText,
  type LucideIcon,
} from "lucide-react";

const map: Record<string, LucideIcon> = {
  printer: Printer,
  wifi: Wifi,
  mail: Mail,
  "key-round": KeyRound,
  shield: Shield,
  "app-window": AppWindow,
  monitor: Monitor,
  "circle-help": CircleHelp,
  "help-circle": HelpCircle,
  laptop: Laptop,
  "hard-drive": HardDrive,
  cloud: Cloud,
  lock: Lock,
  user: User,
  settings: Settings,
  "file-text": FileText,
};

export const availableIcons = Object.keys(map);

export function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && map[name]) || CircleHelp;
  return <Icon className={className} />;
}
