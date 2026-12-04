import React, { useEffect, useMemo, useState } from 'react';
import {
  AdherenceRequest,
  AtaRecord,
  AtaTimelineEvent,
  AuditActionType,
  AuditLogEntry,
  BalanceTransferLog,
  CatalogItemRecord,
  FontScale,
  NavSection,
  NotificationItem,
  ReservationRecord,
  SupplierRecord,
  SystemUserRecord,
  UserRole,
} from './types';
import {
  INITIAL_ADHERENCES,
  INITIAL_ATAS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CATALOG_ITEMS,
  INITIAL_MUNICIPALITIES,
  INITIAL_NOTIFICATIONS,
  INITIAL_RESERVATIONS,
  INITIAL_SUPPLIERS,
  INITIAL_SYSTEM_USERS,
  INITIAL_TRANSFER_LOGS,
  ROLE_PROFILES,
} from './data/mockData';
import { UtilityBar } from './components/UtilityBar';
import { InstitutionalModals } from './components/InstitutionalModals';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { DashboardView } from './components/DashboardView';
import { AtasView } from './components/AtasView';
import { AtaDetailTab } from './components/AtaDetailView';
import { BalanceControlView } from './components/BalanceControlView';
import { ReallocateBalanceModal } from './components/ReallocateBalanceModal';
import { ReservationsView } from './components/ReservationsView';
import { AdesoesView } from './components/AdesoesView';
import { CadastrosView } from './components/CadastrosView';
import { RelatoriosView } from './components/RelatoriosView';
import { AuditLogsView } from './components/AuditLogsView';

const FONT_SCALE_ORDER: FontScale[] = ['sm', 'base', 'lg', 'xl'];
const FONT_SCALE_PX: Record<FontScale, string> = {
  sm: '14px',
  base: '16px',
  lg: '18px',
  xl: '20px',
};

export default function App() {
  // Accessibility state (functional across login and app)
  const [fontScale, setFontScale] = useState<FontScale>('base');
  const [highContrast, setHighContrast] = useState<boolean>(false);

  // Institutional modals (Portal da Transparência / LGPD)
  const [institutionalModal, setInstitutionalModal] = useState<
    'transparency' | 'lgpd' | null
  >(null);

  // Auth & Role simulation state
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [role, setRole] = useState<UserRole>('consorcio');
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Interactive domain state
  const [atas, setAtas] = useState<AtaRecord[]>(INITIAL_ATAS);
  const [reservations, setReservations] =
    useState<ReservationRecord[]>(INITIAL_RESERVATIONS);
  const [adherences, setAdherences] =
    useState<AdherenceRequest[]>(INITIAL_ADHERENCES);
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [transferLogs, setTransferLogs] =
    useState<BalanceTransferLog[]>(INITIAL_TRANSFER_LOGS);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>(INITIAL_SUPPLIERS);
  const [catalogItems, setCatalogItems] =
    useState<CatalogItemRecord[]>(INITIAL_CATALOG_ITEMS);
  const [systemUsers, setSystemUsers] =
    useState<SystemUserRecord[]>(INITIAL_SYSTEM_USERS);

  // Detail & creation modal pointers
  const [selectedAtaId, setSelectedAtaId] = useState<string | null>(null);
  const [ataDetailTab, setAtaDetailTab] = useState<AtaDetailTab>('dados');
  const [reallocateTarget, setReallocateTarget] = useState<{
    ataId: string;
    fromMunicipalityId?: string;
  } | null>(null);
  const [newReservationModalOpen, setNewReservationModalOpen] =
    useState<boolean>(false);
  const [preselectedAtaId, setPreselectedAtaId] = useState<string | null>(null);

  // Subtle confirmation banner for live state actions
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Sync font scale to root element
  useEffect(() => {
    document.documentElement.style.fontSize = FONT_SCALE_PX[fontScale];
  }, [fontScale]);

  // Sync high contrast class to root element
  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', highContrast);
  }, [highContrast]);

  // Auto-dismiss feedback toast
  useEffect(() => {
    if (!feedbackToast) return;
    const t = window.setTimeout(() => setFeedbackToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [feedbackToast]);

  const roleProfile = ROLE_PROFILES[role];

  // Role-filtered notifications
  const roleNotifications = useMemo(
    () => notifications.filter((n) => n.roles.includes(role)),
    [notifications, role]
  );

  const pendingReservationsCount = useMemo(() => {
    return reservations.filter((r) => {
      if (r.status !== 'Pendente') return false;
      if (role === 'municipio' && roleProfile.municipalityId) {
        return r.municipalityId === roleProfile.municipalityId;
      }
      if (role === 'fornecedor' && roleProfile.supplierId) {
        return r.supplierId === roleProfile.supplierId;
      }
      return true;
    }).length;
  }, [reservations, role, roleProfile]);

  const pendingAdherencesCount = useMemo(
    () => adherences.filter((a) => a.status === 'Em análise').length,
    [adherences]
  );

  const expiringAtasCount = useMemo(
    () =>
      atas.filter(
        (a) =>
          (a.status === 'Vigente' || a.status === 'A Vencer') &&
          a.daysToExpire > 0 &&
          a.daysToExpire <= 30
      ).length,
    [atas]
  );

  // Accessibility handlers
  const handleIncreaseFont = () => {
    const idx = FONT_SCALE_ORDER.indexOf(fontScale);
    if (idx < FONT_SCALE_ORDER.length - 1) {
      setFontScale(FONT_SCALE_ORDER[idx + 1]);
    }
  };

  const handleDecreaseFont = () => {
    const idx = FONT_SCALE_ORDER.indexOf(fontScale);
    if (idx > 0) {
      setFontScale(FONT_SCALE_ORDER[idx - 1]);
    }
  };

  const handleResetFont = () => setFontScale('base');

  const formatNowTimestamp = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `04/12/2026 ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  };

  const appendAudit = (
    actionType: AuditActionType,
    action: string,
    resource: string,
    municipality: string,
    beforeSummary: string,
    afterSummary: string
  ) => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const timestamp = `04/12/2026 ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(
      now.getSeconds()
    )}`;
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        timestamp,
        actor: roleProfile.userName,
        role: roleProfile.shortLabel,
        municipality,
        actionType,
        action,
        resource,
        beforeSummary,
        afterSummary,
        ipMasked: '189.10.***.204',
        lgpdBasis: 'Art. 7º, III — Execução de políticas públicas',
      },
      ...prev,
    ]);
  };

  // Atomically adjust consumed quantity on an Ata's item and municipality balance
  const adjustAtaConsumption = (
    ataId: string,
    itemId: string,
    municipalityId: string,
    deltaQty: number,
    deltaValue: number
  ) => {
    setAtas((prev) =>
      prev.map((ata) => {
        if (ata.id !== ataId) return ata;
        return {
          ...ata,
          executedValue: Math.max(0, Math.min(ata.totalValue, ata.executedValue + deltaValue)),
          items: ata.items.map((item) =>
            item.id === itemId
              ? {
                  ...item,
                  consumedQty: Math.max(
                    0,
                    Math.min(item.totalQty, item.consumedQty + deltaQty)
                  ),
                }
              : item
          ),
          municipalityBalances: ata.municipalityBalances.map((b) =>
            b.municipalityId === municipalityId
              ? {
                  ...b,
                  consumedQty: Math.max(
                    0,
                    Math.min(b.registeredQty, b.consumedQty + deltaQty)
                  ),
                }
              : b
          ),
        };
      })
    );
  };

  // Switch simulated role and guarantee active section is permitted
  const handleChangeRole = (nextRole: UserRole) => {
    setRole(nextRole);
    const allowed = ROLE_PROFILES[nextRole].allowedSections;
    if (!allowed.includes(activeSection)) {
      setActiveSection('dashboard');
    }
    setFeedbackToast(
      `Perfil alterado para ${ROLE_PROFILES[nextRole].label}. Menus e permissões atualizados.`
    );
  };

  const handleNavigate = (section: NavSection, targetId?: string) => {
    const allowed = roleProfile.allowedSections;
    const resolvedSection = allowed.includes(section) ? section : 'dashboard';
    setActiveSection(resolvedSection);
    if (resolvedSection === 'atas' && targetId) {
      setSelectedAtaId(targetId);
      setAtaDetailTab('dados');
    } else if (resolvedSection !== 'atas') {
      setSelectedAtaId(null);
    }
  };

  const handleClickNotification = (notif: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    handleNavigate(notif.targetSection, notif.targetId);
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) =>
      prev.map((n) => (n.roles.includes(role) ? { ...n, read: true } : n))
    );
  };

  // Create new Ata (manual or PNCP import)
  const handleCreateAta = (newAta: AtaRecord, source: 'manual' | 'pncp') => {
    setAtas((prev) => [newAta, ...prev]);
    setSelectedAtaId(newAta.id);
    setAtaDetailTab('dados');
    appendAudit(
      'Importou / Criou ata',
      source === 'pncp'
        ? `Importou contratação do PNCP (${newAta.pncpCode})`
        : `Cadastrou nova ata ${newAta.number}`,
      newAta.number,
      'CPVALES (Consórcio)',
      'Registro inexistente na base SRP',
      `${newAta.number} ativa (${newAta.status}) · Valor total ${newAta.totalValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}`
    );
    setFeedbackToast(
      source === 'pncp'
        ? `Ata ${newAta.number} importada do PNCP e preenchida automaticamente.`
        : `Ata ${newAta.number} cadastrada com sucesso no sistema SRP.`
    );
  };

  // Register Aditivo / Prorrogação / Reequilíbrio / Cancelamento
  const handleAddTimelineEvent = (
    ataId: string,
    event: Omit<AtaTimelineEvent, 'id'>,
    updates?: { newStatus?: AtaRecord['status']; newEndDate?: string; addDays?: number }
  ) => {
    const target = atas.find((a) => a.id === ataId);
    if (!target) return;

    setAtas((prev) =>
      prev.map((a) => {
        if (a.id !== ataId) return a;
        return {
          ...a,
          status: updates?.newStatus ?? a.status,
          endDate: updates?.newEndDate ?? a.endDate,
          daysToExpire:
            updates?.newStatus === 'Cancelada'
              ? 0
              : updates?.addDays
                ? a.daysToExpire + updates.addDays
                : a.daysToExpire,
          timeline: [{ ...event, id: `tl-${Date.now()}` }, ...a.timeline],
        };
      })
    );

    appendAudit(
      'Alterou ata',
      `Registrou ${event.type}: ${event.title}`,
      target.number,
      'CPVALES (Consórcio)',
      `Status: ${target.status} · Vigência até ${target.endDate}`,
      `Status: ${updates?.newStatus ?? target.status} · Vigência até ${updates?.newEndDate ?? target.endDate}`
    );
    setFeedbackToast(`${event.type} registrado(a) na linha do tempo da ${target.number}.`);
  };

  // Reallocate balance between municipalities in real time
  const handleConfirmBalanceTransfer = (payload: {
    ataId: string;
    fromMunicipalityId: string;
    toMunicipalityId: string;
    quantity: number;
    justification: string;
  }) => {
    const targetAta = atas.find((a) => a.id === payload.ataId);
    if (!targetAta) return;

    const fromCity = targetAta.municipalityBalances.find(
      (b) => b.municipalityId === payload.fromMunicipalityId
    );
    const toCity = targetAta.municipalityBalances.find(
      (b) => b.municipalityId === payload.toMunicipalityId
    );
    if (!fromCity || !toCity) return;

    setAtas((prev) =>
      prev.map((ata) => {
        if (ata.id !== payload.ataId) return ata;
        return {
          ...ata,
          municipalityBalances: ata.municipalityBalances.map((b) => {
            if (b.municipalityId === payload.fromMunicipalityId) {
              return { ...b, registeredQty: b.registeredQty - payload.quantity };
            }
            if (b.municipalityId === payload.toMunicipalityId) {
              return { ...b, registeredQty: b.registeredQty + payload.quantity };
            }
            return b;
          }),
          timeline: [
            {
              id: `tl-trf-${Date.now()}`,
              date: '04/12/2026',
              type: 'Remanejamento',
              title: `Remanejamento de ${payload.quantity.toLocaleString('pt-BR')} ${ata.unitLabel} (${fromCity.municipalityName} → ${toCity.municipalityName})`,
              description: payload.justification,
              legalBasis: 'Decreto Federal nº 11.462/2023, Art. 30',
              author: roleProfile.userName,
            },
            ...ata.timeline,
          ],
        };
      })
    );

    setTransferLogs((prev) => [
      {
        id: `trf-${Date.now()}`,
        timestamp: formatNowTimestamp(),
        ataId: targetAta.id,
        ataNumber: targetAta.number,
        fromMunicipality: fromCity.municipalityName,
        toMunicipality: toCity.municipalityName,
        quantity: payload.quantity,
        unitLabel: targetAta.unitLabel,
        justification: payload.justification,
        author: roleProfile.userName,
      },
      ...prev,
    ]);

    const fromBefore = fromCity.registeredQty - fromCity.consumedQty;
    const toBefore = toCity.registeredQty - toCity.consumedQty;
    appendAudit(
      'Remanejou saldo',
      `Remanejou ${payload.quantity.toLocaleString('pt-BR')} ${targetAta.unitLabel} de ${fromCity.municipalityName} para ${toCity.municipalityName}`,
      targetAta.number,
      `${fromCity.municipalityName} → ${toCity.municipalityName}`,
      `${fromCity.municipalityName}: ${fromBefore.toLocaleString('pt-BR')} disp. | ${toCity.municipalityName}: ${toBefore.toLocaleString('pt-BR')} disp.`,
      `${fromCity.municipalityName}: ${(fromBefore - payload.quantity).toLocaleString('pt-BR')} disp. | ${toCity.municipalityName}: ${(toBefore + payload.quantity).toLocaleString('pt-BR')} disp.`
    );
    setFeedbackToast(
      `Remanejamento concluído: ${payload.quantity.toLocaleString('pt-BR')} ${targetAta.unitLabel} transferidos de ${fromCity.municipalityName} para ${toCity.municipalityName}.`
    );
  };

  // RESERVATIONS & AF WORKFLOW (with automatic balance sync)
  const handleApproveReservation = (id: string) => {
    const target = reservations.find((r) => r.id === id);
    if (!target) return;
    const afNumber = `AF 2026/${String(185 + reservations.length).padStart(4, '0')}`;
    const nowStr = formatNowTimestamp();

    setReservations((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status: 'Aprovada', afNumber, approvedAt: nowStr }
          : r
      )
    );
    appendAudit(
      'Aprovou reserva',
      `Aprovou reserva ${target.protocol} e gerou ${afNumber}`,
      target.ataNumber,
      target.municipalityName,
      `${target.protocol}: Status Pendente · Sem AF emitida`,
      `${target.protocol}: Status Aprovada · ${afNumber} emitida (${target.quantity.toLocaleString('pt-BR')} ${target.unit})`
    );
    setFeedbackToast(
      `Reserva ${target.protocol} aprovada! ${afNumber} liberada no botão "Emitir / Visualizar AF".`
    );
  };

  const handleRejectReservation = (id: string) => {
    const target = reservations.find((r) => r.id === id);
    if (!target) return;

    if (target.balanceDeducted) {
      adjustAtaConsumption(
        target.ataId,
        target.itemId,
        target.municipalityId,
        -target.quantity,
        -target.value
      );
    }

    setReservations((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: 'Rejeitada', balanceDeducted: false } : r
      )
    );
    appendAudit(
      'Rejeitou / Cancelou reserva',
      `Rejeitou reserva ${target.protocol} e devolveu ${target.quantity.toLocaleString('pt-BR')} ${target.unit} ao saldo`,
      target.ataNumber,
      target.municipalityName,
      `${target.protocol}: Status ${target.status} · Quantitativo bloqueado`,
      `${target.protocol}: Status Rejeitada · +${target.quantity.toLocaleString('pt-BR')} ${target.unit} devolvidos ao saldo`
    );
    setFeedbackToast(
      `Reserva ${target.protocol} rejeitada. Saldo de ${target.quantity.toLocaleString('pt-BR')} ${target.unit} devolvido automaticamente para ${target.municipalityName}.`
    );
  };

  const handleCancelReturnBalance = (id: string) => {
    const target = reservations.find((r) => r.id === id);
    if (!target) return;

    if (target.balanceDeducted) {
      adjustAtaConsumption(
        target.ataId,
        target.itemId,
        target.municipalityId,
        -target.quantity,
        -target.value
      );
    }

    setReservations((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: 'Cancelada', balanceDeducted: false } : r
      )
    );
    appendAudit(
      'Rejeitou / Cancelou reserva',
      `Cancelou ${target.protocol} e devolveu ${target.quantity.toLocaleString('pt-BR')} ${target.unit} ao saldo`,
      target.ataNumber,
      target.municipalityName,
      `${target.protocol}: Status ${target.status} · Quantitativo comprometido`,
      `${target.protocol}: Status Cancelada · +${target.quantity.toLocaleString('pt-BR')} ${target.unit} restituídos ao saldo`
    );
    setFeedbackToast(
      `Reserva ${target.protocol} cancelada. Quantitativo de ${target.quantity.toLocaleString('pt-BR')} ${target.unit} restituído ao saldo de ${target.municipalityName}.`
    );
  };

  const handleMarkEmpenhada = (id: string) => {
    const target = reservations.find((r) => r.id === id);
    if (!target) return;
    const ne = `NE 2026/${Math.floor(8900 + Math.random() * 900)}`;
    setReservations((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: 'Empenhada', empenhoNumber: ne } : r
      )
    );
    appendAudit(
      'Aprovou reserva',
      `Registrou Nota de Empenho ${ne} para ${target.protocol}`,
      target.ataNumber,
      target.municipalityName,
      `${target.protocol}: Status ${target.status} · Sem NE vinculada`,
      `${target.protocol}: Status Empenhada · ${ne}`
    );
    setFeedbackToast(`Nota de Empenho ${ne} vinculada ao protocolo ${target.protocol}.`);
  };

  const handleMarkEntregue = (id: string) => {
    const target = reservations.find((r) => r.id === id);
    if (!target) return;
    setReservations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'Entregue' } : r))
    );
    appendAudit(
      'Aprovou reserva',
      `Confirmou entrega da ordem ${target.afNumber ?? target.protocol}`,
      target.ataNumber,
      target.municipalityName,
      `${target.protocol}: Status ${target.status} · Aguardando entrega`,
      `${target.protocol}: Status Entregue · Recebimento confirmado`
    );
    setFeedbackToast(`Entrega confirmada para ${target.municipalityName} (${target.protocol}).`);
  };

  const handleCreateReservation = (payload: {
    ataId: string;
    itemId: string;
    quantity: number;
    empenhoNumber: string;
    deliveryAddress: string;
    notes: string;
  }) => {
    const ata = atas.find((a) => a.id === payload.ataId) ?? atas[0];
    const item = ata.items.find((i) => i.id === payload.itemId) ?? ata.items[0];
    const protocol = `RES-2026-${Math.floor(420 + Math.random() * 500)}`;
    const value = payload.quantity * item.unitPrice;
    const municipalityId = 'nh';
    const municipalityName = 'Novo Hamburgo';

    // Immediately reserve/deduct balance in React state
    adjustAtaConsumption(ata.id, item.id, municipalityId, payload.quantity, value);

    const newRec: ReservationRecord = {
      id: `res-${Date.now()}`,
      protocol,
      empenhoNumber: payload.empenhoNumber,
      ataId: ata.id,
      ataNumber: ata.number,
      ataObject: ata.object,
      itemId: item.id,
      itemCode: item.code,
      itemDescription: item.description,
      unit: item.unit,
      unitPrice: item.unitPrice,
      quantity: payload.quantity,
      municipalityId,
      municipalityName,
      supplierId: ata.supplierId,
      supplierName: ata.supplierName,
      requestedAt: formatNowTimestamp(),
      value,
      itemsSummary: `${payload.quantity.toLocaleString('pt-BR')} ${item.unit} ${item.description} (${item.code})`,
      status: 'Pendente',
      requesterName: roleProfile.userName,
      notes: payload.notes,
      deliveryDeadline: '28/12/2026',
      deliveryAddress: payload.deliveryAddress,
      balanceDeducted: true,
    };

    setReservations((prev) => [newRec, ...prev]);
    setNotifications((prev) => [
      {
        id: `not-${Date.now()}`,
        type: 'reserva',
        severity: 'alerta',
        title: `Nova reserva protocolada — ${municipalityName}`,
        description: `Protocolo ${protocol} (${payload.quantity.toLocaleString('pt-BR')} ${item.unit} na ${ata.number}) aguarda aprovação do Consórcio.`,
        timestamp: 'Agora mesmo',
        read: false,
        targetSection: 'reservas',
        targetId: newRec.id,
        roles: ['consorcio', 'administrador', 'municipio'],
      },
      ...prev,
    ]);
    appendAudit(
      'Aprovou reserva',
      `Protocolou solicitação de reserva ${protocol} (${payload.quantity.toLocaleString('pt-BR')} ${item.unit})`,
      ata.number,
      municipalityName,
      `Sem protocolo · Quantitativo livre no item ${item.code}`,
      `${protocol}: Pendente · ${payload.quantity.toLocaleString('pt-BR')} ${item.unit} bloqueados para análise`
    );
    setActiveSection('reservas');
    setFeedbackToast(
      `Reserva ${protocol} protocolada! Saldo de ${payload.quantity.toLocaleString('pt-BR')} ${item.unit} reservado automaticamente.`
    );
  };

  // ADESÕES (CARONA) WORKFLOW
  const handleCreateAdherence = (
    payload: Omit<AdherenceRequest, 'id' | 'protocol' | 'requestedAt'>
  ) => {
    const protocol = `CAR-2026-${String(99 + adherences.length).padStart(4, '0')}`;
    const newAdh: AdherenceRequest = {
      ...payload,
      id: `adh-${Date.now()}`,
      protocol,
      requestedAt: '04/12/2026',
    };
    setAdherences((prev) => [newAdh, ...prev]);
    const pct = Math.round((payload.requestedQty / payload.itemRegisteredQty) * 100);
    appendAudit(
      'Adesão (Carona)',
      `Protocolou adesão (carona) ${protocol} — ${payload.externalEntityName}`,
      `${payload.ataNumber} (${payload.itemCode})`,
      payload.externalCityUf,
      `Sem pedido protocolado para ${payload.externalEntityName}`,
      `${protocol}: Em análise · ${payload.requestedQty.toLocaleString('pt-BR')} ${payload.unit} (${pct}% do item — dentro do teto de 50%)`
    );
    setFeedbackToast(
      `Pedido de adesão ${protocol} de ${payload.externalEntityName} protocolado dentro dos limites da Lei 14.133/2021.`
    );
  };

  const handleUpdateAdherenceStatus = (
    id: string,
    status: 'Aprovada' | 'Indeferida'
  ) => {
    const target = adherences.find((a) => a.id === id);
    if (!target) return;
    setAdherences((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );
    appendAudit(
      'Adesão (Carona)',
      `${status === 'Aprovada' ? 'Aprovou' : 'Indeferiu'} adesão ${target.protocol} (${target.externalEntityName})`,
      target.ataNumber,
      target.externalCityUf,
      `${target.protocol}: Status ${target.status}`,
      `${target.protocol}: Status ${status} · ${target.requestedQty.toLocaleString('pt-BR')} ${target.unit}`
    );
    setFeedbackToast(
      `Pedido de adesão ${target.protocol} (${target.externalEntityName}) atualizado para "${status}".`
    );
  };

  // CADASTROS WORKFLOW (Fornecedores, Catálogo, 2FA)
  const handleAddSupplier = (
    payload: Omit<SupplierRecord, 'id' | 'activeAtas' | 'totalContracted' | 'onTimeRate'>
  ) => {
    const newSup: SupplierRecord = {
      ...payload,
      id: `sup-${Date.now()}`,
      activeAtas: 0,
      totalContracted: 0,
      onTimeRate: 100,
    };
    setSuppliers((prev) => [newSup, ...prev]);
    appendAudit(
      'Cadastro / Governança',
      `Cadastrou fornecedor ${newSup.name}`,
      `CNPJ ${newSup.cnpj}`,
      'CPVALES (Consórcio)',
      'Fornecedor não cadastrado na base regional',
      `${newSup.name} (${newSup.segment}) · Situação Fiscal: ${newSup.fiscalStatus}`
    );
    setFeedbackToast(`Fornecedor ${newSup.name} cadastrado com sucesso.`);
  };

  const handleAddCatalogItem = (payload: Omit<CatalogItemRecord, 'id'>) => {
    const newItem: CatalogItemRecord = {
      ...payload,
      id: `cat-${Date.now()}`,
    };
    setCatalogItems((prev) => [newItem, ...prev]);
    appendAudit(
      'Cadastro / Governança',
      `Incluiu item ${newItem.code} no Catálogo Padronizado`,
      newItem.code,
      'CPVALES (Consórcio)',
      'Item ausente no catálogo padronizado',
      `${newItem.code} — ${newItem.description} (${newItem.unit} · Ref. R$ ${newItem.referencePrice.toFixed(2)})`
    );
    setFeedbackToast(`Item ${newItem.code} adicionado ao catálogo do Consórcio.`);
  };

  const handleToggleUser2FA = (userId: string) => {
    const target = systemUsers.find((u) => u.id === userId);
    if (!target) return;
    const next2FA = !target.twoFactorEnabled;
    setSystemUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, twoFactorEnabled: next2FA } : u))
    );
    appendAudit(
      'Cadastro / Governança',
      `${next2FA ? 'Ativou obrigatoriedade de 2FA' : 'Solicitou redefinição de 2FA'} para ${target.name}`,
      target.email,
      target.municipality,
      `2FA: ${target.twoFactorEnabled ? 'Ativo' : 'Pendente'}`,
      `2FA: ${next2FA ? 'Ativo (Obrigatório)' : 'Pendente de recadastramento'}`
    );
    setFeedbackToast(
      `Política de 2FA atualizada para ${target.name} (${next2FA ? '2FA Ativo' : 'Redefinição solicitada'}).`
    );
  };

  const handleExportReportSuccess = (message: string, format: 'PDF' | 'Excel') => {
    appendAudit(
      'Cadastro / Governança',
      `Exportou relatório consolidado de consumo e saldos (${format})`,
      `Relatório SRP (${format})`,
      roleProfile.municipalityId ? roleProfile.organization : 'CPVALES (Consórcio)',
      'Consulta gerencial em tela',
      `Arquivo ${format} gerado para prestação de contas`
    );
    setFeedbackToast(message);
  };

  const reallocateAta = reallocateTarget
    ? atas.find((a) => a.id === reallocateTarget.ataId) ?? null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 hc:bg-black hc:text-white">
      {/* Always-present top Accessibility Bar + 3px Regional Tricolor Stripe */}
      <UtilityBar
        fontScale={fontScale}
        onIncreaseFont={handleIncreaseFont}
        onDecreaseFont={handleDecreaseFont}
        onResetFont={handleResetFont}
        highContrast={highContrast}
        onToggleHighContrast={() => setHighContrast((prev) => !prev)}
        onOpenTransparency={() => setInstitutionalModal('transparency')}
        onOpenLgpd={() => setInstitutionalModal('lgpd')}
      />

      {!isAuthenticated ? (
        <LoginScreen
          onLoginSuccess={() => {
            setIsAuthenticated(true);
            setActiveSection('dashboard');
          }}
          onOpenLgpd={() => setInstitutionalModal('lgpd')}
          onOpenTransparency={() => setInstitutionalModal('transparency')}
        />
      ) : (
        <div className="flex-1 flex min-h-0">
          {/* Dark Institutional Sidebar */}
          <Sidebar
            activeSection={activeSection}
            onSelectSection={(sec) => {
              setActiveSection(sec);
              setSelectedAtaId(null);
            }}
            roleProfile={roleProfile}
            role={role}
            pendingReservationsCount={pendingReservationsCount}
            pendingAdherencesCount={pendingAdherencesCount}
            expiringAtasCount={expiringAtasCount}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
            onLogout={() => {
              setIsAuthenticated(false);
              setMobileMenuOpen(false);
            }}
          />

          {/* Main Workspace Area */}
          <div className="flex-1 flex flex-col min-w-0">
            <TopHeader
              activeSection={activeSection}
              role={role}
              roleProfile={roleProfile}
              onChangeRole={handleChangeRole}
              notifications={roleNotifications}
              onMarkAllRead={handleMarkAllRead}
              onClickNotification={handleClickNotification}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
            />

            {/* Main Scrollable Content */}
            <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
              {/* Live Action Feedback Toast */}
              {feedbackToast && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mb-5 px-4 py-3 rounded-md bg-white border border-slate-300 text-xs sm:text-sm font-medium text-slate-800 flex items-center justify-between gap-4 shadow-xs hc:bg-zinc-950 hc:border-yellow-400 hc:text-yellow-300"
                >
                  <span>{feedbackToast}</span>
                  <button
                    type="button"
                    onClick={() => setFeedbackToast(null)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 hc:text-white"
                  >
                    Fechar
                  </button>
                </div>
              )}

              {activeSection === 'dashboard' && (
                <DashboardView
                  role={role}
                  roleProfile={roleProfile}
                  atas={atas}
                  reservations={reservations}
                  municipalities={INITIAL_MUNICIPALITIES}
                  notifications={roleNotifications}
                  onNavigate={handleNavigate}
                  onOpenNewReservation={() => {
                    setPreselectedAtaId(null);
                    setActiveSection('reservas');
                    setNewReservationModalOpen(true);
                  }}
                />
              )}

              {activeSection === 'atas' && (
                <AtasView
                  role={role}
                  roleProfile={roleProfile}
                  atas={atas}
                  selectedAtaId={selectedAtaId}
                  initialDetailTab={ataDetailTab}
                  onSelectAta={(id, tab) => {
                    setSelectedAtaId(id);
                    setAtaDetailTab(tab ?? 'dados');
                  }}
                  onCreateAta={handleCreateAta}
                  onAddTimelineEvent={handleAddTimelineEvent}
                  onOpenReallocate={(ataId, fromMunicipalityId) =>
                    setReallocateTarget({ ataId, fromMunicipalityId })
                  }
                  onRequestReservationForAta={(ataId) => {
                    setPreselectedAtaId(ataId);
                    setActiveSection('reservas');
                    setNewReservationModalOpen(true);
                  }}
                  onFeedback={setFeedbackToast}
                />
              )}

              {activeSection === 'saldos' && (
                <BalanceControlView
                  role={role}
                  roleProfile={roleProfile}
                  atas={atas}
                  transferLogs={transferLogs}
                  onOpenReallocate={(ataId, fromMunicipalityId) =>
                    setReallocateTarget({ ataId, fromMunicipalityId })
                  }
                  onOpenAtaSaldos={(ataId) => {
                    setSelectedAtaId(ataId);
                    setAtaDetailTab('saldos');
                    setActiveSection('atas');
                  }}
                />
              )}

              {(activeSection === 'reservas' || activeSection === 'entregas') && (
                <ReservationsView
                  role={role}
                  roleProfile={roleProfile}
                  atas={atas}
                  reservations={reservations}
                  onApproveReservation={handleApproveReservation}
                  onRejectReservation={handleRejectReservation}
                  onCancelReturnBalance={handleCancelReturnBalance}
                  onMarkEmpenhada={handleMarkEmpenhada}
                  onMarkEntregue={handleMarkEntregue}
                  newReservationModalOpen={newReservationModalOpen}
                  preselectedAtaId={preselectedAtaId}
                  onOpenNewReservation={(ataId) => {
                    if (ataId) setPreselectedAtaId(ataId);
                    setNewReservationModalOpen(true);
                  }}
                  onCloseNewReservation={() => setNewReservationModalOpen(false)}
                  onCreateReservation={handleCreateReservation}
                  onFeedback={setFeedbackToast}
                />
              )}

              {activeSection === 'adesoes' && (
                <AdesoesView
                  role={role}
                  atas={atas}
                  adherences={adherences}
                  onCreateAdherence={handleCreateAdherence}
                  onUpdateAdherenceStatus={handleUpdateAdherenceStatus}
                />
              )}

              {activeSection === 'cadastros' && (
                <CadastrosView
                  role={role}
                  municipalities={INITIAL_MUNICIPALITIES}
                  suppliers={suppliers}
                  catalogItems={catalogItems}
                  systemUsers={systemUsers}
                  onAddSupplier={handleAddSupplier}
                  onAddCatalogItem={handleAddCatalogItem}
                  onToggleUser2FA={handleToggleUser2FA}
                />
              )}

              {activeSection === 'relatorios' && (
                <RelatoriosView
                  role={role}
                  roleProfile={roleProfile}
                  atas={atas}
                  municipalities={INITIAL_MUNICIPALITIES}
                  suppliers={suppliers}
                  onOpenAta={(ataId) => {
                    setSelectedAtaId(ataId);
                    setAtaDetailTab('dados');
                    setActiveSection('atas');
                  }}
                  onExportSuccess={handleExportReportSuccess}
                />
              )}

              {activeSection === 'auditoria' && (
                <AuditLogsView logs={auditLogs} onFeedback={setFeedbackToast} />
              )}
            </main>
          </div>
        </div>
      )}

      {/* Global Reallocate Balance Modal (shared by Ata Detail and Controle de Saldos) */}
      <ReallocateBalanceModal
        ata={reallocateAta}
        initialFromMunicipalityId={reallocateTarget?.fromMunicipalityId}
        onClose={() => setReallocateTarget(null)}
        onConfirm={handleConfirmBalanceTransfer}
      />

      {/* Institutional Modals (Portal da Transparência & LGPD) */}
      <InstitutionalModals
        openModal={institutionalModal}
        onClose={() => setInstitutionalModal(null)}
        atas={atas}
      />
    </div>
  );
}
