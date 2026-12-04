import React from 'react';
import { Printer, ShieldCheck, X } from 'lucide-react';
import { AtaRecord, ReservationRecord } from '../types';
import { formatBRL } from '../data/mockData';
import { ConsortiumCrest } from './ConsortiumCrest';

interface AfDocumentModalProps {
  reservation: ReservationRecord | null;
  ata?: AtaRecord;
  onClose: () => void;
}

export const AfDocumentModal: React.FC<AfDocumentModalProps> = ({
  reservation,
  ata,
  onClose,
}) => {
  if (!reservation) return null;

  const afNumber = reservation.afNumber ?? `AF 2026/${reservation.protocol.slice(-4)}`;
  const issuedDate = reservation.approvedAt ?? '04/12/2026 11:30';
  const authHash = `CPV-${reservation.protocol.replace(/[^\d]/g, '')}-${reservation.ataNumber.replace(
    /[^\d]/g,
    ''
  )}-ICPBR`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-[2px] hc:bg-black/95"
      role="dialog"
      aria-modal="true"
      aria-labelledby="af-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh] hc:bg-black hc:border-2 hc:border-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Action Bar (Hidden in Print) */}
        <div className="no-print px-6 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4 hc:bg-zinc-950 hc:border-white">
          <div>
            <h2
              id="af-modal-title"
              className="text-sm font-semibold text-slate-900 hc:text-white"
            >
              Autorização de Fornecimento Oficial — {afNumber}
            </h2>
            <p className="text-xs text-slate-500 hc:text-yellow-300">
              Documento institucional timbrado · Pronto para impressão ou salvamento em PDF
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors whitespace-nowrap hc:bg-yellow-400 hc:text-black"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>Imprimir / Salvar PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar documento AF"
              className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 hc:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Official Letterhead Document Canvas */}
        <div className="overflow-y-auto p-4 sm:p-6 bg-slate-100 hc:bg-zinc-950">
          <article
            id="af-printable-document"
            className="bg-white border border-slate-300 rounded shadow-xs max-w-[820px] mx-auto overflow-hidden text-slate-900 hc:bg-black hc:border-white hc:text-white"
          >
            {/* Official Regional 3px Tricolor Letterhead Accent */}
            <div className="w-full h-[4px] flex" aria-hidden="true">
              <div className="w-1/3 bg-[#111827] hc:bg-white" />
              <div className="w-1/3 bg-[#C8102E] hc:bg-yellow-400" />
              <div className="w-1/3 bg-[#EAB308] hc:bg-white" />
            </div>

            <div className="p-6 sm:p-10 space-y-6">
              {/* Letterhead Institutional Header */}
              <header className="pb-5 border-b border-slate-300 hc:border-white/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <ConsortiumCrest size="md" variant="light" />
                  <div>
                    <p className="text-[11px] font-semibold tracking-wide text-slate-500 hc:text-yellow-300">
                      ESTADO DO RIO GRANDE DO SUL · CONSÓRCIO PÚBLICO INTERMUNICIPAL
                    </p>
                    <h3 className="text-base font-bold text-slate-900 hc:text-white">
                      CPVALES — Vale do Sinos e Vale Germânico
                    </h3>
                    <p className="text-[11px] font-mono text-slate-500 hc:text-zinc-300">
                      CNPJ 90.845.210/0001-44 · Diretoria de Compras Compartilhadas (SRP)
                    </p>
                  </div>
                </div>

                <div className="sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-200 hc:border-white/40">
                  <p className="text-[11px] font-semibold text-[#C8102E] hc:text-yellow-400">
                    AUTORIZAÇÃO DE FORNECIMENTO
                  </p>
                  <p className="text-lg font-bold font-mono tabular-nums text-slate-900 hc:text-white">
                    {afNumber}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 hc:text-zinc-300">
                    Protocolo {reservation.protocol} · {issuedDate}
                  </p>
                </div>
              </header>

              {/* Legal Notice Line */}
              <p className="text-xs text-slate-600 hc:text-zinc-200 leading-relaxed">
                O Consórcio Público do Vale do Sinos e Vale Germânico (Órgão Gerenciador), no uso de
                suas atribuições previstas na{' '}
                <strong className="text-slate-900 hc:text-white">Lei Federal nº 14.133/2021</strong>,
                AUTORIZA o fornecimento do quantitativo abaixo discriminado, vinculado à Ata de
                Registro de Preços vigente e à dotação orçamentária do ente consorciado requisitante.
              </p>

              {/* 2-Column Structured Data: Município/Empenho & Ata/Fornecedor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
                <div className="p-4 rounded border border-slate-200 space-y-2 hc:border-white">
                  <h4 className="font-bold text-slate-900 hc:text-yellow-300 border-b border-slate-100 pb-1.5 hc:border-white/30">
                    1. Dados do Ente Requisitante e Empenho
                  </h4>
                  <div className="space-y-1 text-slate-700 hc:text-zinc-200">
                    <p>
                      <span className="text-slate-500 hc:text-zinc-400">Município:</span>{' '}
                      <strong className="text-slate-900 hc:text-white">
                        Prefeitura Municipal de {reservation.municipalityName} / RS
                      </strong>
                    </p>
                    <p>
                      <span className="text-slate-500 hc:text-zinc-400">Responsável:</span>{' '}
                      {reservation.requesterName}
                    </p>
                    <p>
                      <span className="text-slate-500 hc:text-zinc-400">Nota de Empenho:</span>{' '}
                      <strong className="font-mono text-slate-900 hc:text-white">
                        {reservation.empenhoNumber ?? 'NE 2026/8940 (Vinculada)'}
                      </strong>
                    </p>
                    <p>
                      <span className="text-slate-500 hc:text-zinc-400">Prazo de Entrega:</span>{' '}
                      <span className="font-mono">
                        Até {reservation.deliveryDeadline ?? '28/12/2026'}
                      </span>
                    </p>
                    <p>
                      <span className="text-slate-500 hc:text-zinc-400">Local de Entrega:</span>{' '}
                      {reservation.deliveryAddress ??
                        `Almoxarifado Municipal — ${reservation.municipalityName}/RS`}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded border border-slate-200 space-y-2 hc:border-white">
                  <h4 className="font-bold text-slate-900 hc:text-yellow-300 border-b border-slate-100 pb-1.5 hc:border-white/30">
                    2. Vinculação à Ata e Fornecedor Detentor
                  </h4>
                  <div className="space-y-1 text-slate-700 hc:text-zinc-200">
                    <p>
                      <span className="text-slate-500 hc:text-zinc-400">Ata / Processo:</span>{' '}
                      <strong className="font-mono text-slate-900 hc:text-white">
                        {reservation.ataNumber} · {ata?.processNumber ?? 'PA 029/2026'} (
                        {ata?.pregao ?? 'PE 008/2026'})
                      </strong>
                    </p>
                    <p>
                      <span className="text-slate-500 hc:text-zinc-400">Código PNCP:</span>{' '}
                      <span className="font-mono">
                        {ata?.pncpCode ?? '90845210000144-1-000014/2026'}
                      </span>
                    </p>
                    <p>
                      <span className="text-slate-500 hc:text-zinc-400">Fornecedor:</span>{' '}
                      <strong className="text-slate-900 hc:text-white">
                        {reservation.supplierName}
                      </strong>
                    </p>
                    <p>
                      <span className="text-slate-500 hc:text-zinc-400">CNPJ:</span>{' '}
                      <span className="font-mono">
                        {ata?.supplierCnpj ?? '14.892.340/0001-52'}
                      </span>
                    </p>
                    <p>
                      <span className="text-slate-500 hc:text-zinc-400">Vigência da Ata:</span>{' '}
                      <span className="font-mono">
                        {ata ? `${ata.startDate} a ${ata.endDate}` : 'Exercício 2026'}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Official Authorized Items Table */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-900 hc:text-yellow-300">
                  3. Discriminação dos Itens Autorizados
                </h4>
                <div className="border border-slate-300 rounded overflow-hidden hc:border-white">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-300 text-slate-700 hc:bg-zinc-900 hc:text-yellow-300 hc:border-white">
                        <th className="py-2.5 px-3 font-semibold">Código</th>
                        <th className="py-2.5 px-3 font-semibold">Descrição do Item</th>
                        <th className="py-2.5 px-3 font-semibold">Unid.</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Quantidade</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Vlr. Unitário</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 hc:divide-white/40">
                      <tr className="text-slate-800 hc:text-white">
                        <td className="py-3 px-3 font-mono font-semibold whitespace-nowrap">
                          {reservation.itemCode}
                        </td>
                        <td className="py-3 px-3">{reservation.itemDescription}</td>
                        <td className="py-3 px-3 whitespace-nowrap">{reservation.unit}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                          {reservation.quantity.toLocaleString('pt-BR')}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatBRL(reservation.unitPrice)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-bold whitespace-nowrap">
                          {formatBRL(reservation.value)}
                        </td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-50 border-t border-slate-300 hc:bg-zinc-900 hc:border-white">
                        <td
                          colSpan={5}
                          className="py-2.5 px-3 text-right font-bold text-slate-800 hc:text-white"
                        >
                          VALOR TOTAL DA AUTORIZAÇÃO DE FORNECIMENTO
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-sm font-bold text-[#C8102E] hc:text-yellow-400 whitespace-nowrap">
                          {formatBRL(reservation.value)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Observations */}
              <div className="text-xs text-slate-600 hc:text-zinc-200 space-y-1">
                <p className="font-bold text-slate-900 hc:text-yellow-300">
                  4. Observações e Faturamento
                </p>
                <p>{reservation.notes}</p>
                <p className="text-[11px] text-slate-500 hc:text-zinc-400">
                  A Nota Fiscal Eletrônica (NF-e) deverá ser emitida diretamente em favor da{' '}
                  <strong>Prefeitura Municipal de {reservation.municipalityName}</strong>, contendo
                  obrigatoriamente o número desta AF ({afNumber}), da Ata ({reservation.ataNumber}) e
                  da Nota de Empenho.
                </p>
              </div>

              {/* Electronic Signatures Footer */}
              <footer className="pt-6 border-t border-slate-200 hc:border-white/40 grid grid-cols-1 sm:grid-cols-2 gap-6 text-center text-xs">
                <div className="space-y-1">
                  <div className="border-b border-slate-300 pb-2 mx-4 font-medium text-slate-900 hc:text-white hc:border-white/50">
                    Carla Helena Schneider
                  </div>
                  <p className="text-[11px] text-slate-500 hc:text-zinc-300">
                    Diretora de Compras Compartilhadas — CPVALES
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="border-b border-slate-300 pb-2 mx-4 font-medium text-slate-900 hc:text-white hc:border-white/50">
                    {reservation.requesterName}
                  </div>
                  <p className="text-[11px] text-slate-500 hc:text-zinc-300">
                    Autoridade Requisitante — Município de {reservation.municipalityName}
                  </p>
                </div>
              </footer>

              <div className="pt-3 border-t border-slate-100 hc:border-white/30 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 hc:text-yellow-300">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 hc:text-yellow-400" />
                  Documento assinado eletronicamente · Autenticidade verificável no Portal da
                  Transparência
                </span>
                <span className="font-mono">Chave: {authHash}</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
};
