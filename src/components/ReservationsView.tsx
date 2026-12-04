import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  History,
  PackageCheck,
  Plus,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { AtaRecord, ReservationRecord, RoleProfile, UserRole } from '../types';
import { formatBRL } from '../data/mockData';
import { AfDocumentModal } from './AfDocumentModal';

interface ReservationsViewProps {
  role: UserRole;
  roleProfile: RoleProfile;
  atas: AtaRecord[];
  reservations: ReservationRecord[];
  onApproveReservation: (id: string) => void;
  onRejectReservation: (id: string) => void;
  onCancelReturnBalance: (id: string) => void;
  onMarkEmpenhada: (id: string) => void;
  onMarkEntregue: (id: string) => void;
  newReservationModalOpen: boolean;
  preselectedAtaId: string | null;
  onOpenNewReservation: (ataId?: string, itemId?: string) => void;
  onCloseNewReservation: () => void;
  onCreateReservation: (payload: {
    ataId: string;
    itemId: string;
    quantity: number;
    empenhoNumber: string;
    deliveryAddress: string;
    notes: string;
  }) => void;
  onFeedback: (msg: string) => void;
}

type MunicipalityTab = 'atas' | 'historico' | 'documentos';

export const ReservationsView: React.FC<ReservationsViewProps> = ({
  role,
  roleProfile,
  atas,
  reservations,
  onApproveReservation,
  onRejectReservation,
  onCancelReturnBalance,
  onMarkEmpenhada,
  onMarkEntregue,
  newReservationModalOpen,
  preselectedAtaId,
  onOpenNewReservation,
  onCloseNewReservation,
  onCreateReservation,
  onFeedback,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('Todas');
  const [muniTab, setMuniTab] = useState<MunicipalityTab>('atas');
  const [activeAfId, setActiveAfId] = useState<string | null>(null);

  const activeAtas = useMemo(
    () => atas.filter((a) => a.status === 'Vigente' || a.status === 'A Vencer'),
    [atas]
  );

  // Municipal active atas (Novo Hamburgo)
  const municipalAtas = useMemo(() => {
    const cityId = roleProfile.municipalityId ?? 'nh';
    return activeAtas.filter((a) => a.participatingMunicipalities.includes(cityId));
  }, [activeAtas, roleProfile.municipalityId]);

  // New reservation modal state
  const [formAtaId, setFormAtaId] = useState<string>(
    preselectedAtaId ?? activeAtas[0]?.id ?? ''
  );
  const [formItemId, setFormItemId] = useState<string>('');
  const [formQty, setFormQty] = useState<string>('120');
  const [formEmpenho, setFormEmpenho] = useState<string>('Pré-Empenho 2026/9450');
  const [formAddress, setFormAddress] = useState<string>(
    'Almoxarifado Central Municipal — Rua Guia Lopes, 4201, Novo Hamburgo/RS'
  );
  const [formNotes, setFormNotes] = useState<string>(
    'Demanda programada com cobertura orçamentária validada pela Secretaria Municipal.'
  );
  const [formError, setFormError] = useState<string>('');

  const selectedFormAta =
    activeAtas.find((a) => a.id === formAtaId) ?? activeAtas[0] ?? null;

  useEffect(() => {
    if (preselectedAtaId && activeAtas.some((a) => a.id === preselectedAtaId)) {
      setFormAtaId(preselectedAtaId);
    }
  }, [preselectedAtaId, activeAtas]);

  useEffect(() => {
    if (!selectedFormAta) return;
    if (!selectedFormAta.items.some((i) => i.id === formItemId)) {
      setFormItemId(selectedFormAta.items[0]?.id ?? '');
    }
  }, [selectedFormAta, formItemId]);

  const selectedFormItem =
    selectedFormAta?.items.find((i) => i.id === formItemId) ??
    selectedFormAta?.items[0] ??
    null;

  // Municipal balance for selected Ata
  const targetMunicipalityId = roleProfile.municipalityId ?? 'nh';
  const muniBalanceRow = selectedFormAta?.municipalityBalances.find(
    (b) => b.municipalityId === targetMunicipalityId
  );
  const availableItemGlobal = selectedFormItem
    ? Math.max(0, selectedFormItem.totalQty - selectedFormItem.consumedQty)
    : 0;
  const availableMuniQuota = muniBalanceRow
    ? Math.max(0, muniBalanceRow.registeredQty - muniBalanceRow.consumedQty)
    : availableItemGlobal;
  const maxRequestable = Math.min(availableItemGlobal, availableMuniQuota);
  const parsedQty = Math.floor(Number(formQty) || 0);
  const estimatedSubtotal = selectedFormItem ? parsedQty * selectedFormItem.unitPrice : 0;

  const scopedReservations = useMemo(() => {
    return reservations.filter((r) => {
      if (
        role === 'municipio' &&
        roleProfile.municipalityId &&
        r.municipalityId !== roleProfile.municipalityId
      ) {
        return false;
      }
      if (
        role === 'fornecedor' &&
        roleProfile.supplierId &&
        r.supplierId !== roleProfile.supplierId
      ) {
        return false;
      }
      if (statusFilter !== 'Todas' && r.status !== statusFilter) return false;
      return true;
    });
  }, [reservations, role, roleProfile, statusFilter]);

  const activeAfReservation =
    reservations.find((r) => r.id === activeAfId) ?? null;
  const activeAfAta = activeAfReservation
    ? atas.find((a) => a.id === activeAfReservation.ataId)
    : undefined;

  const openModalForItem = (ataId: string, itemId: string) => {
    setFormAtaId(ataId);
    setFormItemId(itemId);
    setFormError('');
    onOpenNewReservation(ataId, itemId);
  };

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFormAta || !selectedFormItem) return;
    if (parsedQty <= 0) {
      setFormError('Informe um quantitativo maior que zero.');
      return;
    }
    if (parsedQty > maxRequestable) {
      setFormError(
        `Quantitativo excede o saldo disponível (${maxRequestable.toLocaleString('pt-BR')} ${
          selectedFormItem.unit
        }).`
      );
      return;
    }
    setFormError('');
    onCreateReservation({
      ataId: selectedFormAta.id,
      itemId: selectedFormItem.id,
      quantity: parsedQty,
      empenhoNumber: formEmpenho.trim() || 'Pré-Empenho 2026/9450',
      deliveryAddress: formAddress.trim(),
      notes: formNotes.trim(),
    });
    onCloseNewReservation();
  };

  const handleDownloadMunicipalDoc = (docName: string, summary: string) => {
    const content = [
      'CPVALES — CONSÓRCIO PÚBLICO DO VALE DO SINOS E VALE GERMÂNICO (RS)',
      `Município: Prefeitura Municipal de Novo Hamburgo`,
      `Documento: ${docName}`,
      `Emitido em: 04/12/2026`,
      '',
      summary,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = docName.replace(/\.pdf$/i, '.txt');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onFeedback(`Documento "${docName}" baixado com sucesso.`);
  };

  const renderReservationRow = (res: ReservationRecord) => {
    const canViewAf =
      res.status === 'Aprovada' ||
      res.status === 'Empenhada' ||
      res.status === 'Entregue';

    const statusColor =
      res.status === 'Pendente'
        ? 'text-amber-700 hc:text-yellow-300'
        : res.status === 'Aprovada' || res.status === 'Empenhada'
          ? 'text-slate-900 hc:text-white'
          : res.status === 'Entregue'
            ? 'text-emerald-700 hc:text-yellow-400'
            : 'text-[#C8102E] hc:text-yellow-400';

    return (
      <div
        key={res.id}
        className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors hc:hover:bg-zinc-900"
      >
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-bold text-slate-900 hc:text-yellow-300">
              {res.protocol}
            </span>
            {res.afNumber && (
              <>
                <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono font-semibold text-emerald-700 hc:text-yellow-400">
                  {res.afNumber}
                </span>
              </>
            )}
            <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-slate-600 hc:text-zinc-200">{res.ataNumber}</span>
            <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-slate-800 hc:text-white">
              {res.municipalityName}
            </span>
            <span className="text-slate-300 hc:text-white/40" aria-hidden="true">
              ·
            </span>
            <span className={`font-semibold ${statusColor}`}>{res.status}</span>
          </div>

          <h3 className="text-sm font-semibold text-slate-900 hc:text-white">
            {res.itemCode} — {res.itemDescription}
          </h3>
          <p className="text-xs text-slate-600 hc:text-zinc-300 font-mono tabular-nums">
            Qtd.: <strong>{res.quantity.toLocaleString('pt-BR')} {res.unit}</strong> ×{' '}
            {formatBRL(res.unitPrice)} · {res.empenhoNumber ?? 'Sem empenho'} · Solicitado em{' '}
            {res.requestedAt}
          </p>
          <p className="text-xs text-slate-500 hc:text-zinc-400">
            {res.notes}
            {!res.balanceDeducted && (res.status === 'Rejeitada' || res.status === 'Cancelada') && (
              <span className="font-semibold text-emerald-700 hc:text-yellow-300">
                {' '}
                · Saldo devolvido automaticamente ao município.
              </span>
            )}
          </p>
        </div>

        {/* Right Value & Workflow Action Buttons */}
        <div className="flex flex-col sm:flex-row xl:flex-col items-start sm:items-center xl:items-end justify-between gap-3 shrink-0 pt-2 xl:pt-0 border-t xl:border-t-0 border-slate-100 hc:border-white/20">
          <div className="text-left xl:text-right">
            <div className="text-base font-bold font-mono tabular-nums text-slate-900 hc:text-yellow-400">
              {formatBRL(res.value)}
            </div>
            {res.deliveryDeadline && (
              <div className="text-[11px] text-slate-500 hc:text-zinc-400">
                Prazo: {res.deliveryDeadline} · {res.supplierName}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Consórcio / Administrador Workflow on Pendente */}
            {(role === 'consorcio' || role === 'administrador') &&
              res.status === 'Pendente' && (
                <>
                  <button
                    type="button"
                    onClick={() => onApproveReservation(res.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors whitespace-nowrap hc:bg-yellow-400 hc:text-black"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Aprovar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRejectReservation(res.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap hc:border-white hc:text-white hc:hover:bg-zinc-800"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Rejeitar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCancelReturnBalance(res.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap hc:border-white hc:text-yellow-300 hc:hover:bg-zinc-800"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Cancelar / Devolver Saldo</span>
                  </button>
                </>
              )}

            {/* Emitir / Visualizar AF enabled once Approved */}
            {canViewAf && (
              <button
                type="button"
                onClick={() => setActiveAfId(res.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#18181B] hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap hc:bg-yellow-400 hc:text-black"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Emitir / Visualizar AF</span>
              </button>
            )}

            {/* Cancelar / Devolver Saldo on Approved / Empenhada before delivery */}
            {(role === 'consorcio' || role === 'administrador' || role === 'municipio') &&
              (res.status === 'Aprovada' || res.status === 'Empenhada') && (
                <button
                  type="button"
                  onClick={() => onCancelReturnBalance(res.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap hc:border-white hc:text-yellow-300 hc:hover:bg-zinc-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Cancelar / Devolver Saldo</span>
                </button>
              )}

            {/* Município can cancel own pending */}
            {role === 'municipio' && res.status === 'Pendente' && (
              <button
                type="button"
                onClick={() => onCancelReturnBalance(res.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap hc:border-white hc:text-yellow-300"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Cancelar / Devolver Saldo</span>
              </button>
            )}

            {/* Município can register Empenho after Approval */}
            {role === 'municipio' && res.status === 'Aprovada' && (
              <button
                type="button"
                onClick={() => onMarkEmpenhada(res.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap hc:border-white hc:text-white"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Registrar Empenho</span>
              </button>
            )}

            {/* Fornecedor delivery confirmation */}
            {role === 'fornecedor' &&
              (res.status === 'Aprovada' || res.status === 'Empenhada') && (
                <button
                  type="button"
                  onClick={() => onMarkEntregue(res.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors whitespace-nowrap hc:bg-yellow-400 hc:text-black"
                >
                  <PackageCheck className="w-3.5 h-3.5" />
                  <span>Confirmar Entrega</span>
                </button>
              )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* DEDICATED MUNICIPAL PORTAL VIEW (Perfil Município) */}
      {role === 'municipio' ? (
        <>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 hc:text-yellow-300">
                Área do Município Consorciado · {roleProfile.organization}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 hc:text-white mt-0.5">
                Reservas, Saldos e Autorizações (AF) — Novo Hamburgo
              </h1>
              <p className="text-sm text-slate-600 hc:text-zinc-200 mt-1">
                Consulte suas atas vigentes, saldo disponível por item, histórico de consumo,
                documentos oficiais e solicite reservas de quantitativo.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenNewReservation()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 hc:bg-yellow-400 hc:text-black"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Solicitar Reserva de Quantitativo</span>
            </button>
          </div>

          {/* Dedicated Municipal Sub-Navigation Tabs */}
          <div className="border-b border-slate-200 hc:border-white/50 overflow-x-auto">
            <div role="tablist" className="flex items-center gap-6 min-w-max">
              {[
                {
                  id: 'atas' as const,
                  label: 'Atas Vigentes e Saldo por Item',
                  icon: FileSpreadsheet,
                  count: municipalAtas.length,
                },
                {
                  id: 'historico' as const,
                  label: 'Histórico de Consumo e AFs',
                  icon: History,
                  count: scopedReservations.length,
                },
                {
                  id: 'documentos' as const,
                  label: 'Documentos Municipais',
                  icon: FileText,
                },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = muniTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMuniTab(tab.id)}
                    className={`pb-3 pt-1 text-xs sm:text-sm font-medium inline-flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-[#C8102E] text-slate-900 font-semibold hc:border-yellow-400 hc:text-yellow-300'
                        : 'border-transparent text-slate-500 hover:text-slate-800 hc:text-zinc-300'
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

          {/* Municipal Tab 1: Active Atas & Available Balance per Item */}
          {muniTab === 'atas' && (
            <div className="space-y-4">
              {municipalAtas.map((ata) => {
                const cityQuota = ata.municipalityBalances.find(
                  (b) => b.municipalityId === targetMunicipalityId
                );
                const cityAvail = cityQuota
                  ? Math.max(0, cityQuota.registeredQty - cityQuota.consumedQty)
                  : 0;
                const cityPct =
                  cityQuota && cityQuota.registeredQty > 0
                    ? Math.round((cityQuota.consumedQty / cityQuota.registeredQty) * 100)
                    : 0;

                return (
                  <div
                    key={ata.id}
                    className="bg-white border border-slate-200 rounded-lg overflow-hidden hc:bg-zinc-950 hc:border-white"
                  >
                    <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 hc:bg-black hc:border-white">
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-slate-900 hc:text-yellow-300">
                            {ata.number}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono text-slate-500 hc:text-zinc-300">
                            Vigência até {ata.endDate}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={
                              ata.status === 'A Vencer'
                                ? 'font-semibold text-amber-700 hc:text-yellow-300'
                                : 'font-semibold text-emerald-700 hc:text-white'
                            }
                          >
                            {ata.status}
                          </span>
                        </div>
                        <h2 className="text-sm font-semibold text-slate-900 hc:text-white mt-0.5">
                          {ata.object}
                        </h2>
                      </div>

                      {cityQuota && (
                        <div className="text-right font-mono tabular-nums text-xs">
                          <div className="text-slate-500 hc:text-zinc-300">
                            Cota Novo Hamburgo ({cityPct}% consumido)
                          </div>
                          <div className="font-bold text-slate-900 hc:text-yellow-400">
                            Disponível: {cityAvail.toLocaleString('pt-BR')} {ata.unitLabel}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-600 hc:text-yellow-300 hc:border-white">
                            <th className="py-2.5 px-5 font-semibold">Código / Item</th>
                            <th className="py-2.5 px-4 font-semibold text-right">Vlr. Unitário</th>
                            <th className="py-2.5 px-4 font-semibold text-right">
                              Saldo Disponível no Item
                            </th>
                            <th className="py-2.5 px-5 font-semibold text-right">Ação</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 hc:divide-white/30">
                          {ata.items.map((item) => {
                            const itemAvail = Math.max(0, item.totalQty - item.consumedQty);
                            const effectiveAvail = Math.min(itemAvail, cityAvail);
                            return (
                              <tr key={item.id} className="text-slate-800 hc:text-white">
                                <td className="py-3 px-5">
                                  <span className="font-mono font-semibold text-slate-900 hc:text-yellow-300">
                                    {item.code}
                                  </span>{' '}
                                  — {item.description}
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                                  {formatBRL(item.unitPrice)} / {item.unit}
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                                  <span
                                    className={
                                      effectiveAvail <= 0
                                        ? 'text-[#C8102E] hc:text-yellow-400'
                                        : 'text-emerald-700 hc:text-white'
                                    }
                                  >
                                    {effectiveAvail.toLocaleString('pt-BR')} {item.unit}
                                  </span>
                                </td>
                                <td className="py-3 px-5 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    disabled={effectiveAvail <= 0}
                                    onClick={() => openModalForItem(ata.id, item.id)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#C8102E] hover:underline disabled:opacity-40 hc:text-yellow-400"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Solicitar Reserva</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Municipal Tab 2: Consumption History & AFs */}
          {muniTab === 'historico' && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden hc:bg-zinc-950 hc:border-white">
              {scopedReservations.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500 hc:text-zinc-300">
                  Nenhuma reserva registrada até o momento.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 hc:divide-white/40">
                  {scopedReservations.map(renderReservationRow)}
                </div>
              )}
            </div>
          )}

          {/* Municipal Tab 3: Official Documents */}
          {muniTab === 'documentos' && (
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 hc:bg-zinc-950 hc:border-white hc:divide-white/40">
              {[
                {
                  name: 'Termo_Participacao_CPVALES_NovoHamburgo_2026.pdf',
                  meta: 'Termo Institucional · 1,1 MB · Exercício 2026',
                  summary:
                    'Termo de ratificação e participação nas compras compartilhadas do Consórcio CPVALES.',
                },
                {
                  name: 'Extrato_Consolidado_Empenhos_TCERS_LicitaCon.pdf',
                  meta: 'Prestação de Contas TCE-RS · 890 KB · Atualizado hoje',
                  summary:
                    'Demonstrativo mensal de reservas, AFs aprovadas e saldos remanescentes formatado para o LicitaCon.',
                },
              ].map((doc, idx) => (
                <div
                  key={idx}
                  className="p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <FileText className="w-4 h-4 text-[#C8102E] hc:text-yellow-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 hc:text-white">
                        {doc.name}
                      </p>
                      <p className="text-xs text-slate-500 hc:text-zinc-300">{doc.meta}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadMunicipalDoc(doc.name, doc.summary)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 hc:border-white hc:text-yellow-300"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Baixar documento</span>
                  </button>
                </div>
              ))}

              {/* Approved AFs listed directly as downloadable/printable documents */}
              {scopedReservations
                .filter(
                  (r) =>
                    r.status === 'Aprovada' ||
                    r.status === 'Empenhada' ||
                    r.status === 'Entregue'
                )
                .map((res) => (
                  <div
                    key={res.id}
                    className="p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <FileCheck2 className="w-4 h-4 text-emerald-700 hc:text-yellow-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900 hc:text-white">
                          {res.afNumber ?? `AF-${res.protocol}`} — {res.ataNumber} ({res.itemCode})
                        </p>
                        <p className="text-xs text-slate-500 hc:text-zinc-300 font-mono">
                          Autorização de Fornecimento · {formatBRL(res.value)} · {res.status}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveAfId(res.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#18181B] hover:bg-slate-800 text-white text-xs font-semibold hc:bg-yellow-400 hc:text-black"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span>Emitir / Visualizar AF</span>
                    </button>
                  </div>
                ))}
            </div>
          )}
        </>
      ) : (
        /* CONSÓRCIO, ADMINISTRADOR & FORNECEDOR VIEW */
        <>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 hc:text-yellow-300">
                Fluxo de Aprovação, Baixa Automática de Saldo e Emissão de AF
              </p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 hc:text-white mt-0.5">
                {role === 'fornecedor'
                  ? 'Ordens de Fornecimento e AFs Emitidas'
                  : 'Reservas Pendentes e Autorizações de Fornecimento (AF)'}
              </h1>
              <p className="text-sm text-slate-600 hc:text-zinc-200 mt-1">
                {role === 'fornecedor'
                  ? 'Visualize Autorizações de Fornecimento timbradas e confirme a entrega aos municípios.'
                  : 'Aprove reservas para emitir a AF oficial timbrada ou rejeite/cancele devolvendo o saldo automaticamente.'}
              </p>
            </div>

            {(role === 'consorcio' || role === 'administrador') && (
              <button
                type="button"
                onClick={() => onOpenNewReservation()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 hc:bg-yellow-400 hc:text-black"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Solicitar Reserva de Quantitativo</span>
              </button>
            )}
          </div>

          {/* Status Filter Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {[
              'Todas',
              'Pendente',
              'Aprovada',
              'Empenhada',
              'Entregue',
              'Rejeitada',
              'Cancelada',
            ].map((st) => (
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

          {/* Reservations Queue List */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden hc:bg-zinc-950 hc:border-white">
            {scopedReservations.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500 hc:text-zinc-300">
                Nenhuma reserva encontrada para o filtro selecionado.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 hc:divide-white/40">
                {scopedReservations.map(renderReservationRow)}
              </div>
            )}
          </div>
        </>
      )}

      {/* Modal: Solicitar Reserva de Quantitativo */}
      {newReservationModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px] hc:bg-black/90"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-reservation-title"
          onClick={onCloseNewReservation}
        >
          <div
            className="w-full max-w-xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden hc:bg-black hc:border-2 hc:border-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between hc:bg-zinc-950 hc:border-white">
              <div>
                <h2
                  id="new-reservation-title"
                  className="text-base font-semibold text-slate-900 hc:text-white"
                >
                  Solicitar Reserva de Quantitativo
                </h2>
                <p className="text-xs text-slate-500 hc:text-yellow-300">
                  Município requisitante: Novo Hamburgo · Bloqueio imediato do saldo
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseNewReservation}
                aria-label="Fechar formulário"
                className="p-1.5 rounded text-slate-500 hover:text-slate-900 hc:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitNew} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label
                  htmlFor="res-ata"
                  className="block text-xs font-semibold text-slate-700 hc:text-white mb-1"
                >
                  Ata de Registro de Preços Vigente
                </label>
                <select
                  id="res-ata"
                  value={selectedFormAta?.id ?? ''}
                  onChange={(e) => {
                    setFormAtaId(e.target.value);
                    setFormError('');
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

              {selectedFormAta && (
                <div>
                  <label
                    htmlFor="res-item"
                    className="block text-xs font-semibold text-slate-700 hc:text-white mb-1"
                  >
                    Item da Ata
                  </label>
                  <select
                    id="res-item"
                    value={selectedFormItem?.id ?? ''}
                    onChange={(e) => {
                      setFormItemId(e.target.value);
                      setFormError('');
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                  >
                    {selectedFormAta.items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.code} — {item.description} ({formatBRL(item.unitPrice)}/{item.unit})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="res-qty"
                      className="block text-xs font-semibold text-slate-700 hc:text-white"
                    >
                      Quantidade ({selectedFormItem?.unit ?? 'Unid.'})
                    </label>
                    <span className="text-[11px] font-mono tabular-nums text-slate-500 hc:text-yellow-300">
                      Disp.: {maxRequestable.toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <input
                    id="res-qty"
                    type="number"
                    min={1}
                    max={maxRequestable}
                    value={formQty}
                    onChange={(e) => {
                      setFormQty(e.target.value);
                      setFormError('');
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="res-empenho"
                    className="block text-xs font-semibold text-slate-700 hc:text-white mb-1"
                  >
                    Pré-Empenho / Nota de Empenho
                  </label>
                  <input
                    id="res-empenho"
                    type="text"
                    value={formEmpenho}
                    onChange={(e) => setFormEmpenho(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                  />
                </div>
              </div>

              {/* Live Value Calculation Preview */}
              {selectedFormItem && parsedQty > 0 && (
                <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-between text-xs hc:bg-zinc-950 hc:border-white">
                  <span className="text-slate-600 hc:text-zinc-200">
                    Valor total estimado da reserva ({parsedQty.toLocaleString('pt-BR')} ×{' '}
                    {formatBRL(selectedFormItem.unitPrice)})
                  </span>
                  <strong className="font-mono text-sm tabular-nums text-slate-900 hc:text-yellow-400">
                    {formatBRL(estimatedSubtotal)}
                  </strong>
                </div>
              )}

              <div>
                <label
                  htmlFor="res-addr"
                  className="block text-xs font-semibold text-slate-700 hc:text-white mb-1"
                >
                  Local de Entrega
                </label>
                <input
                  id="res-addr"
                  type="text"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                />
              </div>

              <div>
                <label
                  htmlFor="res-notes"
                  className="block text-xs font-semibold text-slate-700 hc:text-white mb-1"
                >
                  Justificativa / Observações para a AF
                </label>
                <textarea
                  id="res-notes"
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                />
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[#C8102E] bg-red-50 border border-red-200 rounded-md px-3 py-2 hc:bg-black hc:text-yellow-300 hc:border-yellow-400"
                >
                  {formError}
                </p>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onCloseNewReservation}
                  className="px-4 py-2 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 hc:border-white hc:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={maxRequestable <= 0}
                  className="px-4 py-2 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors disabled:opacity-40 hc:bg-yellow-400 hc:text-black"
                >
                  Protocolar e Reservar Saldo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Letterhead AF Document Modal */}
      <AfDocumentModal
        reservation={activeAfReservation}
        ata={activeAfAta}
        onClose={() => setActiveAfId(null)}
      />
    </div>
  );
};
