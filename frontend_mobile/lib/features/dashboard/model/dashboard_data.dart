// frontend_mobile\lib\features\dashboard\models\dashboard_data.dart
class DashboardData {
  const DashboardData({
    required this.totalIncome,
    required this.totalExpense,
    required this.totalBalance,
  });

  final double totalIncome;
  final double totalExpense;
  final double totalBalance;

  factory DashboardData.fromJson(Map<String, dynamic> json) {
    return DashboardData(
      totalIncome: (json['total_income'] as num).toDouble(),
      totalExpense: (json['total_expense'] as num).toDouble(),
      totalBalance: (json['total_balance'] as num).toDouble(),
    );
  }
}