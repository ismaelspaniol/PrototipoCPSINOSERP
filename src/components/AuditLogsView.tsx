import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Download,
  Filter,
  History,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { AuditActionType, AuditLogEntry } from '../types';

interface AuditLogsViewProps {
  logs: AuditLogEntry[];
  onFeedback: (msg: string) => void;
}

const ACTION_TYPES: Array<'Todas' | AuditActionType> = [
  'Todas',
  'Alterou ata',
  'Aprovou reserva',
  'Rejeitou / Cancelou reserva',
  'Remanejou saldo',
  'Adesão (Carona)',
  'Importou / Criou ata',
  'Cadastro / Governança',
];

export const AuditLogsView: React.FC<AuditLogsViewProps> = ({ logs, onFeedback }) => {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<'Todas' | AuditActionType>('Todas');
  const [municipalityFilter, setMunicipalityFilter] = useState<string>('Todos');

  const municipalitiesInLogs = useMemo(
    () => Array.from(new Set(logs.map((l) => l.municipality))).sort(),
    [logs]
  );

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (actionFilter !== 'Todas' && log.actionType !== actionFilter) return false;
      if (municipalityFilter !== 'Todos' && log.municipality !== municipalityFilter) return false;
      if (!q) return true;
      return (
        log.actor.toLowerCase().includes(q) ||
        log.role.toLowerCase().includes(q) ||
        log.municipality.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.actionType.toLowerCase().includes(q) ||
        log.resource.toLowerCase().includes(q) ||
        log.beforeSummary.toLowerCase().includes(q) ||
        log.afterSummary.toLowerCase().includes(q)
      );
    });
  }, [logs, search, actionFilter, municipalityFilter]);

  const hasFilters =
    search.trim() !== '' || actionFilter !== 'Todas' || municipalityFilter !== 'Todos';

  const handleExportLogs = () => {
    const header = [
      'Data/Hora',
      'Usuário',
      'Perfil',
      'Município',
      'Tipo de Ação',
      'Descrição da Ação',
      'Recurso',
      'Antes',
      'Depois',
      'IP Mascarado',
      'Base Legal LGPD',
    ];
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [
      header.map(esc).join(';'),
      ...filteredLogs.map((l) =>
        [
          l.timestamp,
          l.actor,
          l.role,
          l.municipality,
          l.actionType,
          l.action,
          l.resource,
          l.beforeSummary,
          l.afterSummary,
          l.ipMasked,
          l.lgpdBasis,
        ]
          .map(esc)
          .join(';')
      ),
    ].join('\n');

    const fileName = 'CPVALES_Trilha_Auditoria_SRP_2026-12-04.csv';
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    onFeedback(`Trilha de auditoria (${fileName}) exportada com ${filteredLogs.length} eventos.`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 hc:text-yellow-300">
            Controle Interno · Rastreabilidade e LGPD
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 hc:text-white">
            Auditoria (Logs do Sistema)
          </h1>
          <p className="text-sm text-slate-600 mt-1 hc:text-slate-200">
            Registro imutável de alterações em atas, aprovações de reservas, remanejamentos de saldos e governança com comparativo antes/depois.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportLogs}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#18181B] hover:bg-zinc-800 text-white transition-colors shrink-0 hc:bg-yellow-400 hc:text-black"
        >
          <Download className="w-4 h-4" />
          Exportar Trilha (CSV)
        </button>
      </div>

      {/* Filters & Compliance Strip */}
      <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3 hc:bg-zinc-950 hc:border-white">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por usuário, ata, protocolo ou conteúdo antes/depois..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 hc:bg-black hc:border-white hc:text-white"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value as 'Todas' | AuditActionType)}
                aria-label="Filtrar por tipo de ação"
                className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
              >
                {ACTION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type === 'Todas' ? 'Todos os tipos de ação' : type}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={municipalityFilter}
              onChange={(e) => setMunicipalityFilter(e.target.value)}
              aria-label="Filtrar por município ou órgão"
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
            >
              <option value="Todos">Todos os municípios / entes</option>
              {municipalitiesInLogs.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setActionFilter('Todas');
                  setMunicipalityFilter('Todos');
                }}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 hc:border-white hc:text-yellow-300"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* Quick Action Type Filter Chips (Flat institutional tabs, no rounded-full pills) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 hc:border-slate-800">
          {ACTION_TYPES.map((type) => {
            const active = actionFilter === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setActionFilter(type)}
                className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-[#18181B] text-white border-[#18181B] hc:bg-yellow-400 hc:text-black hc:border-yellow-400'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hc:bg-black hc:text-white hc:border-slate-600'
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
      </div>

      {/* Audit Table */}
      <div className="bg-white border border-slate-200 rounded-md overflow-hidden hc:bg-zinc-950 hc:border-white">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hc:border-white">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-slate-500 hc:text-yellow-300" />
            <h2 className="text-sm font-semibold text-slate-900 hc:text-white">
              Eventos Registrados ({filteredLogs.length} de {logs.length})
            </h2>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 hc:text-slate-300">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 hc:text-emerald-300" />
            <span>IPs mascarados · Retenção mínima de 5 anos (LGPD / TCE-RS)</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hc:bg-black hc:border-white hc:text-yellow-300">
                <th className="py-3 px-4 whitespace-nowrap">Data / Hora</th>
                <th className="py-3 px-4">Usuário / Perfil</th>
                <th className="py-3 px-4">Município / Ente</th>
                <th className="py-3 px-4">Ação / Recurso</th>
                <th className="py-3 px-4 min-w-[320px]">Resumo Comparativo (Antes → Depois)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs hc:divide-slate-700">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="align-top hover:bg-slate-50/70 hc:hover:bg-zinc-900">
                  <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap hc:text-yellow-300">
                    <p className="font-semibold text-slate-900 hc:text-yellow-300">{log.timestamp}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 hc:text-slate-400">
                      IP {log.ipMasked}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <p className="font-semibold text-slate-900 text-xs sm:text-sm hc:text-white">
                      {log.actor}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 hc:text-slate-300">
                      Perfil: {log.role}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 font-medium hc:text-white">
                    {log.municipality}
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C8102E] hc:text-yellow-300">
                      {log.actionType} · <span className="font-mono text-slate-600 hc:text-slate-200">{log.resource}</span>
                    </p>
                    <p className="text-xs text-slate-800 font-medium mt-0.5 leading-snug hc:text-white">
                      {log.action}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1 hc:text-slate-400">
                      {log.lgpdBasis}
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-start gap-2">
                        <span className="text-[10px] font-mono uppercase font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded shrink-0 hc:bg-black hc:text-slate-300 hc:border-slate-600">
                          Antes
                        </span>
                        <span className="text-slate-600 leading-snug hc:text-slate-300">
                          {log.beforeSummary}
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-mono uppercase font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded shrink-0 hc:bg-yellow-400 hc:text-black hc:border-yellow-400">
                          <ArrowRight className="w-2.5 h-2.5" />
                          Depois
                        </span>
                        <span className="text-slate-900 font-medium leading-snug hc:text-white">
                          {log.afterSummary}
                        </span>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-slate-500 hc:text-slate-300">
                    Nenhum evento de auditoria encontrado para os filtros informados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
