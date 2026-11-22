import '../../../shared/utils/format.dart';
import '../../categories/model/category.dart';
import '../../categories/utils/category_view.dart';
import '../../saving_accounts/model/saving_account.dart';
import '../../vehicles/model/vehicle.dart';
import '../model/transaction_filters.dart';

const periodLabels = {
  FilterPeriod.all: 'All time',
  FilterPeriod.thisMonth: 'This month',
  FilterPeriod.lastMonth: 'Last month',
  FilterPeriod.thisYear: 'This year',
  FilterPeriod.custom: 'Custom dates',
};

const sourceLabels = {
  FilterSource.any: 'Any way',
  FilterSource.recurring: 'By a recurring item',
  FilterSource.typed: 'Typed in',
};

/// One removable chip for an active filter.
class FilterChipView {
  const FilterChipView({required this.key, required this.label, required this.without, this.clearsSearch = false});

  final String key;
  final String label;

  /// The filters with this one removed.
  final TransactionFilters without;

  /// Removing it empties the search box.
  final bool clearsSearch;
}

/// `23 transactions · RM 1240.50 out · RM 4000.00 in` (zero parts left out).
String transactionSummaryLabel(TransactionSummary s) => [
      '${s.count} transaction${s.count == 1 ? '' : 's'}',
      if (s.expense != 0) '${formatCurrency(s.expense)} out',
      if (s.income != 0) '${formatCurrency(s.income)} in',
      if (s.saving != 0) '${formatCurrency(s.saving)} saved',
    ].join(' · ');

List<FilterChipView> filterChips(
  TransactionFilters f, {
  required List<Category> categories,
  required List<SavingAccount> accounts,
  required List<Vehicle> vehicles,
}) {
  String nameOf<T>(List<T> list, int id, int Function(T) idOf, String Function(T) nameOf, String fallback) {
    for (final item in list) {
      if (idOf(item) == id) return nameOf(item);
    }
    return fallback;
  }

  return [
    if (f.query.trim().isNotEmpty)
      FilterChipView(key: 'q', label: '"${f.query.trim()}"', without: f.copyWith(query: ''), clearsSearch: true),
    if (f.type != null)
      FilterChipView(key: 'type', label: categoryTypeLabel(f.type!), without: f.copyWith(type: () => null)),
    for (final id in f.categoryIds)
      FilterChipView(
        key: 'category-$id',
        label: nameOf(categories, id, (c) => c.id, (c) => c.name, 'Category'),
        without: f.copyWith(categoryIds: [for (final c in f.categoryIds) if (c != id) c]),
      ),
    if (f.period != FilterPeriod.all)
      FilterChipView(
        key: 'period',
        label: f.period == FilterPeriod.custom
            ? '${f.from == null ? '…' : formatDate(f.from!)} – ${f.to == null ? '…' : formatDate(f.to!)}'
            : periodLabels[f.period]!,
        without: f.copyWith(period: FilterPeriod.all, from: () => null, to: () => null),
      ),
    if (f.minAmount != null)
      FilterChipView(key: 'min', label: '≥ ${formatCurrency(f.minAmount!)}', without: f.copyWith(minAmount: () => null)),
    if (f.maxAmount != null)
      FilterChipView(key: 'max', label: '≤ ${formatCurrency(f.maxAmount!)}', without: f.copyWith(maxAmount: () => null)),
    if (f.source != FilterSource.any)
      FilterChipView(
        key: 'source',
        label: f.source == FilterSource.recurring ? 'Recurring only' : 'Typed in only',
        without: f.copyWith(source: FilterSource.any),
      ),
    if (f.savingAccountId != null)
      FilterChipView(
        key: 'account',
        label: nameOf(accounts, f.savingAccountId!, (a) => a.id, (a) => a.name, 'Account'),
        without: f.copyWith(savingAccountId: () => null),
      ),
    if (f.vehicleId != null)
      FilterChipView(
        key: 'car',
        label: nameOf(vehicles, f.vehicleId!, (v) => v.id, (v) => v.name, 'Car'),
        without: f.copyWith(vehicleId: () => null),
      ),
  ];
}
