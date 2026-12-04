import React, { useMemo, useState } from 'react';
import {
  CloudDownload,
  Eye,
  Plus,
  Search,
} from 'lucide-react';
import {
  AtaRecord,
  AtaStatus,
  AtaTimelineEvent,
  CategoryType,
  RoleProfile,
  UserRole,
} from '../types';
import { formatBRL } from '../data/mockData';
import { AtaDetailTab, AtaDetailView } from './AtaDetailView';
import { ImportPncpModal, NewAtaModal } from './AtaModals';

interface AtasViewProps {
  role: UserRole;
  roleProfile: RoleProfile;
  atas: AtaRecord[];
  selectedAtaId: string | null;
  initialDetailTab: AtaDetailTab;
  onSelectAta: (id: string | null, tab?: AtaDetailTab) => void;
  onCreateAta: (ata: AtaRecord, source: 'manual' | 'pncp') => void;
  onAddTimelineEvent: (
    ataId: string,
    event: Omit<AtaTimelineEvent, 'id'>,
    updates?: { newStatus?: AtaRecord['status']; newEndDate?: string; addDays?: number }
  ) => void;
  onOpenReallocate: (ataId: string, fromMunicipalityId?: string) => void;
  onRequestReservationForAta: (ataId: string) => void;
  onFeedback: (msg: string) => void;
}

const STATUS_OPTIONS: Array<'Todas' | AtaStatus> = [
  'Todas',
  'Vigente',
  'A Vencer',
  'Encerrada',
  'Cancelada',
];

const CATEGORIES: CategoryType[] = [
  'Todas',
  'Saúde',
  'Infraestrutura',
  'Educação',
  'Tecnologia',
  'Frota e Energia',
];

export const AtasView: React.FC<AtasViewProps> = ({
  role,
  roleProfile,
  atas,
  selectedAtaId,
  initialDetailTab,
  onSelectAta,
  onCreateAta,
  onAddTimelineEvent,
  onOpenReallocate,
  onRequestReservationForAta,
  onFeedback,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todas' | AtaStatus>('Todas');
  const [categoryFilter, setCategoryFilter] = useState<CategoryType>('Todas');
  const [newAtaOpen, setNewAtaOpen] = useState(false);
  const [pncpOpen, setPncpOpen] = useState(false);

  const selectedAta = atas.find((a) => a.id === selectedAtaId) ?? null;

  const scopedAtas = useMemo(() => {
    return atas.filter((ata) => {
      if (
        role === 'fornecedor' &&
        roleProfile.supplierId &&
        ata.supplierId !== roleProfile.supplierId
      ) {
        return false;
      }
      if (
        role === 'municipio' &&
        roleProfile.municipalityId &&
        !ata.participatingMunicipalities.includes(roleProfile.municipalityId)
      ) {
        return false;
      }
      if (statusFilter !== 'Todas' && ata.status !== statusFilter) return false;
      if (categoryFilter !== 'Todas' && ata.category !== categoryFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          ata.number.toLowerCase().includes(q) ||
          ata.processNumber.toLowerCase().includes(q) ||
          ata.pregao.toLowerCase().includes(q) ||
          ata.pncpCode.toLowerCase().includes(q) ||
          ata.object.toLowerCase().includes(q) ||
          ata.supplierName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [atas, role, roleProfile, statusFilter, categoryFilter, query]);

  const statusCounts = useMemo(() => {
    const base = atas.filter((ata) => {
      if (
        role === 'fornecedor' &&
        roleProfile.supplierId &&
        ata.supplierId !== roleProfile.supplierId
      ) {
        return false;
      }
      if (
        role === 'municipio' &&
        roleProfile.municipalityId &&
        !ata.participatingMunicipalities.includes(roleProfile.municipalityId)
      ) {
        return false;
      }
      return true;
    });
    return {
      Todas: base.length,
      Vigente: base.filter((a) => a.status === 'Vigente').length,
      'A Vencer': base.filter((a) => a.status === 'A Vencer').length,
      Encerrada: base.filter((a) => a.status === 'Encerrada').length,
      Cancelada: base.filter((a) => a.status === 'Cancelada').length,
    };
  }, [atas, role, roleProfile]);

  // If an Ata is selected, show the full 4-tab Detail Screen
  if (selectedAta) {
    return (
      <AtaDetailView
        ata={selectedAta}
        role={role}
        authorName={roleProfile.userName}
        initialTab={initialDetailTab}
        onBack={() => onSelectAta(null)}
        onOpenReallocate={onOpenReallocate}
        onAddTimelineEvent={onAddTimelineEvent}
        onRequestReservation={onRequestReservationForAta}
        onFeedback={onFeedback}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row with Nova Ata & Importar do PNCP buttons */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 hc:text-yellow-300">
            Sistema de Registro de Preços (SRP) · Lei nº 14.133/2021
          </p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 hc:text-white mt-0.5">
            Atas de Registro de Preços
          </h1>
          <p className="text-sm text-slate-600 hc:text-zinc-200 mt-1">
            Gerencie vigências, lotes, anexos oficiais, aditivos e saldos por município consorciado.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setPncpOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap hc:bg-black hc:border-white hc:text-yellow-300 hc:hover:bg-zinc-900"
          >
            <CloudDownload className="w-4 h-4 shrink-0" />
            <span>Importar do PNCP</span>
          </button>

          <button
            type="button"
            onClick={() => setNewAtaOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap hc:bg-yellow-400 hc:text-black hc:hover:bg-yellow-300"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Nova Ata</span>
          </button>
        </div>
      </div>

      {/* Search & Status / Category Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3.5 hc:bg-zinc-950 hc:border-white">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 hc:text-yellow-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por número da ata, processo, pregão, código PNCP, objeto ou fornecedor..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:border-[#C8102E] focus:outline-none hc:bg-black hc:text-white hc:border-white"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="ata-category-select"
              className="text-xs font-medium text-slate-600 hc:text-white whitespace-nowrap"
            >
              Segmento:
            </label>
            <select
              id="ata-category-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as CategoryType)}
              className="text-xs font-medium bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-800 hc:bg-black hc:text-yellow-300 hc:border-white"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Filter Buttons (Vigente, A Vencer, Encerrada, Cancelada) */}
        <div
          role="group"
          aria-label="Filtrar por status da ata"
          className="flex items-center gap-1.5 overflow-x-auto pt-0.5"
        >
          {STATUS_OPTIONS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                aria-pressed={active}
                className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#18181B] text-white font-semibold hc:bg-yellow-400 hc:text-black'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 hc:text-zinc-200 hc:hover:bg-zinc-900'
                }`}
              >
                <span>{status}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-zinc-300 hc:text-black' : 'text-slate-400 hc:text-yellow-300'
                  }`}
                >
                  ({statusCounts[status]})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Atas Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden hc:bg-zinc-950 hc:border-white">
        {scopedAtas.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-800 hc:text-white">
              Nenhuma ata encontrada com os filtros aplicados.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setStatusFilter('Todas');
                setCategoryFilter('Todas');
              }}
              className="text-xs font-semibold text-[#C8102E] hover:underline hc:text-yellow-400"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 hc:bg-black hc:text-yellow-300 hc:border-white">
                  <th className="py-3 px-5 whitespace-nowrap">Ata / Processo</th>
                  <th className="py-3 px-4">Objeto e Fornecedor</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Vigência</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Execução</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm hc:divide-white/30">
                {scopedAtas.map((ata) => {
                  const pct = Math.round(
                    (ata.executedValue / Math.max(ata.totalValue, 1)) * 100
                  );
                  const statusColor =
                    ata.status === 'Cancelada'
                      ? 'text-[#C8102E] hc:text-yellow-400'
                      : ata.status === 'A Vencer'
                        ? 'text-amber-700 hc:text-yellow-300'
                        : ata.status === 'Encerrada'
                          ? 'text-slate-500 hc:text-zinc-400'
                          : 'text-emerald-700 hc:text-white';

                  return (
                    <tr
                      key={ata.id}
                      onClick={() => onSelectAta(ata.id, 'dados')}
                      className="hover:bg-slate-50/90 transition-colors cursor-pointer hc:hover:bg-zinc-900"
                    >
                      <td className="py-3.5 px-5 font-mono text-xs whitespace-nowrap">
                        <div className="font-semibold text-slate-900 hc:text-yellow-300">
                          {ata.number}
                        </div>
                        <div className="text-[11px] text-slate-500 hc:text-zinc-400">
                          {ata.processNumber} · {ata.pregao}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 max-w-[380px]">
                        <div className="font-medium text-slate-900 hc:text-white line-clamp-1">
                          {ata.object}
                        </div>
                        <div className="text-xs text-slate-500 hc:text-zinc-300 truncate mt-0.5">
                          {ata.supplierName} · {ata.category} · {ata.municipalityBalances.length}{' '}
                          municípios
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold">
                        <span className={statusColor}>{ata.status}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                        <div className="text-slate-900 hc:text-white">{ata.endDate}</div>
                        <div className="text-[11px] text-slate-500 hc:text-zinc-400">
                          {ata.status === 'Encerrada'
                            ? 'Vigência finda'
                            : ata.status === 'Cancelada'
                              ? 'Registro cancelado'
                              : `${ata.daysToExpire} dias`}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                        <div className="font-semibold text-slate-900 hc:text-white">
                          {formatBRL(ata.totalValue)}
                        </div>
                        <div className="text-[11px] text-slate-500 hc:text-zinc-400">
                          {pct}% executado
                        </div>
                      </td>
                      <td
                        className="py-3.5 px-5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectAta(ata.id, 'dados')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors hc:border-white hc:text-white hc:hover:bg-yellow-400 hc:hover:text-black"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Abrir Ata</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals: Nova Ata & Importar do PNCP */}
      <NewAtaModal
        open={newAtaOpen}
        onClose={() => setNewAtaOpen(false)}
        onCreateAta={(ata) => onCreateAta(ata, 'manual')}
        authorName={roleProfile.userName}
      />

      <ImportPncpModal
        open={pncpOpen}
        onClose={() => setPncpOpen(false)}
        onImportAta={(ata) => onCreateAta(ata, 'pncp')}
        authorName={roleProfile.userName}
      />
    </div>
  );
};
