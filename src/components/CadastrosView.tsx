import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Layers,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Truck,
  Users,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  CatalogItemRecord,
  CategoryType,
  MunicipalityConsumption,
  SupplierRecord,
  SystemUserRecord,
  UserRole,
} from '../types';
import { MEASUREMENT_UNITS } from '../data/mockData';

interface CadastrosViewProps {
  role: UserRole;
  municipalities: MunicipalityConsumption[];
  suppliers: SupplierRecord[];
  catalogItems: CatalogItemRecord[];
  systemUsers: SystemUserRecord[];
  onAddSupplier: (supplier: Omit<SupplierRecord, 'id' | 'activeAtas' | 'totalContracted' | 'onTimeRate'>) => void;
  onAddCatalogItem: (item: Omit<CatalogItemRecord, 'id'>) => void;
  onToggleUser2FA: (userId: string) => void;
}

type CadastroSubTab = 'municipios' | 'fornecedores' | 'catalogo' | 'usuarios';

const formatCurrency = (val: number) =>
  val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

const formatUnitCurrency = (val: number) =>
  val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });

const PERMISSION_MATRIX: Array<{
  module: string;
  consorcio: string;
  municipio: string;
  fornecedor: string;
  administrador: string;
}> = [
  {
    module: 'Atas de Registro de Preços e PNCP',
    consorcio: 'Gestão completa',
    municipio: 'Consulta',
    fornecedor: 'Atas detentoras',
    administrador: 'Gestão completa',
  },
  {
    module: 'Aditivos, Prorrogações e Cancelamentos',
    consorcio: 'Registrar e publicar',
    municipio: 'Visualização',
    fornecedor: 'Visualização',
    administrador: 'Registrar e auditar',
  },
  {
    module: 'Controle e Remanejamento de Saldos',
    consorcio: 'Remanejar entre entes',
    municipio: 'Consultar próprio saldo',
    fornecedor: 'Consulta consolidada',
    administrador: 'Gestão completa',
  },
  {
    module: 'Reservas e Autorizações (AF)',
    consorcio: 'Aprovar / Devolver / AF',
    municipio: 'Solicitar / Emitir AF',
    fornecedor: 'Confirmar entregas',
    administrador: 'Gestão completa',
  },
  {
    module: 'Adesões (Carona — Lei 14.133/2021)',
    consorcio: 'Analisar e deferir',
    municipio: 'Consulta de tetos',
    fornecedor: 'Consulta',
    administrador: 'Gestão completa',
  },
  {
    module: 'Cadastros, Usuários e 2FA',
    consorcio: 'Gestão de cadastros',
    municipio: 'Sem acesso',
    fornecedor: 'Sem acesso',
    administrador: 'Controle total + 2FA',
  },
  {
    module: 'Relatórios (PDF / Excel) e Auditoria',
    consorcio: 'Relatórios + Logs',
    municipio: 'Relatórios do ente',
    fornecedor: 'Relatórios próprios',
    administrador: 'Relatórios + Auditoria LGPD',
  },
];

export const CadastrosView: React.FC<CadastrosViewProps> = ({
  role,
  municipalities,
  suppliers,
  catalogItems,
  systemUsers,
  onAddSupplier,
  onAddCatalogItem,
  onToggleUser2FA,
}) => {
  const [activeTab, setActiveTab] = useState<CadastroSubTab>('municipios');

  // Sub-tab 1: Municípios state
  const [citySearch, setCitySearch] = useState('');
  const [regionFilter, setRegionFilter] = useState<'Todas' | 'Vale do Sinos' | 'Vale Germânico'>('Todas');
  const [expandedCityIds, setExpandedCityIds] = useState<Record<string, boolean>>({
    nh: true,
    sl: false,
  });

  // Sub-tab 2: Fornecedores state
  const [supplierSearch, setSupplierSearch] = useState('');
  const [supplierStatusFilter, setSupplierStatusFilter] = useState<'Todos' | SupplierRecord['fiscalStatus']>('Todos');
  const [newSupplierOpen, setNewSupplierOpen] = useState(false);
  const [supName, setSupName] = useState('');
  const [supCnpj, setSupCnpj] = useState('');
  const [supCity, setSupCity] = useState('Novo Hamburgo / RS');
  const [supSegment, setSupSegment] = useState<Exclude<CategoryType, 'Todas'>>('Saúde');
  const [supFiscal, setSupFiscal] = useState<SupplierRecord['fiscalStatus']>('Regular');
  const [supContact, setSupContact] = useState('');
  const [supEmail, setSupEmail] = useState('');

  // Sub-tab 3: Catálogo state
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState<CategoryType>('Todas');
  const [newItemOpen, setNewItemOpen] = useState(false);
  const [itemCode, setItemCode] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemCat, setItemCat] = useState<Exclude<CategoryType, 'Todas'>>('Saúde');
  const [itemUnit, setItemUnit] = useState('Unidade');
  const [itemPrice, setItemPrice] = useState('');

  // Sub-tab 4: Usuários state
  const [userSearch, setUserSearch] = useState('');
  const [userCityFilter, setUserCityFilter] = useState('Todos');

  const canManage = role === 'consorcio' || role === 'administrador';

  const filteredMunicipalities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    return municipalities.filter((m) => {
      if (regionFilter !== 'Todas' && m.region !== regionFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.cnpj.toLowerCase().includes(q) ||
        m.managerName.toLowerCase().includes(q) ||
        m.departments.some(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            d.units.some((u) => u.toLowerCase().includes(q))
        )
      );
    });
  }, [municipalities, citySearch, regionFilter]);

  const filteredSuppliers = useMemo(() => {
    const q = supplierSearch.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (supplierStatusFilter !== 'Todos' && s.fiscalStatus !== supplierStatusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.cnpj.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.segment.toLowerCase().includes(q)
      );
    });
  }, [suppliers, supplierSearch, supplierStatusFilter]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return catalogItems.filter((item) => {
      if (catalogCategoryFilter !== 'Todas' && item.category !== catalogCategoryFilter) return false;
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.unit.toLowerCase().includes(q)
      );
    });
  }, [catalogItems, catalogSearch, catalogCategoryFilter]);

  const userMunicipalities = useMemo(
    () => Array.from(new Set(systemUsers.map((u) => u.municipality))),
    [systemUsers]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return systemUsers.filter((u) => {
      if (userCityFilter !== 'Todos' && u.municipality !== userCityFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.municipality.toLowerCase().includes(q) ||
        u.roleLabel.toLowerCase().includes(q)
      );
    });
  }, [systemUsers, userSearch, userCityFilter]);

  const twoFactorStats = useMemo(() => {
    const enabled = systemUsers.filter((u) => u.twoFactorEnabled).length;
    return {
      enabled,
      total: systemUsers.length,
      pct: systemUsers.length > 0 ? Math.round((enabled / systemUsers.length) * 100) : 0,
    };
  }, [systemUsers]);

  const toggleCityExpand = (id: string) => {
    setExpandedCityIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSubmitSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim() || !supCnpj.trim()) return;
    onAddSupplier({
      name: supName.trim(),
      cnpj: supCnpj.trim(),
      city: supCity.trim() || 'Novo Hamburgo / RS',
      segment: supSegment,
      fiscalStatus: supFiscal,
      contactName: supContact.trim() || 'Representante Comercial',
      contactEmail: supEmail.trim() || 'licitacoes@fornecedor.com.br',
    });
    setSupName('');
    setSupCnpj('');
    setSupContact('');
    setSupEmail('');
    setNewSupplierOpen(false);
  };

  const handleSubmitCatalogItem = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(itemPrice.replace(',', '.'));
    if (!itemCode.trim() || !itemDesc.trim() || Number.isNaN(numericPrice) || numericPrice <= 0) return;
    onAddCatalogItem({
      code: itemCode.trim().toUpperCase(),
      description: itemDesc.trim(),
      category: itemCat,
      unit: itemUnit,
      referencePrice: numericPrice,
      status: 'Ativo',
    });
    setItemCode('');
    setItemDesc('');
    setItemPrice('');
    setNewItemOpen(false);
  };

  const tabs: Array<{ id: CadastroSubTab; label: string; count: number; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'municipios', label: 'Municípios Consorciados', count: municipalities.length, icon: Building2 },
    { id: 'fornecedores', label: 'Fornecedores', count: suppliers.length, icon: Truck },
    { id: 'catalogo', label: 'Catálogo de Itens e Unidades', count: catalogItems.length, icon: Layers },
    { id: 'usuarios', label: 'Usuários e Permissões', count: systemUsers.length, icon: Users },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 hc:text-yellow-300">
            Base Estruturante · Governança Regional
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 hc:text-white">
            Cadastros Institucionais
          </h1>
          <p className="text-sm text-slate-600 mt-1 hc:text-slate-200">
            Entes consorciados com secretarias vinculadas, fornecedores habilitados, catálogo padronizado e matriz de acessos.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeTab === 'fornecedores' && canManage && (
            <button
              type="button"
              onClick={() => setNewSupplierOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#C8102E] hover:bg-[#A60D26] text-white transition-colors hc:bg-yellow-400 hc:text-black"
            >
              <Plus className="w-4 h-4" />
              Novo Fornecedor
            </button>
          )}
          {activeTab === 'catalogo' && canManage && (
            <button
              type="button"
              onClick={() => setNewItemOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#C8102E] hover:bg-[#A60D26] text-white transition-colors hc:bg-yellow-400 hc:text-black"
            >
              <Plus className="w-4 h-4" />
              Novo Item no Catálogo
            </button>
          )}
        </div>
      </div>

      {/* Sub-tabs Navigation */}
      <div className="border-b border-slate-200 hc:border-white overflow-x-auto">
        <nav className="flex gap-1 min-w-max" aria-label="Sub-abas de Cadastros">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#C8102E] text-slate-900 font-semibold hc:border-yellow-400 hc:text-yellow-300'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300 hc:text-slate-300 hc:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                <span className="font-mono tabular-nums text-xs text-slate-400 hc:text-slate-300">
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* SUB-TAB 1: MUNICÍPIOS CONSORCIADOS */}
      {activeTab === 'municipios' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hc:bg-zinc-950 hc:border-white">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                placeholder="Buscar município, CNPJ, secretaria ou unidade..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 hc:bg-black hc:border-white hc:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['Todas', 'Vale do Sinos', 'Vale Germânico'] as const).map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                    regionFilter === reg
                      ? 'bg-[#18181B] text-white border-[#18181B] hc:bg-yellow-400 hc:text-black hc:border-yellow-400'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hc:bg-black hc:text-white hc:border-white'
                  }`}
                >
                  {reg}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-md overflow-hidden hc:bg-zinc-950 hc:border-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hc:bg-black hc:border-white hc:text-yellow-300">
                    <th className="py-3 px-4 w-10"></th>
                    <th className="py-3 px-4">Município / CNPJ</th>
                    <th className="py-3 px-4">Região</th>
                    <th className="py-3 px-4">Gestor Responsável</th>
                    <th className="py-3 px-4 text-right">Secretarias</th>
                    <th className="py-3 px-4 text-right">Atas Ativas</th>
                    <th className="py-3 px-4 text-right">Execução SRP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm hc:divide-slate-700">
                  {filteredMunicipalities.map((city) => {
                    const isOpen = !!expandedCityIds[city.id];
                    const execPct = Math.round((city.executedTotal / city.quotaTotal) * 100);
                    return (
                      <React.Fragment key={city.id}>
                        <tr
                          onClick={() => toggleCityExpand(city.id)}
                          className="cursor-pointer hover:bg-slate-50/80 transition-colors hc:hover:bg-zinc-900"
                        >
                          <td className="py-3.5 px-4 text-slate-400 hc:text-yellow-300">
                            <button
                              type="button"
                              aria-label={isOpen ? `Recolher secretarias de ${city.name}` : `Expandir secretarias de ${city.name}`}
                              className="p-0.5 rounded hover:bg-slate-200/70 hc:hover:bg-zinc-800"
                            >
                              {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-slate-900 hc:text-white">{city.name}</p>
                            <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5 hc:text-slate-300">
                              CNPJ {city.cnpj} · Pop. {city.population.toLocaleString('pt-BR')} hab.
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-700 hc:text-slate-200">
                            {city.region}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="text-slate-800 font-medium text-xs sm:text-sm hc:text-white">
                              {city.managerName}
                            </p>
                            <p className="text-xs text-slate-500 hc:text-slate-300">{city.managerEmail}</p>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 hc:text-white">
                            {city.departments.length}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 hc:text-white">
                            {city.activeAtas}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <p className="font-mono tabular-nums font-semibold text-slate-900 hc:text-yellow-300">
                              {formatCurrency(city.executedTotal)}
                            </p>
                            <p className="text-[11px] font-mono tabular-nums text-slate-500 hc:text-slate-300">
                              {execPct}% de {formatCurrency(city.quotaTotal)}
                            </p>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr className="bg-slate-50/70 hc:bg-black">
                            <td colSpan={7} className="px-6 py-4 border-t border-slate-200/80 hc:border-slate-700">
                              <div className="flex items-center justify-between mb-3">
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 hc:text-yellow-300">
                                  Secretarias e Unidades Vinculadas — {city.name}
                                </p>
                                <span className="text-xs text-slate-500 hc:text-slate-300">
                                  {city.departments.length} secretaria(s) cadastrada(s) para emissão de AF
                                </span>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                {city.departments.map((dept) => (
                                  <div
                                    key={dept.id}
                                    className="bg-white border border-slate-200 rounded-md p-3.5 hc:bg-zinc-950 hc:border-white"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <p className="text-xs font-semibold text-slate-900 leading-snug hc:text-white">
                                        {dept.name}
                                      </p>
                                      <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0 hc:text-yellow-300">
                                        {dept.costCenter}
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-600 mt-1 hc:text-slate-300">
                                      Resp.: {dept.responsible}
                                    </p>
                                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 hc:border-slate-800">
                                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 hc:text-slate-400">
                                        Unidades Receptoras
                                      </p>
                                      <ul className="space-y-1 text-xs text-slate-700 hc:text-slate-200">
                                        {dept.units.map((unit) => (
                                          <li key={unit} className="flex items-center gap-1.5">
                                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0 hc:bg-yellow-400" />
                                            <span>{unit}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: FORNECEDORES */}
      {activeTab === 'fornecedores' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hc:bg-zinc-950 hc:border-white">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={supplierSearch}
                onChange={(e) => setSupplierSearch(e.target.value)}
                placeholder="Buscar razão social, CNPJ, cidade ou segmento..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 hc:bg-black hc:border-white hc:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['Todos', 'Regular', 'Certidão a vencer', 'Pendente'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSupplierStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                    supplierStatusFilter === status
                      ? 'bg-[#18181B] text-white border-[#18181B] hc:bg-yellow-400 hc:text-black hc:border-yellow-400'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hc:bg-black hc:text-white hc:border-white'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-md overflow-hidden hc:bg-zinc-950 hc:border-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hc:bg-black hc:border-white hc:text-yellow-300">
                    <th className="py-3 px-4">Razão Social / Contato</th>
                    <th className="py-3 px-4">CNPJ</th>
                    <th className="py-3 px-4">Município / Segmento</th>
                    <th className="py-3 px-4 text-right">Atas Ativas</th>
                    <th className="py-3 px-4 text-right">Volume Registrado</th>
                    <th className="py-3 px-4 text-right">SLA Entrega</th>
                    <th className="py-3 px-4">Situação Fiscal (SICAF/CND)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm hc:divide-slate-700">
                  {filteredSuppliers.map((sup) => (
                    <tr key={sup.id} className="hover:bg-slate-50/80 hc:hover:bg-zinc-900">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900 hc:text-white">{sup.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5 hc:text-slate-300">
                          {sup.contactName} · {sup.contactEmail}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap hc:text-white">
                        {sup.cnpj}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-medium text-slate-800 hc:text-white">{sup.city}</p>
                        <p className="text-xs text-slate-500 hc:text-slate-300">{sup.segment}</p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800 hc:text-white">
                        {sup.activeAtas}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 hc:text-yellow-300">
                        {formatCurrency(sup.totalContracted)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700 hc:text-white">
                        {sup.onTimeRate.toFixed(1)}%
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {sup.fiscalStatus === 'Regular' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hc:text-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Regular
                          </span>
                        )}
                        {sup.fiscalStatus === 'Certidão a vencer' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hc:text-yellow-300">
                            <Clock className="w-3.5 h-3.5" />
                            Certidão a vencer
                          </span>
                        )}
                        {sup.fiscalStatus === 'Pendente' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8102E] hc:text-red-400">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Pendente
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredSuppliers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-sm text-slate-500 hc:text-slate-300">
                        Nenhum fornecedor encontrado com os filtros selecionados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: CATÁLOGO DE ITENS E UNIDADES DE MEDIDA */}
      {activeTab === 'catalogo' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hc:bg-zinc-950 hc:border-white">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Buscar código CATMAT/CPVALES, descrição ou unidade..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 hc:bg-black hc:border-white hc:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['Todas', 'Saúde', 'Infraestrutura', 'Educação', 'Tecnologia', 'Frota e Energia'] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCatalogCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                      catalogCategoryFilter === cat
                        ? 'bg-[#18181B] text-white border-[#18181B] hc:bg-yellow-400 hc:text-black hc:border-yellow-400'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hc:bg-black hc:text-white hc:border-white'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-md overflow-hidden hc:bg-zinc-950 hc:border-white">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between hc:border-white">
              <h2 className="text-sm font-semibold text-slate-900 hc:text-white">
                Catálogo Padronizado de Itens do Consórcio
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500 hc:text-yellow-300">
                {filteredCatalog.length} itens exibidos
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hc:bg-black hc:border-white hc:text-yellow-300">
                    <th className="py-3 px-4">Código</th>
                    <th className="py-3 px-4">Especificação Padronizada</th>
                    <th className="py-3 px-4">Categoria</th>
                    <th className="py-3 px-4">Unidade</th>
                    <th className="py-3 px-4 text-right">Preço Referência</th>
                    <th className="py-3 px-4">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm hc:divide-slate-700">
                  {filteredCatalog.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 hc:hover:bg-zinc-900">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap hc:text-yellow-300">
                        {item.code}
                      </td>
                      <td className="py-3 px-4 text-slate-800 hc:text-white">{item.description}</td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap hc:text-slate-300">
                        {item.category}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap hc:text-white">
                        {item.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap hc:text-white">
                        {formatUnitCurrency(item.referencePrice)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {item.status === 'Ativo' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hc:text-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Ativo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hc:text-yellow-300">
                            <Clock className="w-3.5 h-3.5" />
                            Em revisão
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Unidades de Medida */}
          <div className="bg-white border border-slate-200 rounded-md overflow-hidden hc:bg-zinc-950 hc:border-white">
            <div className="px-4 py-3 border-b border-slate-200 hc:border-white">
              <h2 className="text-sm font-semibold text-slate-900 hc:text-white">
                Tabela de Unidades de Medida (Padrão PNCP / LicitaCon)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hc:bg-black hc:border-white hc:text-yellow-300">
                    <th className="py-2.5 px-4 w-28">Sigla</th>
                    <th className="py-2.5 px-4">Denominação</th>
                    <th className="py-2.5 px-4">Aplicação Principal no Consórcio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm hc:divide-slate-700">
                  {MEASUREMENT_UNITS.map((u) => (
                    <tr key={u.code} className="hover:bg-slate-50/70 hc:hover:bg-zinc-900">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-xs font-semibold text-slate-900 hc:text-yellow-300">
                        {u.code}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-800 hc:text-white">{u.name}</td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 hc:text-slate-300">{u.usage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: USUÁRIOS E PERMISSÕES POR MUNICÍPIO */}
      {activeTab === 'usuarios' && (
        <div className="space-y-6">
          {/* 2FA Summary & Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hc:bg-zinc-950 hc:border-white">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Buscar usuário, e-mail ou perfil..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 hc:bg-black hc:border-white hc:text-white"
                />
              </div>

              <select
                value={userCityFilter}
                onChange={(e) => setUserCityFilter(e.target.value)}
                aria-label="Filtrar usuários por município"
                className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-800 hc:bg-black hc:border-white hc:text-white"
              >
                <option value="Todos">Todos os entes / municípios</option>
                {userMunicipalities.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3 text-xs border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-200 hc:border-slate-700">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 hc:text-emerald-300" />
              <span className="text-slate-700 hc:text-white">
                Adesão à Verificação em 2 Etapas (2FA):{' '}
                <strong className="font-mono tabular-nums text-slate-900 hc:text-yellow-300">
                  {twoFactorStats.enabled}/{twoFactorStats.total} ({twoFactorStats.pct}%)
                </strong>
              </span>
            </div>
          </div>

          {/* Users Table */}
          <div className="bg-white border border-slate-200 rounded-md overflow-hidden hc:bg-zinc-950 hc:border-white">
            <div className="px-4 py-3 border-b border-slate-200 hc:border-white">
              <h2 className="text-sm font-semibold text-slate-900 hc:text-white">
                Usuários Credenciados por Município e Órgão
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hc:bg-black hc:border-white hc:text-yellow-300">
                    <th className="py-3 px-4">Servidor / E-mail</th>
                    <th className="py-3 px-4">Município / Ente</th>
                    <th className="py-3 px-4">Perfil de Acesso</th>
                    <th className="py-3 px-4">Último Acesso</th>
                    <th className="py-3 px-4">Autenticação 2FA</th>
                    {canManage && <th className="py-3 px-4 text-right">Governança</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm hc:divide-slate-700">
                  {filteredUsers.map((usr) => (
                    <tr key={usr.id} className="hover:bg-slate-50/80 hc:hover:bg-zinc-900">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900 hc:text-white">{usr.name}</p>
                        <p className="text-xs text-slate-500 hc:text-slate-300">{usr.email}</p>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-700 hc:text-white">
                        {usr.municipality}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 hc:text-slate-200">
                        {usr.roleLabel}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap hc:text-slate-300">
                        {usr.lastAccess}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {usr.twoFactorEnabled ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hc:text-emerald-300">
                            <ShieldCheck className="w-4 h-4" />
                            2FA Ativo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8102E] hc:text-red-400">
                            <ShieldAlert className="w-4 h-4" />
                            2FA Pendente
                          </span>
                        )}
                      </td>
                      {canManage && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onToggleUser2FA(usr.id)}
                            className="px-2.5 py-1.5 rounded text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors hc:border-white hc:text-yellow-300 hc:hover:bg-zinc-800"
                          >
                            {usr.twoFactorEnabled ? 'Redefinir 2FA' : 'Exigir 2FA'}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Permissions Matrix */}
          <div className="bg-white border border-slate-200 rounded-md overflow-hidden hc:bg-zinc-950 hc:border-white">
            <div className="px-4 py-3 border-b border-slate-200 hc:border-white">
              <h2 className="text-sm font-semibold text-slate-900 hc:text-white">
                Matriz Simplificada de Permissões por Perfil (RBAC)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 hc:text-slate-300">
                Política de segregação de funções conforme controles internos do Consórcio e LGPD.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hc:bg-black hc:border-white hc:text-yellow-300">
                    <th className="py-3 px-4">Módulo / Funcionalidade</th>
                    <th className="py-3 px-4">Consórcio</th>
                    <th className="py-3 px-4">Município</th>
                    <th className="py-3 px-4">Fornecedor</th>
                    <th className="py-3 px-4">Administrador</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs hc:divide-slate-700">
                  {PERMISSION_MATRIX.map((row) => (
                    <tr key={row.module} className="hover:bg-slate-50/70 hc:hover:bg-zinc-900">
                      <td className="py-3 px-4 font-semibold text-slate-900 hc:text-white">{row.module}</td>
                      <td className="py-3 px-4 text-slate-700 hc:text-slate-200">{row.consorcio}</td>
                      <td
                        className={`py-3 px-4 ${
                          row.municipio === 'Sem acesso'
                            ? 'text-slate-400 hc:text-slate-500'
                            : 'text-slate-700 hc:text-slate-200'
                        }`}
                      >
                        {row.municipio}
                      </td>
                      <td
                        className={`py-3 px-4 ${
                          row.fornecedor === 'Sem acesso'
                            ? 'text-slate-400 hc:text-slate-500'
                            : 'text-slate-700 hc:text-slate-200'
                        }`}
                      >
                        {row.fornecedor}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 hc:text-yellow-300">
                        {row.administrador}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NOVO FORNECEDOR */}
      {newSupplierOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-new-supplier-title"
        >
          <div className="bg-white border border-slate-200 rounded-md w-full max-w-lg shadow-xl hc:bg-zinc-950 hc:border-white">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between hc:border-white">
              <h3 id="modal-new-supplier-title" className="text-base font-bold text-slate-900 hc:text-white">
                Cadastrar Novo Fornecedor
              </h3>
              <button
                type="button"
                onClick={() => setNewSupplierOpen(false)}
                className="text-slate-400 hover:text-slate-700 hc:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitSupplier} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 hc:text-slate-200">
                  Razão Social *
                </label>
                <input
                  type="text"
                  required
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  placeholder="Ex.: Sinos Med Comércio de Insumos Ltda."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 hc:text-slate-200">
                    CNPJ *
                  </label>
                  <input
                    type="text"
                    required
                    value={supCnpj}
                    onChange={(e) => setSupCnpj(e.target.value)}
                    placeholder="00.000.000/0001-00"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 hc:text-slate-200">
                    Município / UF
                  </label>
                  <input
                    type="text"
                    value={supCity}
                    onChange={(e) => setSupCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 hc:text-slate-200">
                    Segmento Principal
                  </label>
                  <select
                    value={supSegment}
                    onChange={(e) => setSupSegment(e.target.value as Exclude<CategoryType, 'Todas'>)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
                  >
                    <option value="Saúde">Saúde</option>
                    <option value="Infraestrutura">Infraestrutura</option>
                    <option value="Educação">Educação</option>
                    <option value="Tecnologia">Tecnologia</option>
                    <option value="Frota e Energia">Frota e Energia</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 hc:text-slate-200">
                    Situação Fiscal (SICAF)
                  </label>
                  <select
                    value={supFiscal}
                    onChange={(e) => setSupFiscal(e.target.value as SupplierRecord['fiscalStatus'])}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
                  >
                    <option value="Regular">Regular</option>
                    <option value="Certidão a vencer">Certidão a vencer</option>
                    <option value="Pendente">Pendente</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 hc:text-slate-200">
                    Responsável Comercial
                  </label>
                  <input
                    type="text"
                    value={supContact}
                    onChange={(e) => setSupContact(e.target.value)}
                    placeholder="Nome do preposto"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 hc:text-slate-200">
                    E-mail Institucional
                  </label>
                  <input
                    type="email"
                    value={supEmail}
                    onChange={(e) => setSupEmail(e.target.value)}
                    placeholder="licitacoes@empresa.com.br"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 hc:border-slate-700">
                <button
                  type="button"
                  onClick={() => setNewSupplierOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 hc:border-white hc:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-[#C8102E] hover:bg-[#A60D26] text-white hc:bg-yellow-400 hc:text-black"
                >
                  Salvar Fornecedor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVO ITEM NO CATÁLOGO */}
      {newItemOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-new-item-title"
        >
          <div className="bg-white border border-slate-200 rounded-md w-full max-w-lg shadow-xl hc:bg-zinc-950 hc:border-white">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between hc:border-white">
              <h3 id="modal-new-item-title" className="text-base font-bold text-slate-900 hc:text-white">
                Incluir Item no Catálogo Padronizado
              </h3>
              <button
                type="button"
                onClick={() => setNewItemOpen(false)}
                className="text-slate-400 hover:text-slate-700 hc:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitCatalogItem} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 hc:text-slate-200">
                    Código do Item *
                  </label>
                  <input
                    type="text"
                    required
                    value={itemCode}
                    onChange={(e) => setItemCode(e.target.value)}
                    placeholder="Ex.: MED-215"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 hc:text-slate-200">
                    Categoria *
                  </label>
                  <select
                    value={itemCat}
                    onChange={(e) => setItemCat(e.target.value as Exclude<CategoryType, 'Todas'>)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
                  >
                    <option value="Saúde">Saúde</option>
                    <option value="Infraestrutura">Infraestrutura</option>
                    <option value="Educação">Educação</option>
                    <option value="Tecnologia">Tecnologia</option>
                    <option value="Frota e Energia">Frota e Energia</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 hc:text-slate-200">
                  Especificação Técnica *
                </label>
                <input
                  type="text"
                  required
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  placeholder="Descrição padronizada para pregões do Consórcio"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 hc:text-slate-200">
                    Unidade de Medida *
                  </label>
                  <select
                    value={itemUnit}
                    onChange={(e) => setItemUnit(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
                  >
                    {MEASUREMENT_UNITS.map((u) => (
                      <option key={u.code} value={u.name}>
                        {u.code} — {u.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 hc:text-slate-200">
                    Preço de Referência (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="0,00"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md bg-white text-slate-900 hc:bg-black hc:border-white hc:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 hc:border-slate-700">
                <button
                  type="button"
                  onClick={() => setNewItemOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 hc:border-white hc:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-[#C8102E] hover:bg-[#A60D26] text-white hc:bg-yellow-400 hc:text-black"
                >
                  Adicionar ao Catálogo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
