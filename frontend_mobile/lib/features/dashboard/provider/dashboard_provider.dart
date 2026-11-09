// frontend_mobile\lib\features\dashboard\provider\dashboard_provider.dart
import 'package:flutter/foundation.dart';
import '../../../core/network/api_error.dart';
import '../../../shared/utils/format.dart';
import '../api/dashboard_api.dart';
import '../model/dashboard_data.dart';

enum DashboardStatus { initial, loading, loaded, error }

class DashboardProvider extends ChangeNotifier {
  DashboardProvider({DashboardApi? api}) : _api = api ?? DashboardApi();

  final DashboardApi _api;

  DashboardStatus _status = DashboardStatus.initial;
  DashboardData? _data;
  String? _errorMessage;
  DateTime? _selectedMonth; // null = all time

  // Getters
  DashboardStatus get status => _status;
  DashboardData? get data => _data;
  String? get errorMessage => _errorMessage;
  DateTime? get selectedMonth => _selectedMonth;

  bool get isLoading => _status == DashboardStatus.loading;
  bool get hasError => _status == DashboardStatus.error;

  String get incomeLabel => formatCurrency(_data?.totalIncome ?? 0);
  String get expenseLabel => formatCurrency(_data?.totalExpense ?? 0);
  String get savingLabel => formatCurrency(_data?.totalSaving ?? 0);
  String get balanceLabel => formatCurrency(_data?.totalBalance ?? 0);
  String get monthLabel => isAllTime ? 'All time' : formatMonth(_selectedMonth!);

  Future<void> loadDashboardData() async {
    _status = DashboardStatus.loading;
    _errorMessage = null;
    notifyListeners();

    try {
      final monthParam = _selectedMonth == null ? null : toApiDate(_selectedMonth!);
      _data = await _api.getDashboardData(month: monthParam);
      _status = DashboardStatus.loaded;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to load the dashboard.');
      _status = DashboardStatus.error;
    }

    notifyListeners();
  }

  // Month filter state for the screen.
  bool get isAllTime => _selectedMonth == null;
  bool get canGoToPreviousMonth => !isAllTime;
  bool get canGoToNextMonth {
    if (isAllTime) return false;
    final now = DateTime.now();
    return !(_selectedMonth!.year == now.year && _selectedMonth!.month == now.month);
  }

  String get toggleLabel => isAllTime ? 'This month' : 'All time';

  Future<void> handlePreviousMonth() =>
      _selectMonth(DateTime(_selectedMonth!.year, _selectedMonth!.month - 1));

  Future<void> handleNextMonth() =>
      _selectMonth(DateTime(_selectedMonth!.year, _selectedMonth!.month + 1));

  /// Switches between "All time" and the current month.
  Future<void> handleToggleAllTime() {
    final now = DateTime.now();
    return _selectMonth(isAllTime ? DateTime(now.year, now.month) : null);
  }

  Future<void> _selectMonth(DateTime? month) async {
    _selectedMonth = month;
    await loadDashboardData();
  }

  // Scoped per screen: a request can still finish after the screen pops.
  bool _disposed = false;

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}