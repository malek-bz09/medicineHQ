'use client';

import { useLocale } from 'next-intl';
import React, { useMemo, useState } from 'react';
import {
  CreditCardIcon,
  DownloadSimpleIcon,
  TrendUpIcon,
  WalletIcon,
} from '@phosphor-icons/react';
import { Alert, Badge, Button, Card, Input, Select } from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import {
  requestCreatorPayout,
  type CreatorRevenueSummary,
  type RevenueTransaction,
} from '@/lib/api';

const STRINGS = {
  fr: {
    title: 'Revenus & Virements',
    subtitle: 'Consultez vos encaissements mensuels, le détail des ventes et demandez vos virements bancaires.',
    grossTotal: 'Revenu brut cumulé',
    euro: '€',
    orders: 'Commandes',
    teacherNet: 'Net enseignant (85 %)',
    thisMonth: 'Ce mois-ci',
    availableBalance: 'Solde disponible',
    requestPayout: 'Demander un virement',
    inValidation: 'En validation',
    averageDelay: 'Délai moyen',
    delay48h: '48h',
    monthlyTitle: 'Évolution mensuelle des revenus',
    monthlySubtitle: 'Répartition cours, formations et manuels (6 derniers mois)',
    legendCourses: 'Cours',
    legendTrainings: 'Formations',
    legendBooks: 'Livres',
    payoutHistory: 'Historique des virements',
    payoutHistorySubtitle: 'Versements bancaires demandés depuis votre solde net.',
    recentSales: 'Détail des ventes récentes',
    recentSalesSubtitle: 'Suivi des inscriptions payantes, manuels et formations.',
    noTransaction: 'Aucune transaction enregistrée dans cette catégorie.',
    thDate: 'Date',
    thContent: 'Contenu',
    thCategory: 'Catégorie',
    thLearner: 'Apprenant',
    thGross: 'Brut',
    thNet: 'Net (85 %)',
    thStatus: 'Statut',
    currentBalance: 'Solde disponible actuel :',
    euroDot: '€.',
    cancel: 'Annuler',
    confirmPayout: 'Confirmer le virement',
  },
  ar: {
    title: 'المداخيل والتحويلات',
    subtitle: 'اطّلع على مداخيلك الشهرية وتفاصيل المبيعات واطلب تحويلاتك البنكية.',
    grossTotal: 'إجمالي الدخل الخام',
    euro: '€',
    orders: 'الطلبات',
    teacherNet: 'صافي الأستاذ (85 %)',
    thisMonth: 'هذا الشهر',
    availableBalance: 'الرصيد المتاح',
    requestPayout: 'طلب تحويل',
    inValidation: 'قيد المصادقة',
    averageDelay: 'متوسط المدة',
    delay48h: '48 ساعة',
    monthlyTitle: 'التطور الشهري للمداخيل',
    monthlySubtitle: 'توزيع الدروس والتكوينات والكتيّبات (آخر 6 أشهر)',
    legendCourses: 'الدروس',
    legendTrainings: 'التكوينات',
    legendBooks: 'الكتب',
    payoutHistory: 'سجل التحويلات',
    payoutHistorySubtitle: 'التحويلات البنكية المطلوبة من رصيدك الصافي.',
    recentSales: 'تفاصيل المبيعات الأخيرة',
    recentSalesSubtitle: 'متابعة التسجيلات المدفوعة والكتيّبات والتكوينات.',
    noTransaction: 'لا توجد معاملة مسجّلة في هذه الفئة.',
    thDate: 'التاريخ',
    thContent: 'المحتوى',
    thCategory: 'الفئة',
    thLearner: 'المتعلّم',
    thGross: 'الخام',
    thNet: 'الصافي (85 %)',
    thStatus: 'الحالة',
    currentBalance: 'الرصيد المتاح حاليًا:',
    euroDot: '€.',
    cancel: 'إلغاء',
    confirmPayout: 'تأكيد التحويل',
  },
} as const;

function useUi() {
  return STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
}

export interface CreatorRevenueSectionProps {
  revenue: CreatorRevenueSummary;
  onRevenueRefresh: () => Promise<void>;
}

const ITEM_TYPE_LABEL: Record<RevenueTransaction['itemType'], string> = {
  course: 'Cours',
  book: 'Livre / Manuel',
  practical: 'Formation pratique',
  professional: 'Formation pro / DPC',
};

export const CreatorRevenueSection: React.FC<CreatorRevenueSectionProps> = ({
  revenue,
  onRevenueRefresh,
}) => {
  const ui = useUi();
  const [typeFilter, setTypeFilter] = useState<'all' | RevenueTransaction['itemType']>('all');
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState(
    String(Math.min(1000, Math.max(0, revenue.availableBalance)))
  );
  const [payoutMethod, setPayoutMethod] = useState('Virement SEPA · FR76 •••• 4829');
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const maxMonthlyTotal = useMemo(
    () => Math.max(1, ...revenue.monthlySeries.map((pt) => pt.total)),
    [revenue.monthlySeries]
  );

  const filteredTransactions = useMemo(() => {
    if (typeFilter === 'all') return revenue.transactions;
    return revenue.transactions.filter((tx) => tx.itemType === typeFilter);
  }, [revenue.transactions, typeFilter]);

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayoutError(null);
    setFeedback(null);
    setPayoutLoading(true);
    try {
      const amount = Number(payoutAmount);
      const record = await requestCreatorPayout(amount, payoutMethod);
      await onRevenueRefresh();
      setPayoutOpen(false);
      setFeedback(
        `Demande de virement ${record.reference} de ${record.amount.toLocaleString('fr-FR')} € enregistrée.`
      );
    } catch (err) {
      setPayoutError(
        err instanceof Error ? err.message : 'Impossible d’enregistrer le virement.'
      );
    } finally {
      setPayoutLoading(false);
    }
  };

  return (
    <div className="relative z-10 flex flex-col gap-[var(--space-6)] pb-[var(--space-8)]">
      <div className="max-w-3xl md:pe-40">
        <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary leading-tight">
          {ui.title}
        </h1>
        <p className="mt-[var(--space-1)] text-sm sm:text-base text-ink-secondary">
          {ui.subtitle}
        </p>
      </div>

      {feedback && <Alert variant="success">{feedback}</Alert>}

      {/* 4 Financial KPIs — 2-Row Structured Cards + Tabular Monospace */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-[var(--space-4)]">
        <Card
          variant="glass-interactive"
          padding="md"
          className="flex flex-col justify-between gap-3"
        >
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-ink-muted">{ui.grossTotal}</span>
              <TrendUpIcon className="mt-2 h-5 w-5 text-brand-azure" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold font-[var(--font-mono)] tabular-nums text-brand-navy leading-none">
              {revenue.grossRevenue.toLocaleString('fr-FR')} {ui.euro}
            </p>
          </div>
          <div className="pt-2.5 border-t border-brand-navy/10 flex items-center justify-between gap-2 text-xs">
            <span className="text-ink-secondary">{ui.orders}</span>
            <span className="font-bold font-[var(--font-mono)] tabular-nums text-brand-navy">
              {revenue.salesCount}
            </span>
          </div>
        </Card>

        <Card
          variant="glass-interactive"
          padding="md"
          className="flex flex-col justify-between gap-3"
        >
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-ink-muted">
                {ui.teacherNet}
              </span>
              <WalletIcon className="mt-2 h-5 w-5 text-brand-azure" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold font-[var(--font-mono)] tabular-nums text-brand-navy leading-none">
              {revenue.netRevenue.toLocaleString('fr-FR')} {ui.euro}
            </p>
          </div>
          <div className="pt-2.5 border-t border-brand-navy/10 flex items-center justify-between gap-2 text-xs">
            <span className="text-ink-secondary">{ui.thisMonth}</span>
            <span className="font-bold font-[var(--font-mono)] tabular-nums text-brand-azure">
              {revenue.monthRevenue.toLocaleString('fr-FR')} {ui.euro}
            </span>
          </div>
        </Card>

        <Card
          variant="glass-elevated"
          padding="md"
          className="flex flex-col justify-between gap-3"
        >
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-ink-muted">{ui.availableBalance}</span>
              <CreditCardIcon className="mt-2 h-5 w-5 text-brand-azure" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold font-[var(--font-mono)] tabular-nums text-brand-azure leading-none">
              {revenue.availableBalance.toLocaleString('fr-FR')} {ui.euro}
            </p>
          </div>
          <div className="pt-2 border-t border-brand-navy/10 flex items-center justify-between gap-2">
            <Button
              variant="primary"
              size="sm"
              fullWidth
              className="!min-h-[34px] !px-3 text-xs shadow-sm"
              disabled={revenue.availableBalance <= 0}
              leftIcon={<DownloadSimpleIcon className="h-3.5 w-3.5" />}
              onClick={() => {
                setPayoutError(null);
                setPayoutAmount(String(revenue.availableBalance));
                setPayoutOpen(true);
              }}
            >
              {ui.requestPayout}
            </Button>
          </div>
        </Card>

        <Card
          variant="glass-interactive"
          padding="md"
          className="flex flex-col justify-between gap-3"
        >
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-ink-muted">{ui.inValidation}</span>
              <WalletIcon className="mt-2 h-5 w-5 text-ink-muted" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold font-[var(--font-mono)] tabular-nums text-ink-primary leading-none">
              {revenue.pendingBalance.toLocaleString('fr-FR')} {ui.euro}
            </p>
          </div>
          <div className="pt-2.5 border-t border-brand-navy/10 flex items-center justify-between gap-2 text-xs">
            <span className="text-ink-secondary">{ui.averageDelay}</span>
            <span className="font-semibold text-ink-primary">{ui.delay48h}</span>
          </div>
        </Card>
      </div>

      {/* Monthly Revenue Chart + Payouts Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-6)] items-start">
        <Card
          variant="glass"
          padding="md"
          className="lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-[var(--space-5)]">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">
                {ui.monthlyTitle}
              </h2>
              <p className="text-xs text-ink-muted">
                {ui.monthlySubtitle}
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-brand-navy" />
                {ui.legendCourses}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-brand-azure" />
                {ui.legendTrainings}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-brand-sky" />
                {ui.legendBooks}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-3 sm:gap-4 items-end h-[220px] pt-6">
            {revenue.monthlySeries.map((pt) => {
              const totalPct = Math.round((pt.total / maxMonthlyTotal) * 100);
              const coursesShare = Math.round((pt.coursesRevenue / Math.max(1, pt.total)) * 100);
              const trainingsShare = Math.round(
                (pt.trainingsRevenue / Math.max(1, pt.total)) * 100
              );
              const booksShare = Math.max(0, 100 - coursesShare - trainingsShare);

              return (
                <div key={pt.month} className="h-full flex flex-col items-center justify-end gap-2">
                  <span className="text-[11px] font-mono tabular-nums font-semibold text-brand-navy">
                    {pt.total.toLocaleString('fr-FR')} {ui.euro}
                  </span>
                  <div
                    className="w-full max-w-[46px] rounded-t-[var(--radius-xs)] overflow-hidden border border-brand-navy/10 bg-white/40 flex flex-col-reverse transition-all duration-300"
                    style={{ height: `${Math.max(14, totalPct * 0.72)}%` }}
                    title={`${pt.month} · Cours ${pt.coursesRevenue} € · Formations ${pt.trainingsRevenue} € · Livres ${pt.booksRevenue} €`}
                  >
                    <div
                      className="w-full bg-brand-navy"
                      style={{ height: `${coursesShare}%` }}
                    />
                    <div
                      className="w-full bg-brand-azure"
                      style={{ height: `${trainingsShare}%` }}
                    />
                    <div
                      className="w-full bg-brand-sky"
                      style={{ height: `${booksShare}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-ink-muted">{pt.month}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card
          variant="glass"
          padding="md"
          className="lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-ink-primary mb-1">
            {ui.payoutHistory}
          </h2>
          <p className="text-xs text-ink-muted mb-[var(--space-4)]">
            {ui.payoutHistorySubtitle}
          </p>

          <ul className="divide-y divide-brand-navy/10">
            {revenue.payouts.map((payout) => (
              <li
                key={payout.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold font-mono tabular-nums text-brand-navy">
                    {payout.amount.toLocaleString('fr-FR')} {ui.euro}
                  </p>
                  <p className="text-xs text-ink-secondary truncate">{payout.methodLabel}</p>
                  <p className="text-[11px] font-mono tabular-nums text-ink-muted">
                    {payout.requestedAt} · {payout.reference}
                  </p>
                </div>
                <Badge variant={payout.status === 'completed' ? 'success' : 'warning'}>
                  {payout.status === 'completed' ? 'Versé' : 'En cours'}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Detailed Sales Transactions Table */}
      <Card variant="glass" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-[var(--space-4)]">
          <div>
            <h2 className="text-lg font-bold text-ink-primary">{ui.recentSales}</h2>
            <p className="text-xs text-ink-muted">
              {ui.recentSalesSubtitle}
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[var(--radius-sm)] bg-white/40 border border-brand-navy/10">
            {(
              [
                { id: 'all', label: 'Tout' },
                { id: 'course', label: 'Cours' },
                { id: 'book', label: 'Livres' },
                { id: 'practical', label: 'Pratique' },
                { id: 'professional', label: 'Pro / DPC' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={[
                  'px-3 min-h-[32px] rounded-[var(--radius-xs)] text-xs font-semibold whitespace-nowrap origami-transition cursor-pointer',
                  typeFilter === tab.id
                    ? 'bg-brand-navy text-ink-inverse'
                    : 'text-ink-secondary hover:text-brand-navy',
                ].join(' ')}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-muted">
            {ui.noTransaction}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-brand-navy/10 text-xs font-semibold text-ink-muted">
                  <th className="py-2.5 pr-4">{ui.thDate}</th>
                  <th className="py-2.5 px-3">{ui.thContent}</th>
                  <th className="py-2.5 px-3">{ui.thCategory}</th>
                  <th className="py-2.5 px-3">{ui.thLearner}</th>
                  <th className="py-2.5 px-3 text-right">{ui.thGross}</th>
                  <th className="py-2.5 px-3 text-right">{ui.thNet}</th>
                  <th className="py-2.5 pl-3 text-right">{ui.thStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-navy/10 text-sm">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/30 transition-colors">
                    <td className="py-3 pr-4 text-xs font-mono tabular-nums text-ink-muted whitespace-nowrap">
                      {tx.date}
                    </td>
                    <td className="py-3 px-3 font-medium text-ink-primary">{tx.itemTitle}</td>
                    <td className="py-3 px-3 text-xs text-ink-secondary whitespace-nowrap">
                      {ITEM_TYPE_LABEL[tx.itemType]}
                    </td>
                    <td className="py-3 px-3 text-xs text-ink-secondary whitespace-nowrap">
                      {tx.buyerName}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-ink-secondary whitespace-nowrap">
                      {tx.grossAmount.toLocaleString('fr-FR')} {ui.euro}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-brand-navy whitespace-nowrap">
                      {tx.netAmount.toLocaleString('fr-FR')} {ui.euro}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <Badge variant={tx.status === 'paid' ? 'success' : 'warning'}>
                        {tx.status === 'paid' ? 'Validé' : 'En attente'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Request Payout Dialog */}
      <Dialog open={payoutOpen} onOpenChange={setPayoutOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{ui.requestPayout}</DialogTitle>
            <DialogDescription>
              {ui.currentBalance} {revenue.availableBalance.toLocaleString('fr-FR')} {ui.euroDot}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleRequestPayout(e)} className="flex flex-col gap-4">
            {payoutError && <Alert variant="danger">{payoutError}</Alert>}

            <Input
              label="Montant à transférer (€)"
              type="number"
              min={1}
              max={revenue.availableBalance}
              step="0.01"
              required
              value={payoutAmount}
              onChange={(e) => setPayoutAmount(e.target.value)}
            />

            <Select
              label="Compte bancaire destinataire"
              value={payoutMethod}
              onChange={(e) => setPayoutMethod(e.target.value)}
              options={[
                {
                  value: 'Virement SEPA · FR76 •••• 4829',
                  label: 'Virement SEPA · FR76 •••• 4829 (BNP Paribas)',
                },
                {
                  value: 'Virement SEPA · FR76 •••• 9104',
                  label: 'Virement SEPA · FR76 •••• 9104 (Compte Pro)',
                },
              ]}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
              <Button type="button" variant="outline" onClick={() => setPayoutOpen(false)}>
                {ui.cancel}
              </Button>
              <Button type="submit" variant="primary" isLoading={payoutLoading}>
                {ui.confirmPayout}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
