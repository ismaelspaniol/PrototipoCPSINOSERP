import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileSignature,
  Plus,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { AdherenceRequest, AtaRecord, UserRole } from '../types';
import { formatBRL } from '../data/mockData';

interface AdesoesViewProps {
  role: UserRole;
  atas: AtaRecord[];
  adherences: AdherenceRequest[];
  onCreateAdherence: (req: Omit<AdherenceRequest, 'id' | 'protocol' | 'requestedAt'>) => void;
  onUpdateAdherenceStatus: (id: string, status: 'Aprovada' | 'Indeferida') => void;
}

export const AdesoesView: React.FC<AdesoesViewProps> = ({
  role,
  atas,
  adherences,
  onCreateAdherence,
  onUpdateAdherenceStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<'Todas' | AdherenceRequest['status']>('Todas');
  const [modalOpen, setModalOpen] = useState(false);

  const activeAtas = useMemo(
    () => atas.filter((a) => a.status === 'Vigente' || a.status === 'A Vencer'),
    [atas]
  );

  // Modal Form State
  const [entityName, setEntityName] = useState('Prefeitura Municipal de Canela');
  const [entityCnpj, setEntityCnpj] = useState('88.585.518/0001-85');
  const [cityUf, setCityUf] = useState('Canela / RS');
  const [requester, setRequester] = useState('Sec. de Obras e Serviços — Eng. Fábio Almeida');
  const [selectedAtaId, setSelectedAtaId] = useState<string>(
    activeAtas.find((a) => a.id === 'ata-04')?.id ?? activeAtas[0]?.id ?? ''
  );
  const [selectedItemId, setSelectedItemId] = useState<string>('i8');
  const [qtyInput, setQtyInput] = useState<string>('900');
  const [justification, setJustification] = useState(
    'Estudo Técnico Preliminar comprova vantajosidade econômica superior a 19% em relação à pesquisa de mercado local (Art. 86, § 2º, I, Lei 14.133/2021).'
  );

  const formAta = activeAtas.find((a) => a.id === selectedAtaId) ?? activeAtas[0] ?? null;
  const formItem =
    formAta?.items.find((i) => i.id === selectedItemId) ?? formAta?.items[0] ?? null;

  // Compute accumulated non-rejected adherence quantities per Ata+Item
  const getAccumulatedQtyForItem = (ataId: string, itemId: string, excludeId?: string) => {
    return adherences
      .filter(
        (r) =>
          r.ataId === ataId &&
          r.itemId === itemId &&
          r.status !== 'Indeferida' &&
          r.id !== excludeId
      )
      .reduce((acc, r) => acc + r.requestedQty, 0);
  };

  // Real-time Lei 14.133/2021 calculations inside the modal
  const itemRegQty = formItem?.totalQty ?? 1;
  const maxIndividualQty = Math.floor(itemRegQty * 0.5); // 50% cap per entity
  const maxGlobalQty = itemRegQty * 2; // 200% total cap
  const existingGlobalQty = formAta && formItem
    ? getAccumulatedQtyForItem(formAta.id, formItem.id)
    : 0;
  const remainingGlobalQty = Math.max(0, maxGlobalQty - existingGlobalQty);

  const parsedQty = Math.max(0, Math.floor(Number(qtyInput) || 0));
  const individualPct = (parsedQty / itemRegQty) * 100;
  const existingGlobalPct = (existingGlobalQty / itemRegQty) * 100;
  const projectedGlobalPct = ((existingGlobalQty + parsedQty) / itemRegQty) * 100;

  const exceedsIndividual = individualPct > 50;
  const exceedsGlobal = projectedGlobalPct > 200;
  const isBlockedByLaw = parsedQty <= 0 || exceedsIndividual || exceedsGlobal;

  // Summary of active items with carona consumption (for top legal gauges panel)
  const monitoredItems = useMemo(() => {
    const map = new Map<
      string,
      {
        ataId: string;
        ataNumber: string;
        itemId: string;
        itemCode: string;
        itemDescription: string;
        unit: string;
        registeredQty: number;
        accumulatedQty: number;
        requestsCount: number;
      }
    >();

    adherences
      .filter((r) => r.status !== 'Indeferida')
      .forEach((r) => {
        const key = `${r.ataId}:${r.itemId}`;
        const existing = map.get(key);
        if (existing) {
          existing.accumulatedQty += r.requestedQty;
          existing.requestsCount += 1;
        } else {
          map.set(key, {
            ataId: r.ataId,
            ataNumber: r.ataNumber,
            itemId: r.itemId,
            itemCode: r.itemCode,
            itemDescription: r.itemDescription,
            unit: r.unit,
            registeredQty: r.itemRegisteredQty,
            accumulatedQty: r.requestedQty,
            requestsCount: 1,
          });
        }
      });

    return Array.from(map.values());
  }, [adherences]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'Todas') return adherences;
    return adherences.filter((r) => r.status === statusFilter);
  }, [adherences, statusFilter]);

  const canDecide = role === 'consorcio' || role === 'administrador';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAta || !formItem || isBlockedByLaw) return;

    onCreateAdherence({
      externalEntityName: entityName.trim(),
      externalEntityCnpj: entityCnpj.trim(),
      externalCityUf: cityUf.trim(),
      requesterName: requester.trim(),
      ataId: formAta.id,
      ataNumber: formAta.number,
      itemId: formItem.id,
      itemCode: formItem.code,
      itemDescription: formItem.description,
      unit: formItem.unit,
      unitPrice: formItem.unitPrice,
      itemRegisteredQty: formItem.totalQty,
      requestedQty: parsedQty,
      status: 'Em análise',
      justification: justification.trim(),
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 hc:text-yellow-300">
            Órgãos Não Participantes · Art. 86, §§ 4º e 5º da Lei Federal nº 14.133/2021
          </p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 hc:text-white mt-0.5">
            Pedidos de Adesão (Carona)
          </h1>
          <p className="text-sm text-slate-600 hc:text-zinc-200 mt-1">
            Controle automático dos tetos legais de adesão externa: máximo de{' '}
            <strong className="text-slate-900 hc:text-white">50% por item</strong> por órgão
            aderente e <strong className="text-slate-900 hc:text-white">200% acumulado</strong> no
            total de adesões.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 hc:bg-yellow-400 hc:text-black"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Novo Pedido de Adesão (Carona)</span>
        </button>
      </div>

      {/* Global Legal Cap Monitors per Item (200% Ceiling) */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4 hc:bg-zinc-950 hc:border-white">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 hc:border-white/30">
          <div className="flex items-center gap-2">
            <FileSignature className="w-4 h-4 text-[#C8102E] hc:text-yellow-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 hc:text-white">
              Medidores do Teto Global Acumulado de Caronas (Máx. 200% — Art. 86, § 5º)
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 hc:text-yellow-300">
            Validação em tempo real
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {monitoredItems.map((item) => {
            const pctOfRegistered = (item.accumulatedQty / item.registeredQty) * 100;
            const barWidth = Math.min((pctOfRegistered / 200) * 100, 100);
            const isOver = pctOfRegistered > 200;
            const isNear = pctOfRegistered >= 160 && !isOver;
            const remaining = Math.max(0, item.registeredQty * 2 - item.accumulatedQty);

            return (
              <div
                key={`${item.ataId}-${item.itemId}`}
                className="space-y-2 pb-1"
              >
                <div className="flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-slate-900 hc:text-yellow-300">
                      {item.ataNumber} · {item.itemCode}
                    </span>
                    <p className="text-slate-600 hc:text-zinc-200 truncate mt-0.5">
                      {item.itemDescription}
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <span
                      className={`font-bold ${
                        isOver
                          ? 'text-[#C8102E] hc:text-yellow-400'
                          : isNear
                            ? 'text-amber-700 hc:text-yellow-300'
                            : 'text-slate-900 hc:text-white'
                      }`}
                    >
                      {pctOfRegistered.toFixed(1).replace('.', ',')}% / 200%
                    </span>
                    <div className="text-[11px] text-slate-500 hc:text-zinc-400">
                      {item.requestsCount} adesõe{item.requestsCount === 1 ? 's' : 's'}
                    </div>
                  </div>
                </div>

                {/* Progress Bar Track (scale 0%..200%) */}
                <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden hc:bg-zinc-800 hc:border hc:border-white/40">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isOver
                        ? 'bg-[#C8102E] hc:bg-yellow-400'
                        : isNear
                          ? 'bg-amber-500 hc:bg-yellow-300'
                          : 'bg-slate-800 hc:bg-white'
                    }`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500 hc:text-zinc-300">
                  <span>
                    Acumulado: {item.accumulatedQty.toLocaleString('pt-BR')} /{' '}
                    {(item.registeredQty * 2).toLocaleString('pt-BR')} {item.unit}
                  </span>
                  <span>
                    Margem restante:{' '}
                    <strong className="text-slate-800 hc:text-yellow-300">
                      {remaining.toLocaleString('pt-BR')} {item.unit}
                    </strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto">
        {(['Todas', 'Em análise', 'Aprovada', 'Indeferida'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === st
                ? 'bg-[#18181B] text-white font-semibold hc:bg-yellow-400 hc:text-black'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hc:bg-black hc:border-white hc:text-white'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* External Adherence Requests List */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden hc:bg-zinc-950 hc:border-white">
        {filteredRequests.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 hc:text-zinc-300">
            Nenhum pedido de adesão localizado para o filtro atual.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 hc:divide-white/40">
            {filteredRequests.map((req) => {
              const indivPct = (req.requestedQty / req.itemRegisteredQty) * 100;
              const indivOver = indivPct > 50;
              const indivBarW = Math.min((indivPct / 50) * 100, 100);

              const totalAccumQty = getAccumulatedQtyForItem(req.ataId, req.itemId);
              const totalAccumPct = (totalAccumQty / req.itemRegisteredQty) * 100;
              const globalOver = totalAccumPct > 200;
              const globalBarW = Math.min((totalAccumPct / 200) * 100, 100);

              const statusColor =
                req.status === 'Aprovada'
                  ? 'text-emerald-700 hc:text-yellow-300'
                  : req.status === 'Indeferida'
                    ? 'text-[#C8102E] hc:text-yellow-400'
                    : 'text-amber-700 hc:text-yellow-300';

              return (
                <div
                  key={req.id}
                  className="p-5 space-y-4 hover:bg-slate-50/70 transition-colors hc:hover:bg-zinc-900"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-slate-900 hc:text-yellow-300">
                          {req.protocol}
                        </span>
                        <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-slate-600 hc:text-zinc-200">
                          {req.ataNumber} ({req.itemCode})
                        </span>
                        <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-500 hc:text-zinc-300">{req.requestedAt}</span>
                        <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
                          ·
                        </span>
                        <span className={`font-semibold ${statusColor}`}>{req.status}</span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 hc:text-white">
                        {req.externalEntityName}{' '}
                        <span className="font-normal text-xs text-slate-500 hc:text-zinc-300">
                          ({req.externalCityUf} · CNPJ {req.externalEntityCnpj})
                        </span>
                      </h3>

                      <p className="text-xs text-slate-700 hc:text-zinc-200">
                        {req.itemDescription} —{' '}
                        <strong className="font-mono tabular-nums">
                          {req.requestedQty.toLocaleString('pt-BR')} {req.unit}
                        </strong>{' '}
                        ({formatBRL(req.requestedQty * req.unitPrice)})
                      </p>

                      <p className="text-xs text-slate-500 hc:text-zinc-400">
                        {req.justification} · Requisitante: {req.requesterName}
                      </p>
                    </div>

                    {/* Actions for Consórcio / Admin */}
                    {canDecide && req.status === 'Em análise' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateAdherenceStatus(req.id, 'Indeferida')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 hc:border-white hc:text-white"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Indeferir</span>
                        </button>
                        <button
                          type="button"
                          disabled={indivOver || globalOver}
                          onClick={() => onUpdateAdherenceStatus(req.id, 'Aprovada')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors disabled:opacity-40 hc:bg-yellow-400 hc:text-black"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Aprovar Adesão</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Legal Limit Bars per Request */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 hc:border-white/25 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between font-mono tabular-nums">
                        <span className="font-sans text-slate-600 hc:text-zinc-300">
                          Limite Individual (Máx. 50%)
                        </span>
                        <span
                          className={`font-semibold ${
                            indivOver
                              ? 'text-[#C8102E] hc:text-yellow-400'
                              : 'text-slate-900 hc:text-white'
                          }`}
                        >
                          {indivPct.toFixed(1).replace('.', ',')}% / 50%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-sm overflow-hidden hc:bg-zinc-800">
                        <div
                          className={`h-full ${
                            indivOver
                              ? 'bg-[#C8102E] hc:bg-yellow-400'
                              : 'bg-emerald-600 hc:bg-white'
                          }`}
                          style={{ width: `${indivBarW}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between font-mono tabular-nums">
                        <span className="font-sans text-slate-600 hc:text-zinc-300">
                          Acumulado do Item (Máx. 200%)
                        </span>
                        <span
                          className={`font-semibold ${
                            globalOver
                              ? 'text-[#C8102E] hc:text-yellow-400'
                              : 'text-slate-900 hc:text-white'
                          }`}
                        >
                          {totalAccumPct.toFixed(1).replace('.', ',')}% / 200%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-sm overflow-hidden hc:bg-zinc-800">
                        <div
                          className={`h-full ${
                            globalOver
                              ? 'bg-[#C8102E] hc:bg-yellow-400'
                              : totalAccumPct >= 160
                                ? 'bg-amber-500 hc:bg-yellow-300'
                                : 'bg-slate-700 hc:bg-white'
                          }`}
                          style={{ width: `${globalBarW}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Novo Pedido de Adesão (Carona) com Validação Legal 50% e 200% */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px] hc:bg-black/90"
          role="dialog"
          aria-modal="true"
          aria-labelledby="carona-modal-title"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden hc:bg-black hc:border-2 hc:border-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4 hc:bg-zinc-950 hc:border-white">
              <div>
                <h2
                  id="carona-modal-title"
                  className="text-base font-semibold text-slate-900 hc:text-white"
                >
                  Cadastrar Novo Pedido de Adesão (Órgão Não Participante)
                </h2>
                <p className="text-xs text-slate-500 hc:text-yellow-300">
                  Validação automática dos tetos da Lei nº 14.133/2021 (50% individual · 200% global)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar"
                className="p-1.5 rounded text-slate-500 hover:text-slate-900 hc:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {/* External Entity Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="car-org" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                    Órgão Aderente (Não Participante)
                  </label>
                  <input
                    id="car-org"
                    type="text"
                    required
                    value={entityName}
                    onChange={(e) => setEntityName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                  />
                </div>
                <div>
                  <label htmlFor="car-cnpj" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                    CNPJ do Órgão
                  </label>
                  <input
                    id="car-cnpj"
                    type="text"
                    required
                    value={entityCnpj}
                    onChange={(e) => setEntityCnpj(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="car-city" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                    Município / UF
                  </label>
                  <input
                    id="car-city"
                    type="text"
                    required
                    value={cityUf}
                    onChange={(e) => setCityUf(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                  />
                </div>
                <div>
                  <label htmlFor="car-resp" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                    Responsável / Autoridade Solicitante
                  </label>
                  <input
                    id="car-resp"
                    type="text"
                    required
                    value={requester}
                    onChange={(e) => setRequester(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                  />
                </div>
              </div>

              {/* Ata & Item Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="car-ata" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                    Ata de Registro de Preços
                  </label>
                  <select
                    id="car-ata"
                    value={formAta?.id ?? ''}
                    onChange={(e) => {
                      const nextAta = activeAtas.find((a) => a.id === e.target.value);
                      setSelectedAtaId(e.target.value);
                      if (nextAta && nextAta.items[0]) {
                        setSelectedItemId(nextAta.items[0].id);
                      }
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                  >
                    {activeAtas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.number} — {a.object}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="car-item" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                    Item Solicitado
                  </label>
                  <select
                    id="car-item"
                    value={formItem?.id ?? ''}
                    onChange={(e) => setSelectedItemId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                  >
                    {formAta?.items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.code} — {item.description} (Reg.: {item.totalQty.toLocaleString('pt-BR')})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Requested Quantity + Presentation Simulation Shortcuts */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label htmlFor="car-qty" className="block text-xs font-semibold text-slate-700 hc:text-white">
                    Quantidade Solicitada ({formItem?.unit ?? 'Unid.'})
                  </label>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="text-slate-500 hc:text-zinc-300">Simular:</span>
                    <button
                      type="button"
                      onClick={() =>
                        setQtyInput(
                          String(
                            Math.max(1, Math.min(Math.floor(itemRegQty * 0.2), remainingGlobalQty))
                          )
                        )
                      }
                      className="text-emerald-700 font-semibold hover:underline hc:text-yellow-300"
                    >
                      Dentro do limite
                    </button>
                    <span className="text-slate-300">·</span>
                    <button
                      type="button"
                      onClick={() => setQtyInput(String(Math.ceil(itemRegQty * 0.6)))}
                      className="text-[#C8102E] font-semibold hover:underline hc:text-yellow-400"
                    >
                      Estourar 50%
                    </button>
                    <span className="text-slate-300">·</span>
                    <button
                      type="button"
                      onClick={() => setQtyInput(String(remainingGlobalQty + 250))}
                      className="text-[#C8102E] font-semibold hover:underline hc:text-yellow-400"
                    >
                      Estourar 200%
                    </button>
                  </div>
                </div>
                <input
                  id="car-qty"
                  type="number"
                  min={1}
                  value={qtyInput}
                  onChange={(e) => setQtyInput(e.target.value)}
                  className={`w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border rounded-md text-slate-900 focus:outline-none hc:bg-black hc:text-white ${
                    exceedsIndividual || exceedsGlobal
                      ? 'border-[#C8102E] ring-1 ring-[#C8102E]/30 hc:border-yellow-400'
                      : 'border-slate-300 focus:border-[#18181B] hc:border-white'
                  }`}
                />
              </div>

              {/* REAL-TIME LEGAL LIMIT METERS (LEI 14.133/2021) */}
              <div
                className={`p-4 rounded-md border space-y-4 ${
                  exceedsIndividual || exceedsGlobal
                    ? 'bg-red-50/70 border-[#C8102E] hc:bg-zinc-950 hc:border-yellow-400'
                    : 'bg-slate-50 border-slate-200 hc:bg-zinc-950 hc:border-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 hc:text-yellow-300">
                    Validação Automática — Lei nº 14.133/2021 (Art. 86)
                  </span>
                  {!isBlockedByLaw ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hc:text-yellow-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Conforme limites legais</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#C8102E] hc:text-yellow-400">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Envio bloqueado</span>
                    </span>
                  )}
                </div>

                {/* Meter 1: 50% Individual Cap */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2 font-mono tabular-nums">
                    <span className="font-sans font-semibold text-slate-800 hc:text-white">
                      1. Limite Individual por Órgão (Máx. 50% do item)
                    </span>
                    <span
                      className={`font-bold ${
                        exceedsIndividual
                          ? 'text-[#C8102E] hc:text-yellow-400'
                          : 'text-slate-900 hc:text-white'
                      }`}
                    >
                      {individualPct.toFixed(1).replace('.', ',')}% / 50,0%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-white border border-slate-200 rounded-sm overflow-hidden hc:bg-zinc-800 hc:border-white/50">
                    <div
                      className={`h-full transition-all duration-200 ${
                        exceedsIndividual
                          ? 'bg-[#C8102E] hc:bg-yellow-400'
                          : 'bg-emerald-600 hc:bg-white'
                      }`}
                      style={{ width: `${Math.min((individualPct / 50) * 100, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600 hc:text-zinc-300">
                    <span>
                      Item registrado: {itemRegQty.toLocaleString('pt-BR')} {formItem?.unit}
                    </span>
                    <span>
                      Teto por órgão (50%): <strong>{maxIndividualQty.toLocaleString('pt-BR')}</strong>
                    </span>
                  </div>
                  {exceedsIndividual && (
                    <p
                      role="alert"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#C8102E] hc:text-yellow-400 pt-0.5"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Limite legal de 50% ultrapassado! Reduza para no máximo{' '}
                        {maxIndividualQty.toLocaleString('pt-BR')} {formItem?.unit}.
                      </span>
                    </p>
                  )}
                </div>

                {/* Meter 2: 200% Accumulated Global Cap */}
                <div className="space-y-1.5 text-xs pt-2 border-t border-slate-200/80 hc:border-white/30">
                  <div className="flex items-center justify-between gap-2 font-mono tabular-nums">
                    <span className="font-sans font-semibold text-slate-800 hc:text-white">
                      2. Total Acumulado de Adesões no Item (Máx. 200%)
                    </span>
                    <span
                      className={`font-bold ${
                        exceedsGlobal
                          ? 'text-[#C8102E] hc:text-yellow-400'
                          : 'text-slate-900 hc:text-white'
                      }`}
                    >
                      {projectedGlobalPct.toFixed(1).replace('.', ',')}% / 200,0%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-white border border-slate-200 rounded-sm overflow-hidden flex hc:bg-zinc-800 hc:border-white/50">
                    {/* Already accumulated portion */}
                    <div
                      className="h-full bg-slate-500 hc:bg-zinc-400 transition-all duration-200"
                      style={{ width: `${Math.min((existingGlobalPct / 200) * 100, 100)}%` }}
                    />
                    {/* New request stacked portion */}
                    <div
                      className={`h-full transition-all duration-200 ${
                        exceedsGlobal
                          ? 'bg-[#C8102E] hc:bg-yellow-400'
                          : 'bg-emerald-600 hc:bg-white'
                      }`}
                      style={{
                        width: `${Math.min(
                          ((projectedGlobalPct - existingGlobalPct) / 200) * 100,
                          Math.max(0, 100 - (existingGlobalPct / 200) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600 hc:text-zinc-300">
                    <span>
                      Já aderido: {existingGlobalQty.toLocaleString('pt-BR')} (
                      {existingGlobalPct.toFixed(1).replace('.', ',')}%)
                    </span>
                    <span>
                      Saldo restante até 200%:{' '}
                      <strong>{remainingGlobalQty.toLocaleString('pt-BR')}</strong>
                    </span>
                  </div>
                  {exceedsGlobal && (
                    <p
                      role="alert"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#C8102E] hc:text-yellow-400 pt-0.5"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Teto acumulado de 200% excedido! Margem máxima disponível neste item:{' '}
                        {remainingGlobalQty.toLocaleString('pt-BR')} {formItem?.unit}.
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="car-just" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                  Justificativa de Vantajosidade Econômica (Art. 86, § 2º)
                </label>
                <textarea
                  id="car-just"
                  rows={2}
                  required
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-200 hc:border-white/40">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 hc:border-white hc:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isBlockedByLaw}
                  className="px-4 py-2 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed hc:bg-yellow-400 hc:text-black"
                >
                  {isBlockedByLaw ? 'Bloqueado (Limite Legal Excedido)' : 'Protocolar Pedido de Adesão'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
