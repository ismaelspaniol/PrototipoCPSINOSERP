import React, { useEffect, useState } from 'react';
import { ArrowRight, ArrowRightLeft, X } from 'lucide-react';
import { AtaRecord } from '../types';

interface ReallocateBalanceModalProps {
  ata: AtaRecord | null;
  initialFromMunicipalityId?: string;
  onClose: () => void;
  onConfirm: (payload: {
    ataId: string;
    fromMunicipalityId: string;
    toMunicipalityId: string;
    quantity: number;
    justification: string;
  }) => void;
}

export const ReallocateBalanceModal: React.FC<ReallocateBalanceModalProps> = ({
  ata,
  initialFromMunicipalityId,
  onClose,
  onConfirm,
}) => {
  const [fromId, setFromId] = useState<string>('');
  const [toId, setToId] = useState<string>('');
  const [qtyInput, setQtyInput] = useState<string>('');
  const [justification, setJustification] = useState<string>(
    'Remanejamento de quantitativo mediante anuência formal entre os entes consorciados (Decreto nº 11.462/2023, Art. 30).'
  );
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!ata) return;
    const withAvailable = ata.municipalityBalances.filter(
      (b) => b.registeredQty - b.consumedQty > 0
    );
    const defaultFrom =
      initialFromMunicipalityId &&
      ata.municipalityBalances.some((b) => b.municipalityId === initialFromMunicipalityId)
        ? initialFromMunicipalityId
        : withAvailable[0]?.municipalityId ?? ata.municipalityBalances[0]?.municipalityId ?? '';

    const defaultTo =
      ata.municipalityBalances.find((b) => b.municipalityId !== defaultFrom)?.municipalityId ?? '';

    setFromId(defaultFrom);
    setToId(defaultTo);
    const fromRow = ata.municipalityBalances.find((b) => b.municipalityId === defaultFrom);
    const avail = fromRow ? Math.max(0, fromRow.registeredQty - fromRow.consumedQty) : 0;
    setQtyInput(avail > 0 ? String(Math.max(1, Math.round(avail * 0.25))) : '0');
    setError('');
  }, [ata, initialFromMunicipalityId]);

  if (!ata) return null;

  const fromBalance = ata.municipalityBalances.find((b) => b.municipalityId === fromId);
  const toBalance = ata.municipalityBalances.find((b) => b.municipalityId === toId);
  const maxTransferable = fromBalance
    ? Math.max(0, fromBalance.registeredQty - fromBalance.consumedQty)
    : 0;
  const parsedQty = Math.floor(Number(qtyInput) || 0);

  const handleSelectFrom = (nextFrom: string) => {
    setFromId(nextFrom);
    if (nextFrom === toId) {
      const alt = ata.municipalityBalances.find((b) => b.municipalityId !== nextFrom);
      if (alt) setToId(alt.municipalityId);
    }
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromId || !toId || fromId === toId) {
      setError('Selecione municípios distintos para origem e destino.');
      return;
    }
    if (parsedQty <= 0) {
      setError('Informe uma quantidade válida maior que zero.');
      return;
    }
    if (parsedQty > maxTransferable) {
      setError(
        `A quantidade informada excede o saldo disponível do município cedente (${maxTransferable.toLocaleString(
          'pt-BR'
        )} ${ata.unitLabel}).`
      );
      return;
    }
    if (!justification.trim()) {
      setError('Informe a justificativa do remanejamento.');
      return;
    }

    onConfirm({
      ataId: ata.id,
      fromMunicipalityId: fromId,
      toMunicipalityId: toId,
      quantity: parsedQty,
      justification: justification.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px] hc:bg-black/90"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reallocate-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden hc:bg-black hc:border-2 hc:border-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4 hc:bg-zinc-950 hc:border-white">
          <div className="flex items-center gap-2.5">
            <ArrowRightLeft className="w-4 h-4 text-[#C8102E] hc:text-yellow-400 shrink-0" />
            <div>
              <h2
                id="reallocate-modal-title"
                className="text-base font-semibold text-slate-900 hc:text-white"
              >
                Remanejar Saldo entre Municípios
              </h2>
              <p className="text-xs font-mono text-slate-500 hc:text-yellow-300">
                {ata.number} · Unidade: {ata.unitLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de remanejamento"
            className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 hc:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="reallocate-from"
                className="block text-xs font-semibold text-slate-700 hc:text-white mb-1.5"
              >
                Município Cedente (Origem)
              </label>
              <select
                id="reallocate-from"
                value={fromId}
                onChange={(e) => handleSelectFrom(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
              >
                {ata.municipalityBalances.map((b) => {
                  const avail = Math.max(0, b.registeredQty - b.consumedQty);
                  return (
                    <option key={b.municipalityId} value={b.municipalityId}>
                      {b.municipalityName} (Disp.: {avail.toLocaleString('pt-BR')})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label
                htmlFor="reallocate-to"
                className="block text-xs font-semibold text-slate-700 hc:text-white mb-1.5"
              >
                Município Recebedor (Destino)
              </label>
              <select
                id="reallocate-to"
                value={toId}
                onChange={(e) => {
                  setToId(e.target.value);
                  setError('');
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
              >
                {ata.municipalityBalances
                  .filter((b) => b.municipalityId !== fromId)
                  .map((b) => {
                    const avail = Math.max(0, b.registeredQty - b.consumedQty);
                    return (
                      <option key={b.municipalityId} value={b.municipalityId}>
                        {b.municipalityName} (Disp.: {avail.toLocaleString('pt-BR')})
                      </option>
                    );
                  })}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="reallocate-qty"
                className="block text-xs font-semibold text-slate-700 hc:text-white"
              >
                Quantidade a transferir ({ata.unitLabel})
              </label>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="text-slate-500 hc:text-zinc-300 font-mono tabular-nums">
                  Máx: {maxTransferable.toLocaleString('pt-BR')}
                </span>
                {maxTransferable > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setQtyInput(String(Math.max(1, Math.round(maxTransferable * 0.25))))}
                      className="text-[#C8102E] font-semibold hover:underline hc:text-yellow-300"
                    >
                      25%
                    </button>
                    <button
                      type="button"
                      onClick={() => setQtyInput(String(Math.max(1, Math.round(maxTransferable * 0.5))))}
                      className="text-[#C8102E] font-semibold hover:underline hc:text-yellow-300"
                    >
                      50%
                    </button>
                  </>
                )}
              </div>
            </div>
            <input
              id="reallocate-qty"
              type="number"
              min={1}
              max={maxTransferable}
              value={qtyInput}
              onChange={(e) => {
                setQtyInput(e.target.value);
                setError('');
              }}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
            />
          </div>

          {/* Live Before -> After Preview */}
          {fromBalance && toBalance && parsedQty > 0 && parsedQty <= maxTransferable && (
            <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-2 text-xs hc:bg-zinc-950 hc:border-white">
              <div className="font-semibold text-slate-700 hc:text-yellow-300">
                Simulação imediata do saldo disponível
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono tabular-nums">
                <div className="flex items-center justify-between gap-2 text-slate-700 hc:text-white">
                  <span className="font-sans font-medium truncate">
                    {fromBalance.municipalityName}:
                  </span>
                  <span className="inline-flex items-center gap-1.5 shrink-0">
                    <span>
                      {(fromBalance.registeredQty - fromBalance.consumedQty).toLocaleString('pt-BR')}
                    </span>
                    <ArrowRight className="w-3 h-3 text-slate-400" />
                    <strong className="text-[#C8102E] hc:text-yellow-400">
                      {(
                        fromBalance.registeredQty -
                        fromBalance.consumedQty -
                        parsedQty
                      ).toLocaleString('pt-BR')}
                    </strong>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-slate-700 hc:text-white">
                  <span className="font-sans font-medium truncate">
                    {toBalance.municipalityName}:
                  </span>
                  <span className="inline-flex items-center gap-1.5 shrink-0">
                    <span>
                      {(toBalance.registeredQty - toBalance.consumedQty).toLocaleString('pt-BR')}
                    </span>
                    <ArrowRight className="w-3 h-3 text-slate-400" />
                    <strong className="text-emerald-700 hc:text-yellow-300">
                      {(
                        toBalance.registeredQty -
                        toBalance.consumedQty +
                        parsedQty
                      ).toLocaleString('pt-BR')}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="reallocate-justification"
              className="block text-xs font-semibold text-slate-700 hc:text-white mb-1.5"
            >
              Justificativa / Processo de Anuência
            </label>
            <textarea
              id="reallocate-justification"
              rows={2}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-[#C8102E] bg-red-50 border border-red-200 rounded-md px-3 py-2 hc:bg-black hc:text-yellow-300 hc:border-yellow-400"
            >
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 hc:border-white hc:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={maxTransferable <= 0}
              className="px-4 py-2 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors disabled:opacity-40 hc:bg-yellow-400 hc:text-black"
            >
              Confirmar remanejamento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
