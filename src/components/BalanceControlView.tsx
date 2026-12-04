import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Scale,
} from 'lucide-react';
import {
  AtaRecord,
  BalanceTransferLog,
  RoleProfile,
  UserRole,
} from '../types';
import { INITIAL_MUNICIPALITIES } from '../data/mockData';

interface BalanceControlViewProps {
  role: UserRole;
  roleProfile: RoleProfile;
  atas: AtaRecord[];
  transferLogs: BalanceTransferLog[];
  onOpenReallocate: (ataId: string, fromMunicipalityId?: string) => void;
  onOpenAtaSaldos: (ataId: string) => void;
}

export const BalanceControlView: React.FC<BalanceControlViewProps> = ({
  role,
  roleProfile,
  atas,
  transferLogs,
  onOpenReallocate,
  onOpenAtaSaldos,
}) => {
  const activeAtas = useMemo(() => {
    return atas.filter((a) => {
      if (a.status === 'Cancelada' || a.status === 'Encerrada') return false;
      if (role === 'fornecedor' && roleProfile.supplierId && a.supplierId !== roleProfile.supplierId) {
        return false;
      }
      if (
        role === 'municipio' &&
        roleProfile.municipalityId &&
        !a.participatingMunicipalities.includes(roleProfile.municipalityId)
      ) {
        return false;
      }
      return true;
    });
  }, [atas, role, roleProfile]);

  const [selectedAtaFilter, setSelectedAtaFilter] = useState<string>(
    activeAtas[0]?.id ?? 'Todas'
  );
  const [municipalityFilter, setMunicipalityFilter] = useState<string>('Todos');
  const [alertFilter, setAlertFilter] = useState<'Todos' | 'Critico' | 'Disponivel'>('Todos');

  // Ensure selectedAtaFilter stays valid when role changes
  const effectiveAtaFilter =
    selectedAtaFilter === 'Todas' || activeAtas.some((a) => a.id === selectedAtaFilter)
      ? selectedAtaFilter
      : activeAtas[0]?.id ?? 'Todas';

  const balanceRows = useMemo(() => {
    const targetAtas =
      effectiveAtaFilter === 'Todas'
        ? activeAtas
        : activeAtas.filter((a) => a.id === effectiveAtaFilter);

    const rows = targetAtas.flatMap((ata) =>
      ata.municipalityBalances.map((b) => {
        const available = Math.max(0, b.registeredQty - b.consumedQty);
        const pctConsumed =
          b.registeredQty > 0 ? Math.round((b.consumedQty / b.registeredQty) * 100) : 0;
        const pctRemaining = 100 - pctConsumed;
        return {
          ata,
          balance: b,
          available,
          pctConsumed,
          pctRemaining,
        };
      })
    );

    return rows.filter((row) => {
      if (municipalityFilter !== 'Todos' && row.balance.municipalityId !== municipalityFilter) {
        return false;
      }
      if (alertFilter === 'Critico' && row.pctRemaining >= 15) return false;
      if (alertFilter === 'Disponivel' && row.pctRemaining < 15) return false;
      return true;
    });
  }, [activeAtas, effectiveAtaFilter, municipalityFilter, alertFilter]);

  const criticalCount = useMemo(() => {
    return activeAtas.reduce((acc, ata) => {
      const lows = ata.municipalityBalances.filter((b) => {
        const pctRem =
          b.registeredQty > 0
            ? ((b.registeredQty - b.consumedQty) / b.registeredQty) * 100
            : 0;
        return pctRem < 15;
      }).length;
      return acc + lows;
    }, 0);
  }, [activeAtas]);

  const selectedSingleAta =
    effectiveAtaFilter !== 'Todas'
      ? activeAtas.find((a) => a.id === effectiveAtaFilter) ?? null
      : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 hc:text-yellow-300">
            Monitoramento em Tempo Real · Decreto nº 11.462/2023 (Art. 30)
          </p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 hc:text-white mt-0.5">
            Controle de Saldos por Município
          </h1>
          <p className="text-sm text-slate-600 hc:text-zinc-200 mt-1">
            Acompanhe quantitativos registrados, consumidos e disponíveis e execute remanejamentos
            entre municípios consorciados.
          </p>
        </div>

        {selectedSingleAta && (
          <button
            type="button"
            onClick={() => onOpenReallocate(selectedSingleAta.id)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 hc:bg-yellow-400 hc:text-black"
          >
            <ArrowRightLeft className="w-4 h-4 shrink-0" />
            <span>Remanejar Saldo ({selectedSingleAta.number})</span>
          </button>
        )}
      </div>

      {/* Summary Strip (3 flat single-elevation cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5 hc:bg-zinc-950 hc:border-white">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 hc:text-zinc-300">
            <span>Atas Ativas Monitoradas</span>
            <Scale className="w-4 h-4 text-slate-400 hc:text-yellow-400" />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 hc:text-white">
            {activeAtas.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 hc:text-zinc-300">
            Cotas individuais por ente federado
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 hc:bg-zinc-950 hc:border-white">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 hc:text-zinc-300">
            <span>Cotas em Alerta (&lt; 15% disponível)</span>
            <AlertTriangle className="w-4 h-4 text-[#C8102E] hc:text-yellow-400" />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-[#C8102E] hc:text-yellow-400">
            {criticalCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 hc:text-zinc-300">
            Elegíveis para remanejamento imediato
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 hc:bg-zinc-950 hc:border-white">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 hc:text-zinc-300">
            <span>Remanejamentos Registrados</span>
            <ArrowRightLeft className="w-4 h-4 text-emerald-700 hc:text-yellow-400" />
          </div>
          <p className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-slate-900 hc:text-white">
            {transferLogs.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 hc:text-zinc-300">
            Com histórico e trilha de auditoria LGPD
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hc:bg-zinc-950 hc:border-white">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="flex-1 min-w-0">
            <label htmlFor="saldos-ata-select" className="block text-[11px] font-semibold text-slate-500 hc:text-yellow-300 mb-1">
              Selecionar Ata de Registro de Preços
            </label>
            <select
              id="saldos-ata-select"
              value={effectiveAtaFilter}
              onChange={(e) => setSelectedAtaFilter(e.target.value)}
              className="w-full text-xs sm:text-sm font-medium bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-900 hc:bg-black hc:text-white hc:border-white"
            >
              <option value="Todas">Todas as Atas Ativas ({activeAtas.length})</option>
              {activeAtas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.number} — {a.object}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:w-56 shrink-0">
            <label htmlFor="saldos-city-select" className="block text-[11px] font-semibold text-slate-500 hc:text-yellow-300 mb-1">
              Município Consorciado
            </label>
            <select
              id="saldos-city-select"
              value={municipalityFilter}
              onChange={(e) => setMunicipalityFilter(e.target.value)}
              className="w-full text-xs sm:text-sm font-medium bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-900 hc:bg-black hc:text-white hc:border-white"
            >
              <option value="Todos">Todos os municípios</option>
              {INITIAL_MUNICIPALITIES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-end gap-1.5 pt-2 lg:pt-4">
          {([
            { id: 'Todos', label: 'Todos' },
            { id: 'Critico', label: 'Saldo crítico (<15%)' },
            { id: 'Disponivel', label: 'Disponível (≥15%)' },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setAlertFilter(opt.id)}
              className={`px-3 py-2 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 ${
                alertFilter === opt.id
                  ? 'bg-[#18181B] text-white font-semibold hc:bg-yellow-400 hc:text-black'
                  : 'border border-slate-200 text-slate-600 hover:bg-slate-50 hc:border-white hc:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Real-time Balances Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden hc:bg-zinc-950 hc:border-white">
        {balanceRows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 hc:text-zinc-300">
            Nenhum saldo encontrado para os filtros aplicados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 hc:bg-black hc:text-yellow-300 hc:border-white">
                  <th className="py-3 px-5 whitespace-nowrap">Ata / Município</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Qtd. Registrada</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Qtd. Consumida</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Saldo Disponível</th>
                  <th className="py-3 px-4 whitespace-nowrap">Execução</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 hc:divide-white/30">
                {balanceRows.map(({ ata, balance, available, pctConsumed, pctRemaining }) => {
                  const isCritical = pctRemaining < 15;
                  return (
                    <tr
                      key={`${ata.id}-${balance.municipalityId}`}
                      className="hover:bg-slate-50/70 transition-colors hc:hover:bg-zinc-900"
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900 hc:text-white">
                          {balance.municipalityName}
                          <span className="font-normal text-slate-400 hc:text-zinc-400 text-xs">
                            {' '}
                            · {balance.region}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 hc:text-yellow-300 truncate max-w-[320px]">
                          {ata.number} · {ata.object}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800 hc:text-white whitespace-nowrap">
                        {balance.registeredQty.toLocaleString('pt-BR')} {ata.unitLabel}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 hc:text-zinc-200 whitespace-nowrap">
                        {balance.consumedQty.toLocaleString('pt-BR')} {ata.unitLabel}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold whitespace-nowrap">
                        <span
                          className={
                            isCritical
                              ? 'text-[#C8102E] hc:text-yellow-400'
                              : 'text-emerald-700 hc:text-white'
                          }
                        >
                          {available.toLocaleString('pt-BR')} {ata.unitLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 min-w-[145px]">
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums mb-1">
                          <span
                            className={
                              isCritical
                                ? 'font-semibold text-[#C8102E] hc:text-yellow-400'
                                : 'text-slate-600 hc:text-zinc-300'
                            }
                          >
                            {pctConsumed}%
                          </span>
                          <span className="text-slate-400 hc:text-zinc-400">
                            {isCritical ? 'Crítico' : 'Regular'}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden hc:bg-zinc-800 hc:border hc:border-white/40">
                          <div
                            className={`h-full transition-all duration-300 ${
                              isCritical
                                ? 'bg-[#C8102E] hc:bg-yellow-400'
                                : 'bg-slate-700 hc:bg-white'
                            }`}
                            style={{ width: `${Math.min(pctConsumed, 100)}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            disabled={available <= 0}
                            onClick={() => onOpenReallocate(ata.id, balance.municipalityId)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#C8102E] hover:underline disabled:opacity-40 hc:text-yellow-400"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            <span>Remanejar</span>
                          </button>
                          <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
                            ·
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenAtaSaldos(ata.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 hc:text-white"
                          >
                            <span>Ver Ata</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Live History of Reallocations */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden hc:bg-zinc-950 hc:border-white">
        <div className="px-5 py-4 border-b border-slate-200 hc:border-white/40">
          <h2 className="text-sm font-semibold text-slate-900 hc:text-white">
            Histórico Recente de Remanejamentos de Saldo
          </h2>
          <p className="text-xs text-slate-500 hc:text-zinc-300 mt-0.5">
            Todas as transferências entre municípios são registradas instantaneamente nesta trilha.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600 hc:bg-black hc:text-yellow-300 hc:border-white">
                <th className="py-3 px-5 whitespace-nowrap">Data / Hora</th>
                <th className="py-3 px-4 whitespace-nowrap">Ata</th>
                <th className="py-3 px-4 whitespace-nowrap">Movimentação (Origem → Destino)</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Quantidade</th>
                <th className="py-3 px-5">Justificativa / Responsável</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 hc:divide-white/30">
              {transferLogs.map((log) => (
                <tr key={log.id} className="text-slate-700 hc:text-white">
                  <td className="py-3 px-5 font-mono tabular-nums whitespace-nowrap">
                    {log.timestamp}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900 hc:text-yellow-300 whitespace-nowrap">
                    {log.ataNumber}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap font-medium">
                    <span>{log.fromMunicipality}</span>
                    <span className="mx-1.5 text-slate-400">→</span>
                    <span className="text-emerald-700 font-semibold hc:text-yellow-300">
                      {log.toMunicipality}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                    {log.quantity.toLocaleString('pt-BR')} {log.unitLabel}
                  </td>
                  <td className="py-3 px-5 text-slate-600 hc:text-zinc-200">
                    <div>{log.justification}</div>
                    <div className="text-[11px] text-slate-400 hc:text-zinc-400 mt-0.5">
                      Autorizado por {log.author}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
