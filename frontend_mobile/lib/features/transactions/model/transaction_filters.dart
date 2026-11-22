// frontend_mobile\lib\features\transactions\model\transaction_filters.dart
import '../../../shared/utils/format.dart';
import 'transaction.dart';

/// The date presets of the filter (TransactionFilters.from / to in shared-types).
enum FilterPeriod { all, thisMonth, lastMonth, thisYear, custom }

/// How a transaction was added.
enum FilterSource { any, recurring, typed }

/// The list filters (TransactionFilters in shared-types), all optional and
/// combined with AND. Immutable: changing one means a new object.
class TransactionFilters {
  const TransactionFilters({
    this.query = '',
    this.type,
    this.categoryIds = const [],
    this.period = FilterPeriod.all,
    this.from,
    this.to,
    this.minAmount,
    this.maxAmount,
    this.source = FilterSource.any,
    this.savingAccountId,
    this.vehicleId,
  });

  /// Text in the description.
  final String query;

  /// INCOME / EXPENSE / SAVING, null = all.
  final String? type;
  final List<int> categoryIds;
  final FilterPeriod period;

  /// Only for [FilterPeriod.custom].
  final DateTime? from;
  final DateTime? to;
  final double? minAmount;
  final double? maxAmount;
  final FilterSource source;
  final int? savingAccountId;
  final int? vehicleId;

  static const none = TransactionFilters();

  bool get isEmpty => toQuery(DateTime(2000)).isEmpty;

  TransactionFilters copyWith({
    String? query,
    String? Function()? type,
    List<int>? categoryIds,
    FilterPeriod? period,
    DateTime? Function()? from,
    DateTime? Function()? to,
    double? Function()? minAmount,
    double? Function()? maxAmount,
    FilterSource? source,
    int? Function()? savingAccountId,
    int? Function()? vehicleId,
  }) =>
      TransactionFilters(
        query: query ?? this.query,
        type: type == null ? this.type : type(),
        categoryIds: categoryIds ?? this.categoryIds,
        period: period ?? this.period,
        from: from == null ? this.from : from(),
        to: to == null ? this.to : to(),
        minAmount: minAmount == null ? this.minAmount : minAmount(),
        maxAmount: maxAmount == null ? this.maxAmount : maxAmount(),
        source: source ?? this.source,
        savingAccountId: savingAccountId == null ? this.savingAccountId : savingAccountId(),
        vehicleId: vehicleId == null ? this.vehicleId : vehicleId(),
      );

  /// First and last day of the period, from [today].
  ({DateTime? from, DateTime? to}) range(DateTime today) => switch (period) {
        FilterPeriod.all => (from: null, to: null),
        FilterPeriod.thisMonth => (from: DateTime(today.year, today.month), to: DateTime(today.year, today.month + 1, 0)),
        FilterPeriod.lastMonth => (from: DateTime(today.year, today.month - 1), to: DateTime(today.year, today.month, 0)),
        FilterPeriod.thisYear => (from: DateTime(today.year), to: DateTime(today.year, 12, 31)),
        FilterPeriod.custom => (from: from, to: to),
      };

  /// Query parameters for GET /api/transactions/data.
  Map<String, dynamic> toQuery(DateTime today) {
    final r = range(today);
    return {
      if (query.trim().isNotEmpty) 'q': query.trim(),
      'type': ?type,
      if (categoryIds.isNotEmpty) 'category_ids': categoryIds.join(','),
      if (r.from != null) 'from': toApiDate(r.from!),
      if (r.to != null) 'to': toApiDate(r.to!),
      'min_amount': ?minAmount,
      'max_amount': ?maxAmount,
      if (source != FilterSource.any) 'recurring': source == FilterSource.recurring ? 'true' : 'false',
      'saving_account_id': ?savingAccountId,
      'vehicle_id': ?vehicleId,
    };
  }

  /// Whether a saved transaction belongs in the filtered list (same rules as the backend).
  bool matches(Transaction t, DateTime today) {
    final r = range(today);
    final day = toApiDate(t.date.toUtc());
    if (query.trim().isNotEmpty && !t.description.toLowerCase().contains(query.trim().toLowerCase())) return false;
    if (type != null && t.categoryType != type) return false;
    if (categoryIds.isNotEmpty && !categoryIds.contains(t.categoryId)) return false;
    if (r.from != null && day.compareTo(toApiDate(r.from!)) < 0) return false;
    if (r.to != null && day.compareTo(toApiDate(r.to!)) > 0) return false;
    if (minAmount != null && t.amount < minAmount!) return false;
    if (maxAmount != null && t.amount > maxAmount!) return false;
    if (source != FilterSource.any && (t.recurringId != null) != (source == FilterSource.recurring)) return false;
    if (savingAccountId != null && t.saving?.accountId != savingAccountId) return false;
    if (vehicleId != null && t.fuel?.vehicleId != vehicleId && t.maintenance?.vehicleId != vehicleId) return false;
    return true;
  }
}

/// What the whole filtered list adds up to (TransactionSummary in shared-types).
class TransactionSummary {
  const TransactionSummary({required this.count, required this.income, required this.expense, required this.saving});

  final int count;
  final double income;
  final double expense;

  /// Deposits minus withdrawals.
  final double saving;

  factory TransactionSummary.fromJson(Map<String, dynamic> json) => TransactionSummary(
        count: (json['count'] as num? ?? 0).toInt(),
        income: (json['income'] as num? ?? 0).toDouble(),
        expense: (json['expense'] as num? ?? 0).toDouble(),
        saving: (json['saving'] as num? ?? 0).toDouble(),
      );

  /// Adds (sign 1) or removes (sign -1) a transaction.
  TransactionSummary adjust(Transaction t, int sign) {
    final amount = t.amount * sign;
    return TransactionSummary(
      count: count + sign,
      income: t.categoryType == 'INCOME' ? income + amount : income,
      expense: t.categoryType == 'EXPENSE' ? expense + amount : expense,
      saving: t.categoryType == 'SAVING' ? saving + (t.isWithdrawal ? -amount : amount) : saving,
    );
  }
}
