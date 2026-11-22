import '../../../shared/utils/format.dart';
import '../../categories/model/category.dart';
import '../model/transaction.dart';

/// A transaction with its display values ready to render.
class TransactionView {
  const TransactionView({
    required this.transaction,
    required this.title,
    required this.subtitle,
    required this.amountLabel,
    required this.kind,
    required this.isRecurring,
  });

  final Transaction transaction;
  final String title;
  final String subtitle;
  final String amountLabel;
  final CategoryKind kind;

  /// Added automatically by a recurring item.
  final bool isRecurring;
}

/// "Axia · 25.501 L · full · 330 km" for a fuel transaction.
String fuelLabel(FuelInfo fuel) => [
      fuel.vehicleName,
      '${formatNumber(fuel.liters)} L',
      if (fuel.isFull) 'full',
      if (fuel.tripKm != null) '${formatNumber(fuel.tripKm!)} km',
    ].join(' · ');

/// "Myvi · 45210 km" for Car Maintenance (the km only when typed in).
String maintenanceLabel(MaintenanceInfo m) =>
    [m.vehicleName, if (m.odometerKm != null) '${formatNumber(m.odometerKm!)} km'].join(' · ');

/// "Deposit · ASNB" / "Withdrawal · ASNB"; "" for an unlinked deposit.
String savingLabel(SavingInfo saving) {
  if (saving.isWithdrawal) return 'Withdrawal · ${saving.accountName ?? '—'}';
  return saving.accountName == null ? '' : 'Deposit · ${saving.accountName}';
}

TransactionView toTransactionView(Transaction t) => TransactionView(
      transaction: t,
      title: t.description,
      subtitle: [
        '${t.categoryName ?? 'Uncategorised'} • ${formatDate(t.date)}',
        if (t.fuel != null) fuelLabel(t.fuel!),
        if (t.maintenance != null) maintenanceLabel(t.maintenance!),
        if (t.saving != null && savingLabel(t.saving!).isNotEmpty) savingLabel(t.saving!),
      ].join('\n'),
      // Income and money taken back out of savings add to the balance;
      // expenses and savings take from it.
      amountLabel: '${t.isIncome || t.isWithdrawal ? '+' : '-'} ${formatCurrency(t.amount)}',
      kind: t.kind,
      isRecurring: t.recurringId != null,
    );
