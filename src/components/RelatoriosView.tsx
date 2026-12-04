import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  FileSpreadsheet,
  FileText,
  Filter,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import {
  AtaRecord,
  MunicipalityConsumption,
  RoleProfile,
  SupplierRecord,
  UserRole,
} from '../types';

interface RelatoriosViewProps {
  role: UserRole;
  roleProfile: RoleProfile;
  atas: AtaRecord[];
  municipalities: MunicipalityConsumption[];
  suppliers: SupplierRecord[];
  onOpenAta: (ataId: string) => void;
  onExportSuccess: (message: string, format: 'PDF' | 'Excel') => void;
}

type PeriodOption = '30d' | 'q4_2026' | 's2_2026' | 'ano_2026';

const PERIOD_LABELS: Record<PeriodOption, string> = {
  '30d': 'Últimos 30 dias (Nov–Dez/2026)',
  q4_2026: '4º Trimestre de 2026',
  s2_2026: '2º Semestre de 2026',
  ano_2026: 'Exercício 2026 (Integral)',
};

// Period scale factor for realistic report slice simulation
const PERIOD_FACTOR: Record<PeriodOption, number> = {
  '30d': 0.18,
  q4_2026: 0.36,
  s2_2026: 0.64,
  ano_2026: 1,
};

const formatCurrency = (val: number) =>
  val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

interface ConsolidatedRow {
  key: string;
  ataId: string;
  ataNumber: string;
  ataStatus: AtaRecord['status'];
  endDate: string;
  daysToExpire: number;
  municipalityId: string;
  municipalityName: string;
  itemCode: string;
  itemDescription: string;
  supplierId: string;
  supplierName: string;
  unitLabel: string;
  registeredQty: number;
  consumedQty: number;
  availableQty: number;
  executedValue: number;
  availableValue: number;
}

export const RelatoriosView: React.FC<RelatoriosViewProps> = ({
  role,
  roleProfile,
  atas,
  municipalities,
  suppliers,
  onOpenAta,
  onExportSuccess,
}) => {
  const [period, setPeriod] = useState<PeriodOption>('ano_2026');
  const [municipalityFilter, setMunicipalityFilter] = useState<string>(
    role === 'municipio' && roleProfile.municipalityId ? roleProfile.municipalityId : 'Todos'
  );
  const [itemFilter, setItemFilter] = useState<string>('Todos');
  const [supplierFilter, setSupplierFilter] = useState<string>(
    role === 'fornecedor' && roleProfile.supplierId ? roleProfile.supplierId : 'Todos'
  );

  // Unique catalog items present across all Atas
  const uniqueItems = useMemo(() => {
    const map = new Map<string, string>();
    atas.forEach((ata) => {
      ata.items.forEach((it) => {
        if (!map.has(it.code)) {
          map.set(it.code, `${it.code} — ${it.description}`);
        }
      });
    });
    return Array.from(map.entries()).map(([code, label]) => ({ code, label }));
  }, [atas]);

  // Build consolidated rows (Ata x Município)
  const consolidatedRows = useMemo<ConsolidatedRow[]>(() => {
    const factor = PERIOD_FACTOR[period];
    const rows: ConsolidatedRow[] = [];

    atas.forEach((ata) => {
      if (supplierFilter !== 'Todos' && ata.supplierId !== supplierFilter) return;

      const matchedItem =
        itemFilter === 'Todos'
          ? ata.items[0]
          : ata.items.find((i) => i.code === itemFilter);
      if (!matchedItem) return;

      const totalRegisteredAcrossCities = ata.municipalityBalances.reduce(
        (sum, b) => sum + b.registeredQty,
        0
      );
      const avgUnitValue =
        totalRegisteredAcrossCities > 0 ? ata.totalValue / totalRegisteredAcrossCities : matchedItem.unitPrice;

      ata.municipalityBalances.forEach((bal) => {
        if (municipalityFilter !== 'Todos' && bal.municipalityId !== municipalityFilter) return;

        const scaledConsumed = Math.min(bal.registeredQty, Math.round(bal.consumedQty * factor));
        const availableQty = Math.max(0, bal.registeredQty - bal.consumedQty);
        const executedValue = Math.round(scaledConsumed * avgUnitValue);
        const availableValue = Math.round(availableQty * avgUnitValue);

        rows.push({
          key: `${ata.id}-${bal.municipalityId}-${matchedItem.code}`,
          ataId: ata.id,
          ataNumber: ata.number,
          ataStatus: ata.status,
          endDate: ata.endDate,
          daysToExpire: ata.daysToExpire,
          municipalityId: bal.municipalityId,
          municipalityName: bal.municipalityName,
          itemCode: matchedItem.code,
          itemDescription: matchedItem.description,
          supplierId: ata.supplierId,
          supplierName: ata.supplierName,
          unitLabel: ata.unitLabel,
          registeredQty: bal.registeredQty,
          consumedQty: scaledConsumed,
          availableQty,
          executedValue,
          availableValue,
        });
      });
    });

    return rows;
  }, [atas, period, municipalityFilter, itemFilter, supplierFilter]);

  const expiringAtas = useMemo(() => {
    return atas.filter((ata) => {
      if (supplierFilter !== 'Todos' && ata.supplierId !== supplierFilter) return false;
      if (
        municipalityFilter !== 'Todos' &&
        !ata.participatingMunicipalities.includes(municipalityFilter)
      ) {
        return false;
      }
      if (itemFilter !== 'Todos' && !ata.items.some((i) => i.code === itemFilter)) return false;
      return (ata.status === 'A Vencer' || ata.status === 'Vigente') && ata.daysToExpire > 0 && ata.daysToExpire <= 45;
    });
  }, [atas, supplierFilter, municipalityFilter, itemFilter]);

  const summary = useMemo(() => {
    const totalExecuted = consolidatedRows.reduce((acc, r) => acc + r.executedValue, 0);
    const totalAvailable = consolidatedRows.reduce((acc, r) => acc + r.availableValue, 0);
    const totalConsumedQty = consolidatedRows.reduce((acc, r) => acc + r.consumedQty, 0);
    const criticalExpiring = expiringAtas.filter((a) => a.daysToExpire <= 30).length;
    return {
      totalExecuted,
      totalAvailable,
      totalConsumedQty,
      criticalExpiring,
    };
  }, [consolidatedRows, expiringAtas]);

  const hasActiveFilter =
    period !== 'ano_2026' ||
    municipalityFilter !== 'Todos' ||
    itemFilter !== 'Todos' ||
    supplierFilter !== 'Todos';

  const handleResetFilters = () => {
    setPeriod('ano_2026');
    setMunicipalityFilter('Todos');
    setItemFilter('Todos');
    setSupplierFilter('Todos');
  };

  const triggerDownload = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    const header = [
      'Ata',
      'Status',
      'Vigência',
      'Município',
      'Código Item',
      'Item / Objeto',
      'Fornecedor',
      'Qtd Registrada',
      'Qtd Consumida (Período)',
      'Saldo Disponível',
      'Unidade',
      'Valor Executado (R$)',
      'Saldo Financeiro (R$)',
    ];
    const escapeCsv = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csvLines = [
      header.map(escapeCsv).join(';'),
      ...consolidatedRows.map((r) =>
        [
          r.ataNumber,
          r.ataStatus,
          r.endDate,
          r.municipalityName,
          r.itemCode,
          r.itemDescription,
          r.supplierName,
          r.registeredQty,
          r.consumedQty,
          r.availableQty,
          r.unitLabel,
          r.executedValue,
          r.availableValue,
        ]
          .map(escapeCsv)
          .join(';')
      ),
    ];

    const fileName = `CPVALES_Relatorio_SRP_${period}_2026-12-04.csv`;
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    triggerDownload(blob, fileName);
    onExportSuccess(
      `Planilha Excel (${fileName}) gerada com ${consolidatedRows.length} registros consolidados.`,
      'Excel'
    );
  };

  const handleExportPdf = () => {
    const lines = [
      'CONSÓRCIO PÚBLICO VALE DO SINOS E VALE GERMÂNICO — CPVALES',
      'RELATÓRIO CONSOLIDADO DE CONSUMO, SALDOS E ATAS A VENCER (SRP)',
      `Período: ${PERIOD_LABELS[period]} | Emissão: 04/12/2026`,
      `Total Executado: ${formatCurrency(summary.totalExecuted)} | Saldo Disponível: ${formatCurrency(summary.totalAvailable)} | Atas a Vencer (<=30d): ${summary.criticalExpiring}`,
      '--------------------------------------------------------------------------------',
      ...consolidatedRows.slice(0, 40).map(
        (r) =>
          `${r.ataNumber} | ${r.municipalityName} | ${r.itemCode} | Reg: ${r.registeredQty} | Cons: ${r.consumedQty} | Disp: ${r.availableQty} ${r.unitLabel} | Exec: ${formatCurrency(r.executedValue)}`
      ),
    ];
    const fileName = `CPVALES_Relatorio_Consolidado_SRP_${period}.pdf.txt`;
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
    triggerDownload(blob, fileName);
    onExportSuccess(
      `Relatório PDF institucional (${fileName.replace('.txt', '')}) gerado e pronto para prestação de contas.`,
      'PDF'
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 hc:text-yellow-300">
            Transparência · Prestação de Contas TCE-RS / LicitaCon
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 hc:text-white">
            Relatórios Gerenciais
          </h1>
          <p className="text-sm text-slate-600 mt-1 hc:text-slate-200">
            Consolidação dinâmica de consumo por período, município, item e fornecedor, com controle de vigências.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#C8102E] hover:bg-[#A60D26] text-white transition-colors hc:bg-yellow-400 hc:text-black"
          >
            <FileText className="w-4 h-4" />
            Exportar PDF
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#18181B] hover:bg-zinc-800 text-white transition-colors hc:bg-white hc:text-black"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Exportar Excel
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="bg-white border border-slate-200 rounded-md p-4 hc:bg-zinc-950 hc:border-white">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600 hc:text-yellow-300">
            <Filter className="w-3.5 h-3.5" />
            Filtros do Relatório
          </div>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 hc:text-yellow-300"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Limpar filtros
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 hc:text-slate-300">
              Período de Referência
            </label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodOption)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
            >
              {(Object.keys(PERIOD_LABELS) as PeriodOption[]).map((key) => (
                <option key={key} value={key}>
                  {PERIOD_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 hc:text-slate-300">
              Município Consorciado
            </label>
            <select
              value={municipalityFilter}
              onChange={(e) => setMunicipalityFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
            >
              <option value="Todos">Todos os municípios (9)</option>
              {municipalities.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.region})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 hc:text-slate-300">
              Item do Catálogo
            </label>
            <select
              value={itemFilter}
              onChange={(e) => setItemFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
            >
              <option value="Todos">Todos os itens registrados</option>
              {uniqueItems.map((it) => (
                <option key={it.code} value={it.code}>
                  {it.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1 hc:text-slate-300">
              Fornecedor Detentor
            </label>
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
            >
              <option value="Todos">Todos os fornecedores</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-md p-4 hc:bg-zinc-950 hc:border-white">
          <p className="text-xs font-medium text-slate-500 hc:text-slate-300">
            Volume Executado ({PERIOD_LABELS[period].split(' ')[0]})
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1 hc:text-yellow-300">
            {formatCurrency(summary.totalExecuted)}
          </p>
          <p className="text-xs text-slate-500 mt-1 hc:text-slate-300">
            {consolidatedRows.length} linhas consolidadas
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-4 hc:bg-zinc-950 hc:border-white">
          <p className="text-xs font-medium text-slate-500 hc:text-slate-300">
            Saldo Disponível para Reserva
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1 hc:text-white">
            {formatCurrency(summary.totalAvailable)}
          </p>
          <p className="text-xs text-slate-500 mt-1 hc:text-slate-300">
            Saldo remanescente em atas filtradas
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-4 hc:bg-zinc-950 hc:border-white">
          <p className="text-xs font-medium text-slate-500 hc:text-slate-300">
            Unidades Consumidas no Período
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1 hc:text-white">
            {summary.totalConsumedQty.toLocaleString('pt-BR')}
          </p>
          <p className="text-xs text-slate-500 mt-1 hc:text-slate-300">
            Soma física nas unidades das atas
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-4 hc:bg-zinc-950 hc:border-white">
          <p className="text-xs font-medium text-slate-500 hc:text-slate-300">
            Atas a Vencer (até 30 dias)
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#C8102E] mt-1 hc:text-red-400">
            {summary.criticalExpiring}
          </p>
          <p className="text-xs text-slate-500 mt-1 hc:text-slate-300">
            {expiringAtas.length} atas com vencimento em até 45 dias
          </p>
        </div>
      </div>

      {/* Consolidated Table: Consumo e Saldos */}
      <div className="bg-white border border-slate-200 rounded-md overflow-hidden hc:bg-zinc-950 hc:border-white">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hc:border-white">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 hc:text-white">
              Tabela Consolidada de Consumo e Saldos por Ente
            </h2>
            <p className="text-xs text-slate-500 hc:text-slate-300">
              Recorte: {PERIOD_LABELS[period]}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 hc:text-yellow-300">
            {consolidatedRows.length} registros
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hc:bg-black hc:border-white hc:text-yellow-300">
                <th className="py-3 px-4">Ata / Vigência</th>
                <th className="py-3 px-4">Município</th>
                <th className="py-3 px-4">Item / Fornecedor</th>
                <th className="py-3 px-4 text-right">Registrado</th>
                <th className="py-3 px-4 text-right">Consumido</th>
                <th className="py-3 px-4 text-right">Saldo Disp.</th>
                <th className="py-3 px-4 text-right">Executado (R$)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm hc:divide-slate-700">
              {consolidatedRows.slice(0, 25).map((row) => {
                const lowStock = row.registeredQty > 0 && row.availableQty / row.registeredQty <= 0.15;
                return (
                  <tr key={row.key} className="hover:bg-slate-50/80 hc:hover:bg-zinc-900">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenAta(row.ataId)}
                        className="font-mono tabular-nums text-xs font-semibold text-slate-900 hover:text-[#C8102E] underline-offset-2 hover:underline hc:text-yellow-300"
                      >
                        {row.ataNumber}
                      </button>
                      <p className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5 hc:text-slate-300">
                        Vence {row.endDate}
                        {row.daysToExpire > 0 && row.daysToExpire <= 30 && (
                          <span className="text-[#C8102E] font-semibold ml-1 hc:text-red-400">
                            ({row.daysToExpire}d)
                          </span>
                        )}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap hc:text-white">
                      {row.municipalityName}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <p className="text-xs font-medium text-slate-900 truncate hc:text-white" title={row.itemDescription}>
                        <span className="font-mono text-slate-500 mr-1.5 hc:text-yellow-300">{row.itemCode}</span>
                        {row.itemDescription}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5 hc:text-slate-300">
                        {row.supplierName}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap hc:text-slate-200">
                      {row.registeredQty.toLocaleString('pt-BR')} {row.unitLabel}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-800 whitespace-nowrap hc:text-white">
                      {row.consumedQty.toLocaleString('pt-BR')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                      <span
                        className={
                          lowStock
                            ? 'font-semibold text-[#C8102E] hc:text-red-400'
                            : 'font-semibold text-emerald-700 hc:text-emerald-300'
                        }
                      >
                        {row.availableQty.toLocaleString('pt-BR')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap hc:text-yellow-300">
                      {formatCurrency(row.executedValue)}
                    </td>
                  </tr>
                );
              })}
              {consolidatedRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-500 hc:text-slate-300">
                    Nenhum registro encontrado para a combinação de filtros selecionada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {consolidatedRows.length > 25 && (
          <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 text-xs text-slate-600 flex items-center justify-between hc:bg-black hc:border-white hc:text-slate-300">
            <span>
              Exibindo 25 de {consolidatedRows.length} registros. Exporte em Excel ou PDF para a listagem completa.
            </span>
          </div>
        )}
      </div>

      {/* Expiring Atas Watchlist */}
      <div className="bg-white border border-slate-200 rounded-md overflow-hidden hc:bg-zinc-950 hc:border-white">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between hc:border-white">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#C8102E] hc:text-yellow-300" />
            <h2 className="text-sm font-semibold text-slate-900 hc:text-white">
              Painel de Atas a Vencer (Próximos 45 Dias)
            </h2>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 hc:text-yellow-300">
            {expiringAtas.length} atas monitoradas
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hc:bg-black hc:border-white hc:text-yellow-300">
                <th className="py-2.5 px-4">Ata / Processo</th>
                <th className="py-2.5 px-4">Objeto</th>
                <th className="py-2.5 px-4">Fornecedor</th>
                <th className="py-2.5 px-4 text-right">Vigência</th>
                <th className="py-2.5 px-4 text-right">Prorrogável</th>
                <th className="py-2.5 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs hc:divide-slate-700">
              {expiringAtas.map((ata) => (
                <tr key={ata.id} className="hover:bg-slate-50/70 hc:hover:bg-zinc-900">
                  <td className="py-3 px-4 whitespace-nowrap">
                    <p className="font-mono tabular-nums font-semibold text-slate-900 hc:text-yellow-300">
                      {ata.number}
                    </p>
                    <p className="text-[11px] text-slate-500 hc:text-slate-300">{ata.processNumber}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-800 max-w-md hc:text-white">{ata.object}</td>
                  <td className="py-3 px-4 text-slate-600 hc:text-slate-300">{ata.supplierName}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#C8102E] hc:text-red-400">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {ata.endDate} ({ata.daysToExpire}d)
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-slate-700 whitespace-nowrap hc:text-white">
                    {ata.eligibleForExtension ? 'Sim (Lei 14.133 Art. 84)' : 'Não'}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onOpenAta(ata.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#C8102E] hc:text-yellow-300"
                    >
                      Abrir Ata
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {expiringAtas.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500 hc:text-slate-300">
                    Nenhuma ata a vencer nos próximos 45 dias para os filtros aplicados.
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
