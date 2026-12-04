import React from 'react';
import { X, FileText, ShieldCheck, ExternalLink, Download, CheckCircle2 } from 'lucide-react';
import { AtaRecord } from '../types';
import { formatBRL } from '../data/mockData';

interface InstitutionalModalsProps {
  openModal: 'transparency' | 'lgpd' | null;
  onClose: () => void;
  atas: AtaRecord[];
}

export const InstitutionalModals: React.FC<InstitutionalModalsProps> = ({
  openModal,
  onClose,
  atas,
}) => {
  if (!openModal) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px] hc:bg-black/90"
      role="dialog"
      aria-modal="true"
      aria-labelledby="institutional-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden hc:bg-black hc:border-2 hc:border-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50 hc:bg-black hc:border-white">
          <div className="flex items-center gap-2.5">
            {openModal === 'transparency' ? (
              <FileText className="w-5 h-5 text-[#C8102E] hc:text-yellow-400 shrink-0" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[#C8102E] hc:text-yellow-400 shrink-0" />
            )}
            <h2
              id="institutional-modal-title"
              className="text-base font-semibold text-slate-900 hc:text-white"
            >
              {openModal === 'transparency'
                ? 'Portal da Transparência — Atas de Registro de Preços'
                : 'Privacidade e Proteção de Dados (LGPD)'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors hc:text-white hc:hover:bg-yellow-400 hc:hover:text-black"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {openModal === 'transparency' ? (
          <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
            <div className="text-sm text-slate-600 hc:text-zinc-200 leading-relaxed space-y-2">
              <p>
                Em atendimento à <strong className="text-slate-900 hc:text-white">Lei nº 14.133/2021</strong>{' '}
                (Nova Lei de Licitações e Contratos) e à Lei de Acesso à Informação (LAI nº 12.527/2011), o
                Consórcio Público do Vale do Sinos e Vale Germânico (CPVALES) disponibiliza a íntegra das Atas
                de Registro de Preços vigentes, sincronizadas diariamente com o PNCP e o LicitaCon (TCE-RS).
              </p>
              <p className="text-xs text-slate-500 hc:text-yellow-300">
                Última publicação oficial: 04/12/2026 às 06:00 · Dados abertos em formato CSV e JSON.
              </p>
            </div>

            <div className="border border-slate-200 rounded-md overflow-hidden hc:border-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 hc:bg-zinc-900 hc:text-yellow-300 hc:border-white">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Ata / Pregão</th>
                    <th className="py-2.5 px-3 font-semibold">Objeto</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Valor Registrado</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Vigência</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 hc:divide-white/40">
                  {atas.slice(0, 5).map((ata) => (
                    <tr
                      key={ata.id}
                      className="text-slate-700 hover:bg-slate-50 hc:text-white hc:hover:bg-zinc-900"
                    >
                      <td className="py-2.5 px-3 font-mono font-medium whitespace-nowrap">
                        {ata.number}
                      </td>
                      <td className="py-2.5 px-3 max-w-[260px] truncate">{ata.object}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatBRL(ata.totalValue)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {ata.endDate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs text-slate-500 hc:text-zinc-300">
                Identificador PNCP: 90.845.210/0001-44 · Integração ativa TCE-RS
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors hc:border-white hc:text-white hc:hover:bg-zinc-900"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Fechar consulta</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#C8102E] text-white hover:bg-[#A50D26] transition-colors hc:bg-yellow-400 hc:text-black"
                >
                  <span>Acessar dados completos no painel</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-sm text-slate-600 hc:text-zinc-200 leading-relaxed">
            <p>
              Este ambiente institucional realiza o tratamento de dados pessoais em estrita conformidade com a{' '}
              <strong className="text-slate-900 hc:text-white">
                Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD)
              </strong>
              , exclusivamente para a gestão de compras públicas compartilhadas, controle de saldos de atas,
              auditoria de reservas e cumprimento de obrigações legais perante os órgãos de controle externo.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="p-4 rounded-md border border-slate-200 bg-slate-50/70 hc:bg-zinc-950 hc:border-white">
                <h3 className="text-xs font-semibold text-slate-900 hc:text-yellow-300 mb-1.5">
                  Bases Legais Aplicáveis
                </h3>
                <ul className="text-xs space-y-1.5 text-slate-600 hc:text-zinc-200">
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 hc:text-yellow-400 shrink-0 mt-0.5" />
                    <span>Cumprimento de obrigação legal (Art. 7º, II)</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 hc:text-yellow-400 shrink-0 mt-0.5" />
                    <span>Execução de políticas públicas (Art. 7º, III)</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 hc:text-yellow-400 shrink-0 mt-0.5" />
                    <span>Execução de contratos administrativos (Art. 7º, V)</span>
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-md border border-slate-200 bg-slate-50/70 hc:bg-zinc-950 hc:border-white">
                <h3 className="text-xs font-semibold text-slate-900 hc:text-yellow-300 mb-1.5">
                  Encarregado pelo Tratamento (DPO)
                </h3>
                <p className="text-xs text-slate-600 hc:text-zinc-200">
                  <strong>Fernanda Cristina Weber</strong>
                  <br />
                  Controladoria Interna — CPVALES
                  <br />
                  E-mail: <span className="font-mono">dpo@cpvales.rs.gov.br</span>
                  <br />
                  Auditoria de acessos com registro de IP e autenticação 2FA.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors hc:bg-yellow-400 hc:text-black"
              >
                Compreendi
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
