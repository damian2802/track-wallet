// frontend_mobile\lib\features\dashboard\models\dashboard_data.dart

/// Response of GET /api/dashboard. totalBalance = income - expense - saving.
class DashboardData {
  const DashboardData({
    required this.totalIncome,
    required this.totalExpense,
    required this.totalSaving,
    required this.totalBalance,
    required this.netWorth,
  });

  final double totalIncome;
  final double totalExpense;
  final double totalSaving;
  final double totalBalance;

  /// All-time balance + what the active saving accounts are worth (always all time).
  final double netWorth;

  factory DashboardData.fromJson(Map<String, dynamic> json) {
    return DashboardData(
      totalIncome: (json['total_income'] as num).toDouble(),
      totalExpense: (json['total_expense'] as num).toDouble(),
      totalSaving: (json['total_saving'] as num? ?? 0).toDouble(),
      totalBalance: (json['total_balance'] as num).toDouble(),
      netWorth: (json['net_worth'] as num? ?? 0).toDouble(),
    );
  }
}
