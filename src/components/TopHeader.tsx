import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Clock,
  Info,
  Menu,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { NavSection, NotificationItem, RoleProfile, UserRole } from '../types';

interface TopHeaderProps {
  activeSection: NavSection;
  role: UserRole;
  roleProfile: RoleProfile;
  onChangeRole: (role: UserRole) => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onClickNotification: (notification: NotificationItem) => void;
  onOpenMobileMenu: () => void;
}

const SECTION_LABELS: Record<NavSection, string> = {
  dashboard: 'Visão Geral',
  atas: 'Atas de Registro de Preços',
  saldos: 'Controle de Saldos',
  reservas: 'Reservas e Autorizações (AF)',
  adesoes: 'Adesões (Carona)',
  cadastros: 'Cadastros',
  relatorios: 'Relatórios',
  entregas: 'Ordens de Fornecimento',
  auditoria: 'Auditoria (Logs)',
};

const ROLES_LIST: Array<{ value: UserRole; label: string }> = [
  { value: 'consorcio', label: 'Consórcio' },
  { value: 'municipio', label: 'Município' },
  { value: 'fornecedor', label: 'Fornecedor' },
  { value: 'administrador', label: 'Administrador' },
];

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeSection,
  role,
  roleProfile,
  onChangeRole,
  notifications,
  onMarkAllRead,
  onClickNotification,
  onOpenMobileMenu,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const displayedNotifications = onlyUnread
    ? notifications.filter((n) => !n.read)
    : notifications;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen]);

  const getNotifIcon = (severity: NotificationItem['severity']) => {
    if (severity === 'critico') {
      return <AlertTriangle className="w-4 h-4 text-[#C8102E] hc:text-yellow-400 shrink-0 mt-0.5" />;
    }
    if (severity === 'alerta') {
      return <Clock className="w-4 h-4 text-amber-600 hc:text-yellow-300 shrink-0 mt-0.5" />;
    }
    return <Info className="w-4 h-4 text-slate-500 hc:text-white shrink-0 mt-0.5" />;
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 hc:bg-black hc:border-b-2 hc:border-white">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Mobile Menu + Contextual Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menu lateral"
            className="lg:hidden p-2 -ml-2 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 hc:text-white hc:border hc:border-white"
          >
            <Menu className="w-5 h-5" />
          </button>

          <nav aria-label="Localização atual" className="min-w-0">
            <ol className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <li className="text-slate-500 hc:text-zinc-300 whitespace-nowrap shrink-0 hidden sm:inline">
                CPVALES
              </li>
              <li className="text-slate-300 hc:text-white/60 hidden sm:inline" aria-hidden="true">
                /
              </li>
              <li className="font-semibold text-slate-900 hc:text-white truncate">
                {SECTION_LABELS[activeSection]}
              </li>
            </ol>
          </nav>
        </div>

        {/* Right: Quick Role Simulator + Notifications Bell */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {/* Quick Profile Simulator (Desktop segmented + Mobile select) */}
          <div className="flex items-center gap-2">
            <span className="hidden xl:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hc:text-yellow-300 whitespace-nowrap shrink-0">
              <UserCog className="w-3.5 h-3.5 shrink-0" />
              <span>Simular Perfil:</span>
            </span>

            {/* Desktop Segmented Control */}
            <div
              role="group"
              aria-label="Simular perfil de acesso"
              className="hidden md:flex items-center p-0.5 rounded-md bg-slate-100 border border-slate-200 hc:bg-black hc:border-white"
            >
              {ROLES_LIST.map((item) => {
                const active = role === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => onChangeRole(item.value)}
                    aria-pressed={active}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs font-semibold hc:bg-yellow-400 hc:text-black'
                        : 'text-slate-600 hover:text-slate-900 hc:text-white hc:hover:text-yellow-300'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Mobile/Compact Select */}
            <div className="md:hidden">
              <label htmlFor="mobile-role-select" className="sr-only">
                Simular Perfil
              </label>
              <select
                id="mobile-role-select"
                value={role}
                onChange={(e) => onChangeRole(e.target.value as UserRole)}
                className="text-xs font-medium bg-slate-100 border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 hc:bg-black hc:text-yellow-300 hc:border-white"
              >
                {ROLES_LIST.map((item) => (
                  <option key={item.value} value={item.value}>
                    Perfil: {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <span className="h-5 w-px bg-slate-200 hc:bg-white/40 shrink-0" aria-hidden="true" />

          {/* Notifications Bell & Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-expanded={notifOpen}
              aria-haspopup="true"
              aria-label={`Notificações${unreadCount > 0 ? `, ${unreadCount} não lidas` : ''}`}
              className={`relative p-2 rounded-md border transition-colors ${
                notifOpen
                  ? 'bg-slate-100 border-slate-300 text-slate-900 hc:bg-yellow-400 hc:text-black hc:border-yellow-400'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 hc:bg-black hc:text-white hc:border-white'
              }`}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded bg-[#C8102E] text-white text-[10px] font-mono font-semibold tabular-nums flex items-center justify-center hc:bg-yellow-400 hc:text-black">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-[360px] max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden z-50 hc:bg-black hc:border-2 hc:border-white">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50 hc:bg-zinc-950 hc:border-white">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 hc:text-white">
                      Notificações · {roleProfile.shortLabel}
                    </h3>
                    <p className="text-[11px] text-slate-500 hc:text-zinc-300">
                      {unreadCount > 0
                        ? `${unreadCount} alerta${unreadCount > 1 ? 's' : ''} não lido${unreadCount > 1 ? 's' : ''}`
                        : 'Todas as notificações foram lidas'}
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#C8102E] hover:underline hc:text-yellow-300 whitespace-nowrap"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Marcar lidas</span>
                    </button>
                  )}
                </div>

                {/* Filter tabs */}
                <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-3 text-xs hc:border-white/40">
                  <button
                    type="button"
                    onClick={() => setOnlyUnread(false)}
                    className={`font-medium transition-colors ${
                      !onlyUnread
                        ? 'text-slate-900 underline underline-offset-4 hc:text-yellow-300'
                        : 'text-slate-500 hover:text-slate-800 hc:text-zinc-300'
                    }`}
                  >
                    Todas ({notifications.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlyUnread(true)}
                    className={`font-medium transition-colors ${
                      onlyUnread
                        ? 'text-slate-900 underline underline-offset-4 hc:text-yellow-300'
                        : 'text-slate-500 hover:text-slate-800 hc:text-zinc-300'
                    }`}
                  >
                    Não lidas ({unreadCount})
                  </button>
                </div>

                {/* Notification list */}
                <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100 hc:divide-white/30">
                  {displayedNotifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-slate-500 hc:text-zinc-300">
                      <ShieldCheck className="w-6 h-6 mx-auto mb-2 text-slate-400 hc:text-yellow-400" />
                      Nenhuma pendência nesta visualização.
                    </div>
                  ) : (
                    displayedNotifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onClickNotification(item);
                          setNotifOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors hover:bg-slate-50 hc:hover:bg-zinc-900 ${
                          !item.read
                            ? 'bg-red-50/30 hc:bg-zinc-950'
                            : 'bg-white hc:bg-black'
                        }`}
                      >
                        {getNotifIcon(item.severity)}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs leading-snug ${
                                !item.read
                                  ? 'font-semibold text-slate-900 hc:text-yellow-300'
                                  : 'font-medium text-slate-700 hc:text-white'
                              }`}
                            >
                              {item.title}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 hc:text-zinc-300 leading-relaxed line-clamp-2">
                            {item.description}
                          </p>
                          <div className="text-[11px] text-slate-400 hc:text-zinc-400 flex items-center gap-1.5">
                            <span>{item.timestamp}</span>
                            {!item.read && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-[#C8102E] hc:text-yellow-400">
                                  Nova
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
