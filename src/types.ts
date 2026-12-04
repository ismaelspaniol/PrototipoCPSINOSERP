export type UserRole = 'consorcio' | 'municipio' | 'fornecedor' | 'administrador';

export type NavSection =
  | 'dashboard'
  | 'atas'
  | 'saldos'
  | 'reservas'
  | 'adesoes'
  | 'cadastros'
  | 'relatorios'
  | 'entregas'
  | 'auditoria';

export type FontScale = 'sm' | 'base' | 'lg' | 'xl';

export type CategoryType =
  | 'Todas'
  | 'Saúde'
  | 'Infraestrutura'
  | 'Educação'
  | 'Tecnologia'
  | 'Frota e Energia';

export type AtaStatus = 'Vigente' | 'A Vencer' | 'Encerrada' | 'Cancelada';

export interface RoleProfile {
  role: UserRole;
  label: string;
  shortLabel: string;
  userName: string;
  userTitle: string;
  organization: string;
  email: string;
  municipalityId?: string;
  supplierId?: string;
  permissionsSummary: string[];
  allowedSections: NavSection[];
}

export interface AtaAttachment {
  id: string;
  name: string;
  type: 'Ata Assinada' | 'Edital' | 'Termo de Homologação' | 'Planilha de Preços' | 'Termo Aditivo';
  size: string;
  uploadedAt: string;
  documentSummary: string;
}

export interface AtaItem {
  id: string;
  lot: string;
  code: string;
  description: string;
  unit: string;
  unitPrice: number;
  totalQty: number;
  consumedQty: number;
}

export interface AtaTimelineEvent {
  id: string;
  date: string;
  type: 'Publicação' | 'Aditivo' | 'Prorrogação' | 'Reequilíbrio' | 'Remanejamento' | 'Cancelamento';
  title: string;
  description: string;
  legalBasis: string;
  author: string;
}

export interface MunicipalityBalance {
  municipalityId: string;
  municipalityName: string;
  region: 'Vale do Sinos' | 'Vale Germânico';
  registeredQty: number;
  consumedQty: number;
}

export interface AtaRecord {
  id: string;
  number: string;
  processNumber: string;
  pregao: string;
  pncpCode: string;
  object: string;
  category: Exclude<CategoryType, 'Todas'>;
  supplierId: string;
  supplierName: string;
  supplierCnpj: string;
  secondarySuppliers?: Array<{ name: string; cnpj: string; lot: string }>;
  startDate: string;
  endDate: string;
  daysToExpire: number;
  totalValue: number;
  executedValue: number;
  status: AtaStatus;
  municipalitiesCount: number;
  participatingMunicipalities: string[];
  eligibleForExtension: boolean;
  unitLabel: string;
  items: AtaItem[];
  attachments: AtaAttachment[];
  timeline: AtaTimelineEvent[];
  municipalityBalances: MunicipalityBalance[];
}

export interface BalanceTransferLog {
  id: string;
  timestamp: string;
  ataId: string;
  ataNumber: string;
  fromMunicipality: string;
  toMunicipality: string;
  quantity: number;
  unitLabel: string;
  justification: string;
  author: string;
}

export interface ReservationRecord {
  id: string;
  protocol: string;
  afNumber?: string;
  empenhoNumber?: string;
  ataId: string;
  ataNumber: string;
  ataObject: string;
  itemId: string;
  itemCode: string;
  itemDescription: string;
  unit: string;
  unitPrice: number;
  quantity: number;
  municipalityId: string;
  municipalityName: string;
  supplierId: string;
  supplierName: string;
  requestedAt: string;
  approvedAt?: string;
  value: number;
  itemsSummary: string;
  status: 'Pendente' | 'Aprovada' | 'Rejeitada' | 'Cancelada' | 'Empenhada' | 'Entregue';
  requesterName: string;
  notes: string;
  deliveryDeadline?: string;
  deliveryAddress?: string;
  balanceDeducted: boolean;
}

export interface AdherenceRequest {
  id: string;
  protocol: string;
  externalEntityName: string;
  externalEntityCnpj: string;
  externalCityUf: string;
  requesterName: string;
  ataId: string;
  ataNumber: string;
  itemId: string;
  itemCode: string;
  itemDescription: string;
  unit: string;
  unitPrice: number;
  itemRegisteredQty: number;
  requestedQty: number;
  requestedAt: string;
  status: 'Em análise' | 'Aprovada' | 'Indeferida';
  justification: string;
}

export interface MunicipalityDepartment {
  id: string;
  name: string;
  responsible: string;
  units: string[];
  costCenter: string;
}

export interface MunicipalityConsumption {
  id: string;
  name: string;
  cnpj: string;
  region: 'Vale do Sinos' | 'Vale Germânico';
  population: number;
  managerName: string;
  managerEmail: string;
  activeAtas: number;
  quotaTotal: number;
  executedTotal: number;
  byCategory: Record<Exclude<CategoryType, 'Todas'>, number>;
  departments: MunicipalityDepartment[];
}

export interface CatalogItemRecord {
  id: string;
  code: string;
  description: string;
  category: Exclude<CategoryType, 'Todas'>;
  unit: string;
  referencePrice: number;
  status: 'Ativo' | 'Em revisão';
}

export interface SystemUserRecord {
  id: string;
  name: string;
  email: string;
  municipality: string;
  role: UserRole;
  roleLabel: string;
  twoFactorEnabled: boolean;
  lastAccess: string;
  status: 'Ativo' | 'Inativo';
}

export interface SupplierRecord {
  id: string;
  name: string;
  cnpj: string;
  city: string;
  segment: Exclude<CategoryType, 'Todas'>;
  activeAtas: number;
  totalContracted: number;
  fiscalStatus: 'Regular' | 'Certidão a vencer' | 'Pendente';
  contactName: string;
  contactEmail: string;
  onTimeRate: number;
}

export interface NotificationItem {
  id: string;
  type: 'vencimento' | 'saldo' | 'reserva' | 'sistema';
  severity: 'critico' | 'alerta' | 'info';
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  targetSection: NavSection;
  targetId?: string;
  roles: UserRole[];
}

export type AuditActionType =
  | 'Alterou ata'
  | 'Aprovou reserva'
  | 'Rejeitou / Cancelou reserva'
  | 'Remanejou saldo'
  | 'Adesão (Carona)'
  | 'Importou / Criou ata'
  | 'Cadastro / Governança';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  municipality: string;
  actionType: AuditActionType;
  action: string;
  resource: string;
  beforeSummary: string;
  afterSummary: string;
  ipMasked: string;
  lgpdBasis: string;
}
