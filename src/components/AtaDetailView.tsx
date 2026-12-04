import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  CalendarPlus,
  Download,
  Eye,
  FileText,
  Layers,
  Plus,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AtaAttachment,
  AtaRecord,
  AtaTimelineEvent,
  UserRole,
} from '../types';
import { formatBRL } from '../data/mockData';

export type AtaDetailTab = 'dados' | 'itens' | 'aditivos' | 'saldos';

interface AtaDetailViewProps {
  ata: AtaRecord;
  role: UserRole;
  authorName: string;
  initialTab?: AtaDetailTab;
  onBack: () => void;
  onOpenReallocate: (ataId: string, fromMunicipalityId?: string) => void;
  onAddTimelineEvent: (
    ataId: string,
    event: Omit<AtaTimelineEvent, 'id'>,
    updates?: { newStatus?: AtaRecord['status']; newEndDate?: string; addDays?: number }
  ) => void;
  onRequestReservation: (ataId: string) => void;
  onFeedback: (msg: string) => void;
}

export const AtaDetailView: React.FC<AtaDetailViewProps> = ({
  ata,
  role,
  authorName,
  initialTab = 'dados',
  onBack,
  onOpenReallocate,
  onAddTimelineEvent,
  onRequestReservation,
  onFeedback,
}) => {
  const [activeTab, setActiveTab] = useState<AtaDetailTab>(initialTab);
  const [previewPdf, setPreviewPdf] = useState<AtaAttachment | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);

  // New Aditivo/Prorrogação/Cancelamento form
  const [evType, setEvType] =
    useState<AtaTimelineEvent['type']>('Prorrogação');
  const [evTitle, setEvTitle] = useState(
    'Prorrogação de vigência por +12 meses (Art. 84, Lei 14.133/2021)'
  );
  const [evLegal, setEvLegal] = useState('Art. 84 da Lei nº 14.133/2021');
  const [evDesc, setEvDesc] = useState(
    'Comprovada a vantajosidade dos preços registrados mediante pesquisa de mercado e anuência expressa do fornecedor.'
  );

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, ata.id]);

  const canManage = role === 'consorcio' || role === 'administrador';
  const executedPct = Math.round((ata.executedValue / Math.max(ata.totalValue, 1)) * 100);

  const totalRegisteredUnits = ata.municipalityBalances.reduce(
    (acc, b) => acc + b.registeredQty,
    0
  );
  const totalConsumedUnits = ata.municipalityBalances.reduce(
    (acc, b) => acc + b.consumedQty,
    0
  );
  const totalAvailableUnits = Math.max(0, totalRegisteredUnits - totalConsumedUnits);

  const statusTextClass =
    ata.status === 'Cancelada'
      ? 'text-[#C8102E] hc:text-yellow-400'
      : ata.status === 'A Vencer'
        ? 'text-amber-700 hc:text-yellow-300'
        : ata.status === 'Encerrada'
          ? 'text-slate-500 hc:text-zinc-300'
          : 'text-emerald-700 hc:text-white';

  const handleSimulatedDownload = (att: AtaAttachment) => {
    const content = [
      'CPVALES — CONSÓRCIO PÚBLICO DO VALE DO SINOS E VALE GERMÂNICO (RS)',
      '====================================================================',
      `Documento: ${att.name}`,
      `Tipo: ${att.type}`,
      `Ata: ${ata.number} | Processo: ${ata.processNumber} | Pregão: ${ata.pregao}`,
      `Código PNCP: ${ata.pncpCode}`,
      `Objeto: ${ata.object}`,
      `Fornecedor: ${ata.supplierName} (CNPJ ${ata.supplierCnpj})`,
      `Vigência: ${ata.startDate} a ${ata.endDate}`,
      '',
      `Resumo: ${att.documentSummary}`,
      '',
      'Documento gerado em modo de demonstração institucional (SRP Vale).',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = att.name.replace(/\.pdf$/i, '_demonstrativo.txt');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onFeedback(`Download de "${att.name}" iniciado.`);
  };

  const handleTypePreset = (nextType: AtaTimelineEvent['type']) => {
    setEvType(nextType);
    if (nextType === 'Prorrogação') {
      setEvTitle('Prorrogação de vigência por +12 meses (Art. 84)');
      setEvLegal('Art. 84 da Lei nº 14.133/2021');
      setEvDesc(
        'Renovação autorizada mediante comprovação de vantajosidade econômica e renovação integral dos quantitativos.'
      );
    } else if (nextType === 'Aditivo') {
      setEvTitle('Termo Aditivo de atualização cadastral / logística');
      setEvLegal('Art. 124 e 136 da Lei nº 14.133/2021');
      setEvDesc(
        'Ajuste formal de endereços de entrega e cronograma nos municípios participantes.'
      );
    } else if (nextType === 'Reequilíbrio') {
      setEvTitle('Revisão de preço registrado (Reequilíbrio Econômico-Financeiro)');
      setEvLegal('Art. 124, II, "d" da Lei nº 14.133/2021');
      setEvDesc(
        'Atualização pontual de valor unitário após análise técnica de planilhas e notas fiscais.'
      );
    } else if (nextType === 'Cancelamento') {
      setEvTitle('Cancelamento formal da Ata de Registro de Preços');
      setEvLegal('Decreto nº 11.462/2023, Art. 28 e 29');
      setEvDesc(
        'Cancelamento do registro de preços por decisão administrativa fundamentada.'
      );
    }
  };

  const handleCreateEventSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updates: {
      newStatus?: AtaRecord['status'];
      newEndDate?: string;
      addDays?: number;
    } = {};

    if (evType === 'Prorrogação') {
      updates.newStatus = 'Vigente';
      updates.newEndDate = '18/12/2027';
      updates.addDays = 365;
    } else if (evType === 'Cancelamento') {
      updates.newStatus = 'Cancelada';
    }

    onAddTimelineEvent(
      ata.id,
      {
        date: '04/12/2026',
        type: evType,
        title: evTitle.trim(),
        description: evDesc.trim(),
        legalBasis: evLegal.trim(),
        author: authorName,
      },
      updates
    );
    setEventModalOpen(false);
  };

  // Group items by lot
  const itemsByLot = ata.items.reduce<Record<string, AtaRecord['items']>>((acc, item) => {
    if (!acc[item.lot]) acc[item.lot] = [];
    acc[item.lot].push(item);
    return acc;
  }, {});

  const tabs: Array<{
    id: AtaDetailTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'dados', label: 'Dados Gerais', icon: FileText },
    { id: 'itens', label: 'Lotes e Itens', icon: Layers, count: ata.items.length },
    {
      id: 'aditivos',
      label: 'Aditivos, Prorrogações e Cancelamentos',
      icon: CalendarPlus,
      count: ata.timeline.length,
    },
    {
      id: 'saldos',
      label: 'Saldos por Município',
      icon: Scale,
      count: ata.municipalityBalances.length,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Back button & Header */}
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors hc:text-yellow-300 hc:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Voltar para Lista de Atas</span>
        </button>

        <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 hc:bg-zinc-950 hc:border-white">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-bold text-slate-900 hc:text-yellow-400">
                  {ata.number}
                </span>
                <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-slate-600 hc:text-zinc-200">
                  {ata.processNumber}
                </span>
                <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-slate-600 hc:text-zinc-200">{ata.pregao}</span>
                <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
                  ·
                </span>
                <span className={`font-semibold ${statusTextClass}`}>{ata.status}</span>
              </div>

              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 hc:text-white text-balance">
                {ata.object}
              </h1>

              <p className="text-xs text-slate-500 hc:text-zinc-300 font-mono">
                PNCP: {ata.pncpCode} · Categoria: {ata.category} · Vigência: {ata.startDate} a{' '}
                {ata.endDate}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {role === 'municipio' && (ata.status === 'Vigente' || ata.status === 'A Vencer') && (
                <button
                  type="button"
                  onClick={() => onRequestReservation(ata.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors whitespace-nowrap hc:bg-yellow-400 hc:text-black"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Solicitar Reserva</span>
                </button>
              )}
              {canManage && (ata.status === 'Vigente' || ata.status === 'A Vencer') && (
                <button
                  type="button"
                  onClick={() => onOpenReallocate(ata.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#18181B] hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap hc:bg-yellow-400 hc:text-black"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Remanejar Saldo</span>
                </button>
              )}
            </div>
          </div>

          {/* Clean unboxed top metric strip */}
          <div className="mt-5 pt-4 border-t border-slate-200 hc:border-white/40 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-slate-500 hc:text-zinc-300">Valor Registrado</span>
              <p className="font-mono text-sm font-bold tabular-nums text-slate-900 hc:text-white mt-0.5">
                {formatBRL(ata.totalValue)}
              </p>
            </div>
            <div>
              <span className="text-slate-500 hc:text-zinc-300">Valor Executado</span>
              <p className="font-mono text-sm font-bold tabular-nums text-slate-900 hc:text-yellow-300 mt-0.5">
                {formatBRL(ata.executedValue)} ({executedPct}%)
              </p>
            </div>
            <div>
              <span className="text-slate-500 hc:text-zinc-300">Saldo Financeiro</span>
              <p className="font-mono text-sm font-bold tabular-nums text-emerald-700 hc:text-yellow-400 mt-0.5">
                {formatBRL(Math.max(0, ata.totalValue - ata.executedValue))}
              </p>
            </div>
            <div>
              <span className="text-slate-500 hc:text-zinc-300">Municípios Consorciados</span>
              <p className="font-mono text-sm font-bold tabular-nums text-slate-900 hc:text-white mt-0.5">
                {ata.municipalityBalances.length} entes participantes
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Clean Underline Tabs Navigation */}
      <div className="border-b border-slate-200 hc:border-white/50 overflow-x-auto">
        <div role="tablist" aria-label="Seções de detalhe da ata" className="flex items-center gap-6 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3 pt-1 text-xs sm:text-sm font-medium inline-flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#C8102E] text-slate-900 font-semibold hc:border-yellow-400 hc:text-yellow-300'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hc:text-zinc-300 hc:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="font-mono text-xs tabular-nums text-slate-400 hc:text-yellow-300">
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: DADOS GERAIS */}
      {activeTab === 'dados' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* General Metadata & Suppliers */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5 hc:bg-zinc-950 hc:border-white">
            <h2 className="text-base font-semibold text-slate-900 hc:text-white pb-3 border-b border-slate-100 hc:border-white/30">
              Identificação e Fornecedores Detentores
            </h2>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-xs sm:text-sm">
              <div>
                <dt className="text-xs text-slate-500 hc:text-zinc-400">Número do Processo</dt>
                <dd className="font-mono font-semibold text-slate-900 hc:text-white mt-0.5">
                  {ata.processNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 hc:text-zinc-400">Pregão Eletrônico</dt>
                <dd className="font-mono font-semibold text-slate-900 hc:text-white mt-0.5">
                  {ata.pregao}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 hc:text-zinc-400">Vigência Oficial</dt>
                <dd className="font-mono font-semibold text-slate-900 hc:text-white mt-0.5 tabular-nums">
                  {ata.startDate} até {ata.endDate}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 hc:text-zinc-400">Identificador PNCP</dt>
                <dd className="font-mono text-xs font-semibold text-slate-900 hc:text-yellow-300 mt-1">
                  {ata.pncpCode}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500 hc:text-zinc-400">Órgão Gerenciador</dt>
                <dd className="font-medium text-slate-900 hc:text-white mt-0.5">
                  CPVALES — Consórcio Público do Vale do Sinos e Vale Germânico (RS)
                </dd>
              </div>
            </dl>

            {/* Suppliers list */}
            <div className="pt-4 border-t border-slate-200 hc:border-white/40 space-y-3">
              <h3 className="text-xs font-semibold text-slate-700 hc:text-yellow-300">
                Fornecedores Registrados
              </h3>

              <div className="divide-y divide-slate-100 hc:divide-white/30">
                <div className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900 hc:text-white">{ata.supplierName}</p>
                    <p className="font-mono text-slate-500 hc:text-zinc-300">
                      CNPJ {ata.supplierCnpj} · Detentor Principal
                    </p>
                  </div>
                  <span className="font-medium text-emerald-700 hc:text-yellow-300">
                    Regularidade Fiscal OK
                  </span>
                </div>

                {ata.secondarySuppliers?.map((sec, idx) => (
                  <div
                    key={idx}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 hc:text-white">{sec.name}</p>
                      <p className="font-mono text-slate-500 hc:text-zinc-300">
                        CNPJ {sec.cnpj} · {sec.lot}
                      </p>
                    </div>
                    <span className="font-medium text-emerald-700 hc:text-yellow-300">
                      Regularidade Fiscal OK
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Simulated PDF Attachments */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4 hc:bg-zinc-950 hc:border-white">
            <div className="pb-3 border-b border-slate-100 hc:border-white/30">
              <h2 className="text-base font-semibold text-slate-900 hc:text-white">
                Anexos e Documentos Oficiais (PDF)
              </h2>
              <p className="text-xs text-slate-500 hc:text-zinc-300 mt-0.5">
                Arquivos assinados digitalmente (ICP-Brasil) e sincronizados com o Portal da
                Transparência.
              </p>
            </div>

            <div className="divide-y divide-slate-100 hc:divide-white/30">
              {ata.attachments.map((att) => (
                <div key={att.id} className="py-3.5 first:pt-1 last:pb-1 space-y-2">
                  <div className="flex items-start gap-2.5">
                    <FileText className="w-4 h-4 text-[#C8102E] hc:text-yellow-400 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 hc:text-white truncate">
                        {att.name}
                      </p>
                      <p className="text-[11px] text-slate-500 hc:text-zinc-300">
                        {att.type} · {att.size} · Publicado em {att.uploadedAt}
                      </p>
                    </div>
                  </div>
                  <div className="pl-6 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPreviewPdf(att)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#C8102E] hc:text-yellow-300 hc:hover:underline"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Visualizar PDF</span>
                    </button>
                    <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSimulatedDownload(att)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#C8102E] hc:text-white hc:hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Baixar</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LOTES E ITENS */}
      {activeTab === 'itens' && (
        <div className="space-y-5">
          {Object.entries(itemsByLot).map(([lotName, lotItems]) => (
            <div
              key={lotName}
              className="bg-white border border-slate-200 rounded-lg overflow-hidden hc:bg-zinc-950 hc:border-white"
            >
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 hc:bg-black hc:border-white">
                <h2 className="text-sm font-semibold text-slate-900 hc:text-yellow-300">
                  {lotName}
                </h2>
                <span className="text-xs font-mono text-slate-500 hc:text-zinc-300">
                  {lotItems.length} ite{lotItems.length === 1 ? 'm' : 'ns'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600 hc:text-yellow-300 hc:border-white">
                      <th className="py-3 px-5 whitespace-nowrap">Catálogo</th>
                      <th className="py-3 px-4">Especificação do Item</th>
                      <th className="py-3 px-4 whitespace-nowrap">Unidade</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Valor Unitário</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Qtd. Total</th>
                      <th className="py-3 px-5 text-right whitespace-nowrap">Valor Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 hc:divide-white/30">
                    {lotItems.map((item) => (
                      <tr key={item.id} className="text-slate-800 hc:text-white">
                        <td className="py-3.5 px-5 font-mono text-xs font-semibold text-slate-900 hc:text-yellow-300 whitespace-nowrap">
                          {item.code}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-900 hc:text-white">
                            {item.description}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 hc:text-zinc-400 mt-0.5 tabular-nums">
                            Consumido: {item.consumedQty.toLocaleString('pt-BR')} · Saldo:{' '}
                            {Math.max(0, item.totalQty - item.consumedQty).toLocaleString('pt-BR')}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600 hc:text-zinc-200">
                          {item.unit}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatBRL(item.unitPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                          {item.totalQty.toLocaleString('pt-BR')}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold text-slate-900 hc:text-yellow-300 whitespace-nowrap">
                          {formatBRL(item.totalQty * item.unitPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: ADITIVOS, PRORROGAÇÕES E CANCELAMENTOS */}
      {activeTab === 'aditivos' && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-6 hc:bg-zinc-950 hc:border-white">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 hc:border-white/40">
            <div>
              <h2 className="text-base font-semibold text-slate-900 hc:text-white">
                Linha do Tempo — Aditivos, Prorrogações e Cancelamentos
              </h2>
              <p className="text-xs text-slate-500 hc:text-zinc-300 mt-0.5">
                Histórico formal de alterações contratuais registradas em conformidade com a Lei nº
                14.133/2021.
              </p>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={() => setEventModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors whitespace-nowrap hc:bg-yellow-400 hc:text-black"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Registrar Aditivo / Prorrogação</span>
              </button>
            )}
          </div>

          {/* Clean Institutional Timeline */}
          <ol className="relative border-l border-slate-200 ml-3 space-y-6 hc:border-white/50">
            {ata.timeline.map((ev) => {
              const typeColor =
                ev.type === 'Cancelamento'
                  ? 'text-[#C8102E] hc:text-yellow-400'
                  : ev.type === 'Prorrogação'
                    ? 'text-emerald-700 hc:text-yellow-300'
                    : ev.type === 'Reequilíbrio'
                      ? 'text-amber-700 hc:text-yellow-300'
                      : 'text-slate-700 hc:text-white';

              return (
                <li key={ev.id} className="pl-6 relative">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full bg-slate-800 border-2 border-white absolute -left-[5.5px] top-1.5 hc:bg-yellow-400 hc:border-black"
                  />
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-500 hc:text-zinc-300 tabular-nums">
                      {ev.date}
                    </span>
                    <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
                      ·
                    </span>
                    <span className={`font-semibold ${typeColor}`}>{ev.type}</span>
                    <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500 hc:text-zinc-300">
                      Registrado por {ev.author}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 hc:text-white mt-1">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-slate-600 hc:text-zinc-200 leading-relaxed mt-1 max-w-3xl">
                    {ev.description}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 hc:text-yellow-300 mt-1.5">
                    Fundamentação: {ev.legalBasis}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* TAB 4: SALDOS POR MUNICÍPIO */}
      {activeTab === 'saldos' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden hc:bg-zinc-950 hc:border-white">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 hc:border-white/40">
            <div>
              <h2 className="text-base font-semibold text-slate-900 hc:text-white">
                Saldos em Tempo Real por Município Consorciado
              </h2>
              <p className="text-xs text-slate-500 hc:text-zinc-300 mt-0.5 font-mono tabular-nums">
                Unidade: {ata.unitLabel} · Registrado:{' '}
                <strong>{totalRegisteredUnits.toLocaleString('pt-BR')}</strong> · Consumido:{' '}
                <strong>{totalConsumedUnits.toLocaleString('pt-BR')}</strong> · Disponível:{' '}
                <strong className="text-emerald-700 hc:text-yellow-400">
                  {totalAvailableUnits.toLocaleString('pt-BR')}
                </strong>
              </p>
            </div>

            {ata.status !== 'Cancelada' && ata.status !== 'Encerrada' && (
              <button
                type="button"
                onClick={() => onOpenReallocate(ata.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors whitespace-nowrap hc:bg-yellow-400 hc:text-black"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Remanejar Saldo</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 hc:bg-black hc:text-yellow-300 hc:border-white">
                  <th className="py-3 px-5">Município Consorciado</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Qtd. Registrada</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Qtd. Consumida</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Saldo Disponível</th>
                  <th className="py-3 px-4 whitespace-nowrap">Execução</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 hc:divide-white/30">
                {ata.municipalityBalances.map((row) => {
                  const available = Math.max(0, row.registeredQty - row.consumedQty);
                  const pct =
                    row.registeredQty > 0
                      ? Math.round((row.consumedQty / row.registeredQty) * 100)
                      : 0;
                  const isLow = pct >= 85;

                  return (
                    <tr
                      key={row.municipalityId}
                      className="hover:bg-slate-50/70 transition-colors hc:hover:bg-zinc-900"
                    >
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="font-semibold text-slate-900 hc:text-white">
                          {row.municipalityName}
                        </div>
                        <div className="text-[11px] text-slate-500 hc:text-zinc-400">
                          {row.region}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800 hc:text-white whitespace-nowrap">
                        {row.registeredQty.toLocaleString('pt-BR')} {ata.unitLabel}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 hc:text-zinc-200 whitespace-nowrap">
                        {row.consumedQty.toLocaleString('pt-BR')} {ata.unitLabel}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold whitespace-nowrap">
                        <span
                          className={
                            isLow
                              ? 'text-[#C8102E] hc:text-yellow-400'
                              : 'text-emerald-700 hc:text-white'
                          }
                        >
                          {available.toLocaleString('pt-BR')} {ata.unitLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 min-w-[150px]">
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums mb-1">
                          <span
                            className={
                              isLow
                                ? 'font-semibold text-[#C8102E] hc:text-yellow-400'
                                : 'text-slate-600 hc:text-zinc-300'
                            }
                          >
                            {pct}%
                          </span>
                          <span className="text-slate-400 hc:text-zinc-400">
                            {isLow ? 'Saldo baixo' : 'Normal'}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-sm overflow-hidden hc:bg-zinc-800 hc:border hc:border-white/40">
                          <div
                            className={`h-full transition-all duration-300 ${
                              isLow
                                ? 'bg-[#C8102E] hc:bg-yellow-400'
                                : 'bg-slate-700 hc:bg-white'
                            }`}
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={
                            available <= 0 ||
                            ata.status === 'Cancelada' ||
                            ata.status === 'Encerrada'
                          }
                          onClick={() => onOpenReallocate(ata.id, row.municipalityId)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#C8102E] disabled:opacity-40 disabled:cursor-not-allowed hc:text-yellow-300"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          <span>Ceder saldo</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Simulated PDF Viewer Modal */}
      {previewPdf && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px] hc:bg-black/90"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdf-viewer-title"
          onClick={() => setPreviewPdf(null)}
        >
          <div
            className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden hc:bg-black hc:border-2 hc:border-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4 hc:bg-zinc-950 hc:border-white">
              <div className="min-w-0">
                <h2
                  id="pdf-viewer-title"
                  className="text-sm font-semibold text-slate-900 hc:text-white truncate"
                >
                  {previewPdf.name}
                </h2>
                <p className="text-xs text-slate-500 hc:text-yellow-300">
                  {previewPdf.type} · {previewPdf.size} · Assinatura Digital ICP-Brasil
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPdf(null)}
                aria-label="Fechar visualizador"
                className="p-1.5 rounded text-slate-500 hover:text-slate-900 hc:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 bg-slate-100 hc:bg-zinc-950">
              <div className="bg-white border border-slate-300 rounded p-6 sm:p-8 space-y-4 text-xs text-slate-700 leading-relaxed hc:bg-black hc:border-white hc:text-white">
                <div className="text-center border-b border-slate-200 pb-4 hc:border-white/40">
                  <p className="font-bold text-slate-900 hc:text-yellow-300 text-sm">
                    CONSÓRCIO PÚBLICO DO VALE DO SINOS E VALE GERMÂNICO — CPVALES
                  </p>
                  <p className="text-[11px] text-slate-500 hc:text-zinc-300 mt-0.5">
                    CNPJ 90.845.210/0001-44 · Rio Grande do Sul · Lei nº 14.133/2021
                  </p>
                  <p className="font-mono font-bold text-slate-900 hc:text-white mt-3">
                    {ata.number} — {ata.pregao} ({ata.processNumber})
                  </p>
                </div>

                <p>
                  <strong>CLÁUSULA PRIMEIRA — DO OBJETO:</strong> A presente Ata tem por objeto o
                  registro de preços para eventual aquisição de <em>{ata.object}</em>, vinculada ao
                  Portal Nacional de Contratações Públicas sob o código{' '}
                  <span className="font-mono">{ata.pncpCode}</span>.
                </p>
                <p>
                  <strong>CLÁUSULA SEGUNDA — DO DETENTOR E VIGÊNCIA:</strong> Empresa detentora{' '}
                  <strong>{ata.supplierName}</strong> (CNPJ {ata.supplierCnpj}), com vigência de{' '}
                  <strong>{ata.startDate}</strong> a <strong>{ata.endDate}</strong>, no valor global
                  registrado de <strong className="font-mono">{formatBRL(ata.totalValue)}</strong>.
                </p>
                <p>
                  <strong>DESCRIÇÃO DO ANEXO:</strong> {previewPdf.documentSummary}
                </p>

                <div className="pt-4 border-t border-slate-200 hc:border-white/40 flex items-center justify-between text-[11px] text-slate-500 hc:text-yellow-300">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-700 hc:text-yellow-400" />
                    Assinado eletronicamente em {previewPdf.uploadedAt} · Hash SHA-256 verificado
                  </span>
                  <span className="font-mono">Página 1 de 1</span>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-white flex items-center justify-end gap-2.5 hc:bg-black hc:border-white">
              <button
                type="button"
                onClick={() => setPreviewPdf(null)}
                className="px-3.5 py-2 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 hc:border-white hc:text-white"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => handleSimulatedDownload(previewPdf)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors hc:bg-yellow-400 hc:text-black"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar documento</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Register New Aditivo / Prorrogação / Cancelamento Modal */}
      {eventModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px] hc:bg-black/90"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
          onClick={() => setEventModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden hc:bg-black hc:border-2 hc:border-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between hc:bg-zinc-950 hc:border-white">
              <h2
                id="event-modal-title"
                className="text-base font-semibold text-slate-900 hc:text-white"
              >
                Registrar Evento na {ata.number}
              </h2>
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                aria-label="Fechar"
                className="p-1.5 rounded text-slate-500 hover:text-slate-900 hc:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateEventSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 hc:text-white mb-1.5">
                  Tipo de Evento
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Prorrogação', 'Aditivo', 'Reequilíbrio', 'Cancelamento'] as const).map(
                    (t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleTypePreset(t)}
                        className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors ${
                          evType === t
                            ? 'bg-[#18181B] text-white border-[#18181B] font-semibold hc:bg-yellow-400 hc:text-black hc:border-yellow-400'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hc:bg-black hc:text-white hc:border-white'
                        }`}
                      >
                        {t}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="ev-title" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                  Título do Registro
                </label>
                <input
                  id="ev-title"
                  type="text"
                  required
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                />
              </div>

              <div>
                <label htmlFor="ev-legal" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                  Fundamentação Legal
                </label>
                <input
                  id="ev-legal"
                  type="text"
                  required
                  value={evLegal}
                  onChange={(e) => setEvLegal(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                />
              </div>

              <div>
                <label htmlFor="ev-desc" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                  Descrição / Parecer Técnico
                </label>
                <textarea
                  id="ev-desc"
                  rows={3}
                  required
                  value={evDesc}
                  onChange={(e) => setEvDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 hc:border-white hc:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors hc:bg-yellow-400 hc:text-black"
                >
                  Salvar na linha do tempo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
