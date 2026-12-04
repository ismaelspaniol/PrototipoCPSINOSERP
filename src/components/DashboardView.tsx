import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  ClipboardList,
  FileSpreadsheet,
  Plus,
  TrendingUp,
} from 'lucide-react';
import {
  AtaRecord,
  CategoryType,
  MunicipalityConsumption,
  NavSection,
  NotificationItem,
  ReservationRecord,
  RoleProfile,
  UserRole,
} from '../types';
import { formatBRL, formatBRLCompact } from '../data/mockData';

interface DashboardViewProps {
  role: UserRole;
  roleProfile: RoleProfile;
  atas: AtaRecord[];
  reservations: ReservationRecord[];
  municipalities: MunicipalityConsumption[];
  notifications: NotificationItem[];
  onNavigate: (section: NavSection, targetId?: string) => void;
  onOpenNewReservation: () => void;
}

const CATEGORIES: CategoryType[] = [
  'Todas',
  'Saúde',
  'Infraestrutura',
  'Educação',
  'Tecnologia',
  'Frota e Energia',
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  role,
  roleProfile,
  atas,
  reservations,
  municipalities,
  notifications,
  onNavigate,
  onOpenNewReservation,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('Todas');
  const [regionFilter, setRegionFilter] = useState<'Todas' | 'Vale do Sinos' | 'Vale Germânico'>(
    'Todas'
  );
  const [selectedCityId, setSelectedCityId] = useState<string>('nh');

  // Filter data contextually by simulated role
  const scopedAtas = useMemo(() => {
    if (role === 'fornecedor' && roleProfile.supplierId) {
      return atas.filter((a) => a.supplierId === roleProfile.supplierId);
    }
    if (role === 'municipio' && roleProfile.municipalityId) {
      return atas.filter((a) =>
        a.participatingMunicipalities.includes(roleProfile.municipalityId!)
      );
    }
    return atas;
  }, [atas, role, roleProfile]);

  const scopedReservations = useMemo(() => {
    if (role === 'fornecedor' && roleProfile.supplierId) {
      return reservations.filter((r) => r.supplierId === roleProfile.supplierId);
    }
    if (role === 'municipio' && roleProfile.municipalityId) {
      return reservations.filter((r) => r.municipalityId === roleProfile.municipalityId);
    }
    return reservations;
  }, [reservations, role, roleProfile]);

  // Dynamic KPIs
  const activeScopedAtas = scopedAtas.filter(
    (a) => a.status === 'Vigente' || a.status === 'A Vencer'
  );
  const pendingReservations = scopedReservations.filter((r) => r.status === 'Pendente');
  const pendingValue = pendingReservations.reduce((acc, r) => acc + r.value, 0);
  const expiring30Days = activeScopedAtas.filter((a) => a.daysToExpire > 0 && a.daysToExpire <= 30);
  const totalExecuted = useMemo(() => {
    if (role === 'municipio' && roleProfile.municipalityId) {
      const m = municipalities.find((c) => c.id === roleProfile.municipalityId);
      return m ? m.executedTotal : 0;
    }
    if (role === 'fornecedor') {
      return scopedAtas.reduce((acc, a) => acc + a.executedValue, 0);
    }
    return municipalities.reduce((acc, m) => acc + m.executedTotal, 0);
  }, [role, roleProfile, municipalities, scopedAtas]);

  const totalQuota = useMemo(() => {
    if (role === 'municipio' && roleProfile.municipalityId) {
      const m = municipalities.find((c) => c.id === roleProfile.municipalityId);
      return m ? m.quotaTotal : 1;
    }
    if (role === 'fornecedor') {
      return scopedAtas.reduce((acc, a) => acc + a.totalValue, 0) || 1;
    }
    return municipalities.reduce((acc, m) => acc + m.quotaTotal, 0) || 1;
  }, [role, roleProfile, municipalities, scopedAtas]);

  const executedPct = ((totalExecuted / totalQuota) * 100).toFixed(1).replace('.', ',');

  // Municipality Chart data
  const filteredMunicipalities = useMemo(() => {
    return municipalities
      .filter((m) => (regionFilter === 'Todas' ? true : m.region === regionFilter))
      .map((m) => {
        const value =
          selectedCategory === 'Todas' ? m.executedTotal : m.byCategory[selectedCategory];
        return { ...m, displayValue: value };
      })
      .sort((a, b) => b.displayValue - a.displayValue);
  }, [municipalities, regionFilter, selectedCategory]);

  const maxChartValue = useMemo(() => {
    return Math.max(...filteredMunicipalities.map((m) => m.displayValue), 1);
  }, [filteredMunicipalities]);

  const selectedMunicipality =
    filteredMunicipalities.find((m) => m.id === selectedCityId) ?? filteredMunicipalities[0];

  const priorityAtas = useMemo(() => {
    return [...activeScopedAtas]
      .sort((a, b) => a.daysToExpire - b.daysToExpire)
      .slice(0, 5);
  }, [activeScopedAtas]);

  const roleHeaderCopy: Record<UserRole, { title: string; subtitle: string }> = {
    consorcio: {
      title: 'Painel Gerenciador de Atas (SRP)',
      subtitle:
        'Acompanhamento consolidado das compras compartilhadas do Vale do Sinos e Vale Germânico · Exercício 2026.',
    },
    municipio: {
      title: 'Painel Municipal — Novo Hamburgo',
      subtitle:
        'Controle da cota municipal, atas disponíveis para empenho e status das suas solicitações de reserva.',
    },
    fornecedor: {
      title: 'Portal do Fornecedor — SulMed Distribuidora',
      subtitle:
        'Acompanhamento de atas homologadas, saldos remanescentes por município e ordens de fornecimento.',
    },
    administrador: {
      title: 'Painel Executivo de Governança e Controle Interno',
      subtitle:
        'Indicadores consolidados do Consórcio, integridade PNCP/LicitaCon e trilhas de conformidade LGPD.',
    },
  };

  return (
    <div className="space-y-6">
      {/* Page Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 hc:text-yellow-300">
            {roleProfile.organization} · Atualizado em 04/12/2026
          </p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 hc:text-white mt-0.5 text-balance">
            {roleHeaderCopy[role].title}
          </h1>
          <p className="text-sm text-slate-600 hc:text-zinc-200 mt-1 max-w-3xl">
            {roleHeaderCopy[role].subtitle}
          </p>
        </div>

        {/* Single Dominant Action Button per Role */}
        <div className="shrink-0">
          {role === 'municipio' ? (
            <button
              type="button"
              onClick={onOpenNewReservation}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap hc:bg-yellow-400 hc:text-black hc:hover:bg-yellow-300"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Solicitar Nova Reserva</span>
            </button>
          ) : role === 'fornecedor' ? (
            <button
              type="button"
              onClick={() => onNavigate('entregas')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#18181B] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap hc:bg-yellow-400 hc:text-black"
            >
              <span>Gerenciar Ordens de Fornecimento</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('reservas')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap hc:bg-yellow-400 hc:text-black hc:hover:bg-yellow-300"
            >
              <span>Analisar Reservas Pendentes ({pendingReservations.length})</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          )}
        </div>
      </div>

      {/* 4 Core KPIs Row */}
      <section aria-label="Indicadores principais" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Atas Vigentes */}
        <button
          type="button"
          onClick={() => onNavigate('atas')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors hc:bg-zinc-950 hc:border-white hc:hover:border-yellow-400"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 hc:text-zinc-300">
            <span>Atas Vigentes</span>
            <FileSpreadsheet className="w-4 h-4 text-slate-400 hc:text-yellow-400 shrink-0" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 hc:text-white">
              {activeScopedAtas.length}
            </span>
            <span className="text-xs text-slate-500 hc:text-zinc-300">atas ativas</span>
          </div>
          <p className="mt-2 text-xs text-slate-500 hc:text-zinc-300">
            {scopedAtas.length} no catálogo · 100% publicadas no PNCP
          </p>
        </button>

        {/* KPI 2: Reservas Pendentes */}
        <button
          type="button"
          onClick={() => onNavigate(role === 'fornecedor' ? 'entregas' : 'reservas')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors hc:bg-zinc-950 hc:border-white hc:hover:border-yellow-400"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 hc:text-zinc-300">
            <span>{role === 'fornecedor' ? 'Ordens Aguardando Aceite' : 'Reservas Pendentes'}</span>
            <ClipboardList className="w-4 h-4 text-amber-600 hc:text-yellow-400 shrink-0" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 hc:text-white">
              {pendingReservations.length}
            </span>
            <span className="text-xs font-medium text-amber-700 hc:text-yellow-300">
              em análise
            </span>
          </div>
          <p className="mt-2 text-xs font-mono tabular-nums text-slate-500 hc:text-zinc-300">
            {formatBRL(pendingValue)} solicitados
          </p>
        </button>

        {/* KPI 3: Atas a Vencer em 30 dias */}
        <button
          type="button"
          onClick={() => onNavigate('atas')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors hc:bg-zinc-950 hc:border-white hc:hover:border-yellow-400"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 hc:text-zinc-300">
            <span>Atas a Vencer em 30 dias</span>
            <CalendarClock className="w-4 h-4 text-[#C8102E] hc:text-yellow-400 shrink-0" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#C8102E] hc:text-yellow-400">
              {expiring30Days.length}
            </span>
            <span className="text-xs font-medium text-[#C8102E] hc:text-yellow-300">
              atenção imediata
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500 hc:text-zinc-300">
            {expiring30Days.filter((a) => a.eligibleForExtension).length} elegíveis à prorrogação
            (Art. 84)
          </p>
        </button>

        {/* KPI 4: Volume Executado */}
        <button
          type="button"
          onClick={() => onNavigate('relatorios')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors hc:bg-zinc-950 hc:border-white hc:hover:border-yellow-400"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 hc:text-zinc-300">
            <span>Volume Executado (2026)</span>
            <TrendingUp className="w-4 h-4 text-emerald-700 hc:text-yellow-400 shrink-0" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 hc:text-white">
              {formatBRLCompact(totalExecuted)}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500 hc:text-zinc-300 font-mono tabular-nums">
            {executedPct}% do teto ({formatBRLCompact(totalQuota)})
          </p>
        </button>
      </section>

      {/* Main Analytics Split: Consumption by Municipality (7 cols) + Recent Alerts (5 cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Consumption by Municipality Bar Chart */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col justify-between hc:bg-zinc-950 hc:border-white">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100 hc:border-white/30">
              <div>
                <h2 className="text-base font-semibold text-slate-900 hc:text-white">
                  Consumo por Município Consorciado
                </h2>
                <p className="text-xs text-slate-500 hc:text-zinc-300 mt-0.5">
                  Execução acumulada em atas SRP no exercício de 2026 · Clique em um município para
                  detalhar.
                </p>
              </div>

              {/* Region Filter */}
              <div
                role="group"
                aria-label="Filtrar por região"
                className="inline-flex items-center p-0.5 rounded-md bg-slate-100 border border-slate-200 self-start shrink-0 hc:bg-black hc:border-white"
              >
                {(['Todas', 'Vale do Sinos', 'Vale Germânico'] as const).map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setRegionFilter(reg)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                      regionFilter === reg
                        ? 'bg-white text-slate-900 shadow-xs font-semibold hc:bg-yellow-400 hc:text-black'
                        : 'text-slate-600 hover:text-slate-900 hc:text-white'
                    }`}
                  >
                    {reg === 'Todas' ? 'Todos' : reg}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1.5 py-3 overflow-x-auto">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#18181B] text-white font-semibold hc:bg-yellow-400 hc:text-black'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 hc:text-zinc-200 hc:hover:bg-zinc-900'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Clean Institutional Horizontal Bar Chart */}
            <div className="mt-2 space-y-2.5" role="list" aria-label="Gráfico de consumo por município">
              {filteredMunicipalities.map((city) => {
                const widthPct = Math.max((city.displayValue / maxChartValue) * 100, 4);
                const quotaPct = Math.round((city.executedTotal / city.quotaTotal) * 100);
                const isSelected = selectedMunicipality?.id === city.id;
                const isOwnMunicipality =
                  role === 'municipio' && roleProfile.municipalityId === city.id;

                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => setSelectedCityId(city.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-md transition-colors ${
                      isSelected
                        ? 'bg-slate-50 ring-1 ring-slate-200 hc:bg-zinc-900 hc:ring-yellow-400'
                        : 'hover:bg-slate-50/70 hc:hover:bg-zinc-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`font-semibold truncate ${
                            isOwnMunicipality
                              ? 'text-[#C8102E] hc:text-yellow-400'
                              : 'text-slate-800 hc:text-white'
                          }`}
                        >
                          {city.name}
                        </span>
                        <span className="text-[11px] text-slate-400 hc:text-zinc-400 hidden sm:inline whitespace-nowrap">
                          · {city.region}
                        </span>
                        {isOwnMunicipality && (
                          <span className="text-[11px] font-semibold text-[#C8102E] hc:text-yellow-300 whitespace-nowrap">
                            · Seu ente
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                        <span className="text-[11px] text-slate-500 hc:text-zinc-300 hidden sm:inline">
                          {quotaPct}% cota
                        </span>
                        <span className="font-semibold text-slate-900 hc:text-white">
                          {formatBRL(city.displayValue)}
                        </span>
                      </div>
                    </div>

                    {/* Bar Track */}
                    <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden hc:bg-zinc-800 hc:border hc:border-white/40">
                      <div
                        className={`h-full rounded-sm transition-all duration-300 ${
                          isOwnMunicipality || isSelected
                            ? 'bg-[#C8102E] hc:bg-yellow-400'
                            : city.region === 'Vale Germânico'
                              ? 'bg-[#3F3F46] hc:bg-white'
                              : 'bg-slate-700 hc:bg-white/85'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Municipality Unboxed Detail Strip */}
          {selectedMunicipality && (
            <div className="mt-5 pt-4 border-t border-slate-200 hc:border-white/40 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div>
                <span className="font-semibold text-slate-900 hc:text-yellow-300">
                  {selectedMunicipality.name}
                </span>
                <span className="text-slate-500 hc:text-zinc-300">
                  {' '}
                  · Gestor: {selectedMunicipality.managerName} · {selectedMunicipality.activeAtas}{' '}
                  atas aderidas
                </span>
              </div>
              <div className="font-mono tabular-nums text-slate-600 hc:text-white">
                Saldo disponível:{' '}
                <strong className="text-slate-900 hc:text-yellow-400">
                  {formatBRL(
                    selectedMunicipality.quotaTotal - selectedMunicipality.executedTotal
                  )}
                </strong>
              </div>
            </div>
          )}
        </div>

        {/* Recent Alerts Panel */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col justify-between hc:bg-zinc-950 hc:border-white">
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 hc:border-white/30">
              <div>
                <h2 className="text-base font-semibold text-slate-900 hc:text-white">
                  Alertas Recentes
                </h2>
                <p className="text-xs text-slate-500 hc:text-zinc-300 mt-0.5">
                  Vencimentos, saldos críticos e movimentações prioritárias.
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-500 hc:text-yellow-300 shrink-0">
                {notifications.filter((n) => !n.read).length} não lidos
              </span>
            </div>

            <div className="divide-y divide-slate-100 hc:divide-white/30 mt-1">
              {notifications.slice(0, 5).map((alert) => {
                const severityLabel =
                  alert.severity === 'critico'
                    ? 'Crítico'
                    : alert.severity === 'alerta'
                      ? 'Atenção'
                      : 'Informativo';

                const severityTextClass =
                  alert.severity === 'critico'
                    ? 'text-[#C8102E] hc:text-yellow-400'
                    : alert.severity === 'alerta'
                      ? 'text-amber-700 hc:text-yellow-300'
                      : 'text-slate-500 hc:text-zinc-300';

                return (
                  <div key={alert.id} className="py-3.5 first:pt-3 last:pb-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2 min-w-0">
                        <AlertTriangle
                          className={`w-4 h-4 shrink-0 mt-0.5 ${severityTextClass}`}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[11px] font-semibold">
                            <span className={severityTextClass}>{severityLabel}</span>
                            <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-slate-400 font-normal hc:text-zinc-400">
                              {alert.timestamp}
                            </span>
                          </div>
                          <h3 className="text-xs sm:text-sm font-semibold text-slate-900 hc:text-white leading-snug mt-0.5">
                            {alert.title}
                          </h3>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 hc:text-zinc-300 leading-relaxed pl-6">
                      {alert.description}
                    </p>

                    <div className="pl-6 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onNavigate(alert.targetSection, alert.targetId)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#C8102E] hover:underline underline-offset-4 hc:text-yellow-400"
                      >
                        <span>
                          {alert.type === 'reserva' ? 'Analisar reserva' : 'Inspecionar ata'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200 hc:border-white/40 flex items-center justify-between text-xs">
            <span className="text-slate-500 hc:text-zinc-300">
              Monitoramento automático · Lei nº 14.133/2021
            </span>
            <button
              type="button"
              onClick={() => onNavigate('atas')}
              className="font-semibold text-slate-900 hover:text-[#C8102E] hc:text-yellow-300"
            >
              Ver todas as atas
            </button>
          </div>
        </div>
      </section>

      {/* Priority Atas Summary Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden hc:bg-zinc-950 hc:border-white">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 hc:border-white/40">
          <div>
            <h2 className="text-base font-semibold text-slate-900 hc:text-white">
              Atas Prioritárias por Vigência e Consumo
            </h2>
            <p className="text-xs text-slate-500 hc:text-zinc-300 mt-0.5">
              Ordenadas por proximidade de encerramento · Clique na linha para consultar itens e
              saldos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('atas')}
            className="text-xs font-semibold text-[#C8102E] hover:underline underline-offset-4 inline-flex items-center gap-1 hc:text-yellow-400"
          >
            <span>Abrir catálogo completo</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600 hc:bg-black hc:text-yellow-300 hc:border-white">
                <th className="py-3 px-5 whitespace-nowrap">Nº da Ata</th>
                <th className="py-3 px-4">Objeto / Fornecedor</th>
                <th className="py-3 px-4 whitespace-nowrap">Situação</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Vencimento</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Execução</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm hc:divide-white/30">
              {priorityAtas.map((ata) => {
                const pct = Math.round((ata.executedValue / ata.totalValue) * 100);
                const statusColor =
                  ata.status === 'Cancelada'
                    ? 'text-[#C8102E] hc:text-yellow-400 font-semibold'
                    : ata.status === 'A Vencer'
                      ? 'text-amber-700 hc:text-yellow-300 font-semibold'
                      : ata.status === 'Encerrada'
                        ? 'text-slate-500 hc:text-zinc-300 font-medium'
                        : 'text-emerald-700 hc:text-white font-semibold';

                return (
                  <tr
                    key={ata.id}
                    onClick={() => onNavigate('atas', ata.id)}
                    className="hover:bg-slate-50 transition-colors cursor-pointer hc:hover:bg-zinc-900"
                  >
                    <td className="py-3 px-5 font-mono text-xs font-semibold text-slate-900 hc:text-yellow-300 whitespace-nowrap">
                      <div>{ata.number}</div>
                      <div className="text-[11px] font-normal text-slate-500 hc:text-zinc-400">
                        {ata.pregao}
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-[360px]">
                      <div className="font-medium text-slate-900 hc:text-white truncate">
                        {ata.object}
                      </div>
                      <div className="text-xs text-slate-500 hc:text-zinc-300 truncate mt-0.5">
                        {ata.supplierName} · {ata.category}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`text-xs ${statusColor}`}>{ata.status}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                      <div className="text-slate-900 hc:text-white font-medium">{ata.endDate}</div>
                      <div
                        className={`text-[11px] ${
                          ata.daysToExpire <= 30
                            ? 'text-[#C8102E] font-semibold hc:text-yellow-400'
                            : 'text-slate-500 hc:text-zinc-400'
                        }`}
                      >
                        em {ata.daysToExpire} dias
                      </div>
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="font-mono tabular-nums text-xs font-semibold text-slate-900 hc:text-white">
                        {pct}% · {formatBRLCompact(ata.executedValue)}
                      </div>
                      <div className="w-28 ml-auto mt-1 h-1.5 bg-slate-100 rounded-sm overflow-hidden hc:bg-zinc-800">
                        <div
                          className={`h-full ${
                            pct >= 85
                              ? 'bg-[#C8102E] hc:bg-yellow-400'
                              : 'bg-slate-700 hc:bg-white'
                          }`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
