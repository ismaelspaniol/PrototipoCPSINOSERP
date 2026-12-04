import React, { useState } from 'react';
import { CheckCircle2, CloudDownload, FilePlus2, Loader2, Search, X } from 'lucide-react';
import { AtaRecord, CategoryType } from '../types';
import {
  buildDefaultBalances,
  formatBRL,
  PNCP_MOCK_CATALOG,
  PncpLookupTemplate,
} from '../data/mockData';

interface NewAtaModalProps {
  open: boolean;
  onClose: () => void;
  onCreateAta: (ata: AtaRecord) => void;
  authorName: string;
}

export const NewAtaModal: React.FC<NewAtaModalProps> = ({
  open,
  onClose,
  onCreateAta,
  authorName,
}) => {
  const [number, setNumber] = useState('ARP 052/2026');
  const [processNumber, setProcessNumber] = useState('PA 121/2026');
  const [pregao, setPregao] = useState('PE 038/2026');
  const [object, setObject] = useState(
    'Aquisição de Materiais de Limpeza, Higiene Institucional e Descartáveis para Prédios Públicos'
  );
  const [category, setCategory] =
    useState<Exclude<CategoryType, 'Todas'>>('Educação');
  const [supplierName, setSupplierName] = useState(
    'SulMed Distribuidora Hospitalar Ltda.'
  );
  const [supplierCnpj, setSupplierCnpj] = useState('14.892.340/0001-52');
  const [itemDesc, setItemDesc] = useState(
    'Detergente neutro biodegradável galão 5L + Papel toalha interfolhado'
  );
  const [unit, setUnit] = useState('Kit');
  const [unitPrice, setUnitPrice] = useState('68.50');
  const [totalQty, setTotalQty] = useState('12000');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(100, Number(totalQty) || 1000);
    const price = Math.max(1, Number(unitPrice) || 50);
    const totalValue = qty * price;
    const id = `ata-${Date.now()}`;
    const unitLabel = unit.endsWith('s') ? unit : `${unit}s`;

    const newAta: AtaRecord = {
      id,
      number: number.trim() || 'ARP 052/2026',
      processNumber: processNumber.trim() || 'PA 121/2026',
      pregao: pregao.trim() || 'PE 038/2026',
      pncpCode: `90845210000144-1-000${Math.floor(50 + Math.random() * 40)}/2026`,
      object: object.trim(),
      category,
      supplierId: 'sup-1',
      supplierName: supplierName.trim(),
      supplierCnpj: supplierCnpj.trim(),
      startDate: '04/12/2026',
      endDate: '03/12/2027',
      daysToExpire: 364,
      totalValue,
      executedValue: 0,
      status: 'Vigente',
      municipalitiesCount: 9,
      participatingMunicipalities: ['nh', 'sl', 'cb', 'ev', 'di', 'iv', 'nhz', 'mr', 'lc'],
      eligibleForExtension: true,
      unitLabel,
      items: [
        {
          id: `item-${Date.now()}`,
          lot: 'Lote 01 — Principal',
          code: 'CAT-001',
          description: itemDesc.trim(),
          unit,
          unitPrice: price,
          totalQty: qty,
          consumedQty: 0,
        },
      ],
      attachments: [
        {
          id: `att-${Date.now()}`,
          name: `${number.replace(/[^\w]/g, '_')}_Assinada.pdf`,
          type: 'Ata Assinada',
          size: '1,2 MB',
          uploadedAt: '04/12/2026',
          documentSummary: `Minuta assinada digitalmente referente ao processo ${processNumber} (${pregao}).`,
        },
      ],
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: '04/12/2026',
          type: 'Publicação',
          title: `Cadastro e publicação da ${number.trim()}`,
          description: 'Ata incluída no sistema SRP Vale com cotas iniciais rateadas aos 9 municípios.',
          legalBasis: 'Art. 82 da Lei nº 14.133/2021',
          author: authorName,
        },
      ],
      municipalityBalances: buildDefaultBalances(qty, 0),
    };

    onCreateAta(newAta);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px] hc:bg-black/90"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-ata-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden hc:bg-black hc:border-2 hc:border-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between hc:bg-zinc-950 hc:border-white">
          <div className="flex items-center gap-2.5">
            <FilePlus2 className="w-4 h-4 text-[#C8102E] hc:text-yellow-400" />
            <h2
              id="new-ata-modal-title"
              className="text-base font-semibold text-slate-900 hc:text-white"
            >
              Cadastrar Nova Ata de Registro de Preços
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-1.5 rounded text-slate-500 hover:text-slate-900 hc:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="na-num" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                Número da Ata
              </label>
              <input
                id="na-num"
                type="text"
                required
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
              />
            </div>
            <div>
              <label htmlFor="na-proc" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                Processo Administrativo
              </label>
              <input
                id="na-proc"
                type="text"
                required
                value={processNumber}
                onChange={(e) => setProcessNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
              />
            </div>
            <div>
              <label htmlFor="na-pe" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                Pregão Eletrônico
              </label>
              <input
                id="na-pe"
                type="text"
                required
                value={pregao}
                onChange={(e) => setPregao(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="na-obj" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
              Objeto da Contratação
            </label>
            <input
              id="na-obj"
              type="text"
              required
              value={object}
              onChange={(e) => setObject(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="na-cat" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                Categoria
              </label>
              <select
                id="na-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as Exclude<CategoryType, 'Todas'>)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
              >
                <option value="Saúde">Saúde</option>
                <option value="Infraestrutura">Infraestrutura</option>
                <option value="Educação">Educação</option>
                <option value="Tecnologia">Tecnologia</option>
                <option value="Frota e Energia">Frota e Energia</option>
              </select>
            </div>
            <div>
              <label htmlFor="na-sup" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                Fornecedor Detentor
              </label>
              <input
                id="na-sup"
                type="text"
                required
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
              />
            </div>
            <div>
              <label htmlFor="na-cnpj" className="block text-xs font-semibold text-slate-700 hc:text-white mb-1">
                CNPJ
              </label>
              <input
                id="na-cnpj"
                type="text"
                required
                value={supplierCnpj}
                onChange={(e) => setSupplierCnpj(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 hc:border-white/40 space-y-3">
            <p className="text-xs font-semibold text-slate-700 hc:text-yellow-300">
              Item principal (Lote 01) — rateio automático para os 9 municípios
            </p>
            <div>
              <label htmlFor="na-item" className="block text-xs font-medium text-slate-600 hc:text-zinc-200 mb-1">
                Descrição do item
              </label>
              <input
                id="na-item"
                type="text"
                required
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label htmlFor="na-unit" className="block text-xs font-medium text-slate-600 hc:text-zinc-200 mb-1">
                  Unidade
                </label>
                <input
                  id="na-unit"
                  type="text"
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                />
              </div>
              <div>
                <label htmlFor="na-price" className="block text-xs font-medium text-slate-600 hc:text-zinc-200 mb-1">
                  Valor Unitário (R$)
                </label>
                <input
                  id="na-price"
                  type="number"
                  step="0.01"
                  required
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                />
              </div>
              <div>
                <label htmlFor="na-qty" className="block text-xs font-medium text-slate-600 hc:text-zinc-200 mb-1">
                  Qtd. Total
                </label>
                <input
                  id="na-qty"
                  type="number"
                  min={100}
                  required
                  value={totalQty}
                  onChange={(e) => setTotalQty(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 hc:bg-black hc:text-white hc:border-white"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 hc:border-white hc:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors hc:bg-yellow-400 hc:text-black"
            >
              Salvar Ata no SRP
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ImportPncpModalProps {
  open: boolean;
  onClose: () => void;
  onImportAta: (ata: AtaRecord) => void;
  authorName: string;
}

export const ImportPncpModal: React.FC<ImportPncpModalProps> = ({
  open,
  onClose,
  onImportAta,
  authorName,
}) => {
  const [pncpNumber, setPncpNumber] = useState(PNCP_MOCK_CATALOG[0].pncpCode);
  const [searching, setSearching] = useState(false);
  const [foundRecord, setFoundRecord] = useState<PncpLookupTemplate | null>(null);

  if (!open) return null;

  const runSearch = (codeToSearch: string) => {
    const clean = codeToSearch.trim();
    if (!clean) return;
    setPncpNumber(clean);
    setSearching(true);
    setFoundRecord(null);

    window.setTimeout(() => {
      const matched =
        PNCP_MOCK_CATALOG.find(
          (item) =>
            item.pncpCode.toLowerCase() === clean.toLowerCase() ||
            item.pncpCode.includes(clean)
        ) ?? {
          ...PNCP_MOCK_CATALOG[0],
          pncpCode: clean,
          number: `ARP ${Math.floor(55 + Math.random() * 35)}/2026`,
          processNumber: `PA ${Math.floor(130 + Math.random() * 40)}/2026`,
        };

      setFoundRecord(matched);
      setSearching(false);
    }, 450);
  };

  const handleConfirmImport = () => {
    if (!foundRecord) return;
    const primaryQty = foundRecord.items[0]?.totalQty ?? 10000;
    const importedAta: AtaRecord = {
      id: `ata-pncp-${Date.now()}`,
      number: foundRecord.number,
      processNumber: foundRecord.processNumber,
      pregao: foundRecord.pregao,
      pncpCode: foundRecord.pncpCode,
      object: foundRecord.object,
      category: foundRecord.category,
      supplierId: 'sup-1',
      supplierName: foundRecord.supplierName,
      supplierCnpj: foundRecord.supplierCnpj,
      startDate: foundRecord.startDate,
      endDate: foundRecord.endDate,
      daysToExpire: foundRecord.daysToExpire,
      totalValue: foundRecord.totalValue,
      executedValue: 0,
      status: 'Vigente',
      municipalitiesCount: 9,
      participatingMunicipalities: ['nh', 'sl', 'cb', 'ev', 'di', 'iv', 'nhz', 'mr', 'lc'],
      eligibleForExtension: true,
      unitLabel: foundRecord.unitLabel,
      items: foundRecord.items,
      attachments: [
        {
          id: `att-pncp-1-${Date.now()}`,
          name: `PNCP_${foundRecord.number.replace(/[^\w]/g, '_')}_Integração.pdf`,
          type: 'Ata Assinada',
          size: '1,7 MB',
          uploadedAt: '04/12/2026',
          documentSummary: `Documento importado automaticamente da API pública do PNCP (${foundRecord.pncpCode}).`,
        },
        {
          id: `att-pncp-2-${Date.now()}`,
          name: `Homologacao_${foundRecord.pregao.replace(/[^\w]/g, '_')}.pdf`,
          type: 'Termo de Homologação',
          size: '590 KB',
          uploadedAt: '04/12/2026',
          documentSummary: 'Termo de homologação validado na base nacional de contratações.',
        },
      ],
      timeline: [
        {
          id: `tl-pncp-${Date.now()}`,
          date: '04/12/2026',
          type: 'Publicação',
          title: `Ata importada do PNCP (${foundRecord.pncpCode})`,
          description:
            'Metadados, fornecedor, lotes, itens e rateio inicial preenchidos automaticamente via integração PNCP.',
          legalBasis: 'Art. 174 da Lei nº 14.133/2021 (PNCP)',
          author: authorName,
        },
      ],
      municipalityBalances: buildDefaultBalances(primaryQty, 0),
    };

    onImportAta(importedAta);
    setFoundRecord(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px] hc:bg-black/90"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pncp-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden hc:bg-black hc:border-2 hc:border-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between hc:bg-zinc-950 hc:border-white">
          <div className="flex items-center gap-2.5">
            <CloudDownload className="w-4 h-4 text-[#C8102E] hc:text-yellow-400" />
            <div>
              <h2
                id="pncp-modal-title"
                className="text-base font-semibold text-slate-900 hc:text-white"
              >
                Importar Contratação do PNCP
              </h2>
              <p className="text-xs text-slate-500 hc:text-zinc-300">
                Portal Nacional de Contratações Públicas · Preenchimento automático da Ata
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-1.5 rounded text-slate-500 hover:text-slate-900 hc:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Search Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(pncpNumber);
            }}
            className="space-y-2.5"
          >
            <label
              htmlFor="pncp-code-input"
              className="block text-xs font-semibold text-slate-700 hc:text-white"
            >
              Número de Controle da Contratação no PNCP
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 hc:text-yellow-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="pncp-code-input"
                  type="text"
                  value={pncpNumber}
                  onChange={(e) => setPncpNumber(e.target.value)}
                  placeholder="Ex: 90845210000144-1-000049/2026"
                  className="w-full pl-9 pr-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:border-[#C8102E] focus:outline-none hc:bg-black hc:text-white hc:border-white"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-4 py-2 rounded-md bg-[#18181B] hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 hc:bg-yellow-400 hc:text-black"
              >
                {searching ? 'Consultando...' : 'Consultar PNCP'}
              </button>
            </div>

            {/* Quick demo PNCP numbers */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 hc:text-zinc-300">
              <span>Exemplos disponíveis:</span>
              {PNCP_MOCK_CATALOG.map((sample) => (
                <button
                  key={sample.pncpCode}
                  type="button"
                  onClick={() => runSearch(sample.pncpCode)}
                  className="font-mono text-[#C8102E] hover:underline hc:text-yellow-300"
                >
                  {sample.pncpCode}
                </button>
              ))}
            </div>
          </form>

          {/* Searching state */}
          {searching && (
            <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs text-slate-600 hc:text-yellow-300 border border-slate-200 rounded-md bg-slate-50 hc:bg-zinc-950 hc:border-white">
              <Loader2 className="w-5 h-5 animate-spin text-[#C8102E] hc:text-yellow-400" />
              <span>Consultando base nacional do PNCP e validando itens homologados...</span>
            </div>
          )}

          {/* Result Preview */}
          {foundRecord && !searching && (
            <div className="border border-slate-200 rounded-md overflow-hidden hc:border-white">
              <div className="px-4 py-3 bg-emerald-50/70 border-b border-slate-200 flex items-center justify-between gap-2 hc:bg-zinc-950 hc:border-white">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 hc:text-yellow-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Contratação localizada no PNCP — pronta para importação</span>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-700 hc:text-white">
                  {foundRecord.number}
                </span>
              </div>

              <div className="p-4 space-y-3 text-xs">
                <div>
                  <span className="text-slate-500 hc:text-zinc-400">Objeto homologado</span>
                  <p className="text-sm font-semibold text-slate-900 hc:text-white mt-0.5">
                    {foundRecord.object}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 hc:border-white/30">
                  <div>
                    <span className="text-slate-500 hc:text-zinc-400">Processo / Pregão</span>
                    <p className="font-mono font-semibold text-slate-900 hc:text-white mt-0.5">
                      {foundRecord.processNumber} · {foundRecord.pregao}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 hc:text-zinc-400">Vigência</span>
                    <p className="font-mono font-semibold text-slate-900 hc:text-white mt-0.5">
                      {foundRecord.startDate} – {foundRecord.endDate}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 hc:text-zinc-400">Fornecedor</span>
                    <p className="font-semibold text-slate-900 hc:text-white mt-0.5 truncate">
                      {foundRecord.supplierName}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 hc:text-zinc-400">Valor Global</span>
                    <p className="font-mono font-semibold text-slate-900 hc:text-yellow-300 mt-0.5 tabular-nums">
                      {formatBRL(foundRecord.totalValue)}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 hc:border-white/30">
                  <span className="text-slate-500 hc:text-zinc-400">
                    Itens detectados ({foundRecord.items.length})
                  </span>
                  <ul className="mt-1.5 space-y-1 text-slate-700 hc:text-zinc-200">
                    {foundRecord.items.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">
                          <span className="font-mono text-slate-500 hc:text-yellow-300">
                            {item.code}
                          </span>{' '}
                          — {item.description}
                        </span>
                        <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                          {item.totalQty.toLocaleString('pt-BR')} {item.unit} ·{' '}
                          {formatBRL(item.unitPrice)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-200 hc:border-white/40">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 hc:border-white hc:text-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!foundRecord || searching}
              onClick={handleConfirmImport}
              className="px-4 py-2 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-xs font-semibold transition-colors disabled:opacity-40 hc:bg-yellow-400 hc:text-black"
            >
              Importar e Preencher Ata
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
