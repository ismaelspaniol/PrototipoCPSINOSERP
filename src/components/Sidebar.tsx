import React from 'react';
import {
  BarChart3,
  ClipboardCheck,
  FileSignature,
  FileSpreadsheet,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Scale,
  ShieldAlert,
  Truck,
  X,
} from 'lucide-react';
import { NavSection, RoleProfile, UserRole } from '../types';
import { ConsortiumCrest } from './ConsortiumCrest';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  roleProfile: RoleProfile;
  role: UserRole;
  pendingReservationsCount: number;
  pendingAdherencesCount: number;
  expiringAtasCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
}

interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roleLabels?: Partial<Record<UserRole, string>>;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard },
  {
    id: 'atas',
    label: 'Atas de Registro de Preços',
    icon: FileSpreadsheet,
    roleLabels: {
      fornecedor: 'Atas de Registro de Preços',
      municipio: 'Atas de Registro de Preços',
    },
  },
  {
    id: 'saldos',
    label: 'Controle de Saldos',
    icon: Scale,
  },
  {
    id: 'reservas',
    label: 'Reservas e Autorizações (AF)',
    icon: ClipboardCheck,
    roleLabels: {
      municipio: 'Reservas e Autorizações (AF)',
    },
  },
  {
    id: 'adesoes',
    label: 'Adesões (Carona)',
    icon: FileSignature,
  },
  {
    id: 'entregas',
    label: 'Ordens de Fornecimento',
    icon: Truck,
  },
  {
    id: 'cadastros',
    label: 'Cadastros',
    icon: FolderKanban,
  },
  {
    id: 'relatorios',
    label: 'Relatórios',
    icon: BarChart3,
  },
  {
    id: 'auditoria',
    label: 'Auditoria (Logs)',
    icon: ShieldAlert,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  roleProfile,
  role,
  pendingReservationsCount,
  pendingAdherencesCount,
  expiringAtasCount,
  mobileOpen,
  onCloseMobile,
  onLogout,
}) => {
  const visibleItems = NAV_ITEMS.filter((item) =>
    roleProfile.allowedSections.includes(item.id)
  );

  const getCounter = (id: NavSection): number | null => {
    if (id === 'reservas' && pendingReservationsCount > 0) return pendingReservationsCount;
    if (id === 'adesoes' && pendingAdherencesCount > 0) return pendingAdherencesCount;
    if (id === 'atas' && expiringAtasCount > 0) return expiringAtasCount;
    return null;
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#18181B] text-zinc-200 hc:bg-black hc:text-white hc:border-r-2 hc:border-white select-none">
      {/* Brand Block */}
      <div className="px-5 py-5 border-b border-zinc-800/90 hc:border-white/50 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <ConsortiumCrest size="sm" variant="dark" />
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-white truncate">
              SRP Vale
            </div>
            <div className="text-[11px] text-zinc-400 hc:text-yellow-300 truncate">
              CPVALES · Vale do Sinos
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Fechar menu"
          className="lg:hidden p-1.5 rounded text-zinc-400 hover:text-white hover:bg-zinc-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav
        aria-label="Navegação principal"
        className="flex-1 px-3 py-5 space-y-1 overflow-y-auto"
      >
        <div className="px-2.5 pb-2 text-[11px] font-medium text-zinc-500 hc:text-yellow-300">
          Módulos habilitados · {roleProfile.shortLabel}
        </div>
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const label = item.roleLabels?.[role] ?? item.label;
          const counter = getCounter(item.id);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-md text-sm transition-colors text-left ${
                isActive
                  ? 'bg-[#C8102E] text-white font-semibold hc:bg-yellow-400 hc:text-black'
                  : 'text-zinc-300 hover:bg-zinc-800/80 hover:text-white font-medium hc:text-white hc:hover:bg-zinc-900 hc:hover:text-yellow-300'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-white hc:text-black'
                      : 'text-zinc-400 hc:text-yellow-400'
                  }`}
                />
                <span className="truncate">{label}</span>
              </span>
              {counter !== null && (
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    isActive
                      ? 'text-white/90 hc:text-black font-semibold'
                      : 'text-[#EAB308] hc:text-yellow-400 font-medium'
                  }`}
                >
                  {counter}
                </span>
              )}
            </button>
          );
        })}

        {/* Active Role Permissions Snapshot */}
        <div className="mt-6 pt-5 border-t border-zinc-800/90 hc:border-white/40 px-2.5 space-y-2">
          <p className="text-[11px] font-medium text-[#EAB308] hc:text-yellow-300">
            Permissões do perfil ativo
          </p>
          <ul className="space-y-1.5 text-xs text-zinc-400 hc:text-zinc-200 leading-snug">
            {roleProfile.permissionsSummary.slice(0, 3).map((perm, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span
                  className="text-zinc-600 hc:text-yellow-400 select-none"
                  aria-hidden="true"
                >
                  —
                </span>
                <span>{perm}</span>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Logged User & Logout Footer */}
      <div className="p-4 border-t border-zinc-800/90 hc:border-white/50 space-y-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-white truncate">{roleProfile.userName}</p>
          <p className="text-[11px] text-zinc-400 hc:text-zinc-200 truncate">
            {roleProfile.userTitle}
          </p>
          <p className="text-[11px] text-zinc-500 hc:text-yellow-300 truncate mt-0.5">
            {roleProfile.organization}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-zinc-700/80 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors hc:border-white hc:text-white hc:hover:bg-yellow-400 hc:hover:text-black"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Encerrar sessão</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0">{sidebarContent}</aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação"
        >
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-[280px] max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
