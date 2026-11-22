// frontend_mobile\lib\features\recurring\model\recurring_item.dart

/// Allowed `frequency` values, mirroring RECURRING_FREQUENCIES in shared-types.
const recurringFrequencies = ['MONTHLY', 'YEARLY'];

/// Limit mirroring RECURRING_DESCRIPTION_MAX_LENGTH in shared-types.
const recurringDescriptionMaxLength = 100;

/// A row from GET /api/recurring (RecurringTransaction in shared-types).
/// Months are `YYYY-MM`, dates `YYYY-MM-DD`. [nextRunDate] is null once ended.
class RecurringItem {
  const RecurringItem({
    required this.id,
    required this.categoryId,
    required this.categoryName,
    required this.categoryType,
    required this.description,
    required this.amount,
    required this.frequency,
    required this.dayOfMonth,
    required this.monthOfYear,
    required this.startMonth,
    required this.endMonth,
    required this.nextRunDate,
    required this.lastRunDate,
    required this.active,
    required this.savingAccountId,
    required this.savingAccountName,
  });

  final int id;
  final int categoryId;
  final String categoryName;
  final String categoryType;
  final String description;
  final double amount;
  final String frequency;
  final int dayOfMonth;

  /// 1-12, only for YEARLY.
  final int? monthOfYear;
  final String startMonth;
  final String? endMonth;
  final String? nextRunDate;
  final String? lastRunDate;
  final bool active;
  final int? savingAccountId;
  final String? savingAccountName;

  bool get isYearly => frequency == 'YEARLY';
  bool get isEnded => nextRunDate == null;

  factory RecurringItem.fromJson(Map<String, dynamic> json) => RecurringItem(
        id: int.parse(json['id'].toString()),
        categoryId: int.parse(json['category_id'].toString()),
        categoryName: json['category_name'] as String? ?? '',
        categoryType: json['category_type'] as String? ?? 'EXPENSE',
        description: json['description'] as String? ?? '',
        amount: double.parse(json['amount'].toString()),
        frequency: json['frequency'] as String,
        dayOfMonth: (json['day_of_month'] as num).toInt(),
        monthOfYear: (json['month_of_year'] as num?)?.toInt(),
        startMonth: json['start_month'] as String,
        endMonth: json['end_month'] as String?,
        nextRunDate: json['next_run_date'] as String?,
        lastRunDate: json['last_run_date'] as String?,
        active: json['active'] as bool? ?? true,
        savingAccountId:
            json['saving_account_id'] == null ? null : int.parse(json['saving_account_id'].toString()),
        savingAccountName: json['saving_account_name'] as String?,
      );
}

/// Body for POST /api/recurring and PUT /api/recurring/:id (AddRecurringDto).
class RecurringPayload {
  const RecurringPayload({
    required this.categoryId,
    required this.description,
    required this.amount,
    required this.frequency,
    required this.dayOfMonth,
    required this.monthOfYear,
    required this.startMonth,
    required this.endMonth,
    required this.savingAccountId,
  });

  final int categoryId;
  final String description;
  final double amount;
  final String frequency;
  final int dayOfMonth;
  final int? monthOfYear;
  final String startMonth;
  final String? endMonth;
  final int? savingAccountId;

  Map<String, dynamic> toJson() => {
        'category_id': categoryId,
        'description': description,
        'amount': amount,
        'frequency': frequency,
        'day_of_month': dayOfMonth,
        'month_of_year': monthOfYear,
        'start_month': startMonth,
        'end_month': endMonth,
        'saving_account_id': savingAccountId,
      };
}

/// An entry of GET /api/recurring/upcoming (UpcomingRecurringItem).
class UpcomingItem {
  const UpcomingItem({
    required this.recurringId,
    required this.description,
    required this.categoryName,
    required this.categoryType,
    required this.amount,
    required this.dueDate,
  });

  final int recurringId;
  final String description;
  final String categoryName;
  final String categoryType;
  final double amount;
  final String dueDate;

  factory UpcomingItem.fromJson(Map<String, dynamic> json) => UpcomingItem(
        recurringId: int.parse(json['recurring_id'].toString()),
        description: json['description'] as String? ?? '',
        categoryName: json['category_name'] as String? ?? '',
        categoryType: json['category_type'] as String? ?? 'EXPENSE',
        amount: double.parse(json['amount'].toString()),
        dueDate: json['due_date'] as String,
      );
}

/// GET /api/recurring/upcoming (GetUpcomingRecurringResponse).
class UpcomingRecurring {
  const UpcomingRecurring({
    required this.items,
    required this.month,
    required this.monthIncome,
    required this.monthExpense,
    required this.monthSaving,
  });

  final List<UpcomingItem> items;
  final String month;
  final double monthIncome;
  final double monthExpense;
  final double monthSaving;

  bool get hasAnything => items.isNotEmpty || monthIncome > 0 || monthExpense > 0 || monthSaving > 0;

  factory UpcomingRecurring.fromJson(Map<String, dynamic> json) => UpcomingRecurring(
        items: [
          for (final row in (json['items'] as List<dynamic>? ?? []))
            UpcomingItem.fromJson(row as Map<String, dynamic>),
        ],
        month: json['month'] as String? ?? '',
        monthIncome: (json['month_income'] as num? ?? 0).toDouble(),
        monthExpense: (json['month_expense'] as num? ?? 0).toDouble(),
        monthSaving: (json['month_saving'] as num? ?? 0).toDouble(),
      );
}
