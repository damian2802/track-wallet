// frontend_mobile\lib\features\dashboard\provider\dashboard_provider.dart
import 'package:flutter/foundation.dart';
import '../../../core/network/api_error.dart';
import '../../../shared/utils/format.dart';
import '../../../shared/widget/stat_grid.dart';
import '../../saving_accounts/model/saving_account.dart';
import '../../saving_accounts/utils/account_view.dart';
import '../../vehicles/model/vehicle.dart';
import '../../vehicles/utils/vehicle_view.dart';
import '../api/dashboard_api.dart';
import '../model/dashboard_data.dart';

enum DashboardStatus { initial, loading, loaded, error }

/// The dashboard: totals for the picked month, plus an Accounts section
/// (always up to today) and a Vehicles section (all cars, picked month).
class DashboardProvider extends ChangeNotifier {
  DashboardProvider({DashboardApi? api}) : _api = api ?? DashboardApi();

  final DashboardApi _api;

  DashboardStatus _status = DashboardStatus.initial;
  DashboardData? _data;
  String? _errorMessage;
  DateTime? _selectedMonth; // null = all time

  List<SavingAccount> _accounts = [];
  bool _hasVehicles = false;
  FuelStats? _fuelStats;
  String? _sectionsError;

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
  String get netWorthLabel => formatCurrency(_data?.netWorth ?? 0);
  String get monthLabel => isAllTime ? 'All time' : formatMonth(_selectedMonth!);

  // ---- sections ----

  /// A section that failed to load (the totals still show).
  String? get sectionsError => _sectionsError;

  /// Shown once the user has an active account.
  bool get hasAccounts => _accounts.any((a) => !a.archived);
  List<StatItem> get accountTotalItems => totalStatItems(_accounts);
  List<AccountRow> get accountRows => [for (final a in _accounts) if (!a.archived) toAccountRow(a)];

  /// Shown once the user has a car.
  bool get hasVehicles => _hasVehicles;
  String get fuelNote => 'All cars · $monthLabel';
  List<StatItem> get fuelItems =>
      _fuelStats == null ? const [] : fuelStatItems(_fuelStats!, isAllCars: true, tankKnown: false);

  /// Totals and both sections. Used on open and on pull-to-refresh.
  Future<void> loadDashboardData() => Future.wait([_loadTotals(), _loadSections()]);

  Future<void> _loadTotals() async {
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

  Future<void> _loadSections() async {
    _sectionsError = null;
    try {
      final results = await Future.wait([_api.getSavingAccounts(), _api.getVehicles()]);
      _accounts = results[0] as List<SavingAccount>;
      _hasVehicles = (results[1] as List<Vehicle>).isNotEmpty;
    } catch (error) {
      _sectionsError = messageFromError(error, fallback: 'Unable to load your accounts and cars.');
    }
    notifyListeners();
    if (_hasVehicles) await _loadFuel();
  }

  Future<void> _loadFuel() async {
    try {
      _fuelStats = await _api.getAllFuelStats(month: _selectedMonth == null ? null : toApiMonth(_selectedMonth!));
    } catch (error) {
      _sectionsError = messageFromError(error, fallback: 'Unable to load fuel stats.');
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

  // Accounts are always up to today, so only the totals and fuel follow the month.
  Future<void> _selectMonth(DateTime? month) async {
    _selectedMonth = month;
    await Future.wait([_loadTotals(), if (_hasVehicles) _loadFuel()]);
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
