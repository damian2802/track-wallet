// frontend_mobile\lib\features\dashboard\provider\dashboard_provider.dart
import 'package:flutter/foundation.dart';
import '../../../core/network/api_error.dart';
import '../../../shared/utils/format.dart';
import '../../../shared/widget/stat_grid.dart';
import '../../categories/model/category.dart';
import '../../recurring/model/recurring_item.dart';
import '../../recurring/utils/recurring_view.dart';
import '../../saving_accounts/model/saving_account.dart';
import '../../saving_accounts/utils/account_view.dart';
import '../../vehicles/model/vehicle.dart';
import '../../vehicles/utils/vehicle_view.dart';
import '../api/dashboard_api.dart';
import '../model/category_breakdown.dart';
import '../model/dashboard_data.dart';
import '../utils/category_chart.dart';

enum DashboardStatus { initial, loading, loaded, error }

const _upcomingDays = 7;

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
  UpcomingRecurring? _upcoming;
  String _breakdownType = 'EXPENSE';
  CategoryBreakdown? _breakdown;
  String? _breakdownError;
  int? _activeSliceId;
  int _pageIndex = 0;
  String? _upcomingError;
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

  /// Shown once something repeats: due in the next 7 days, plus this
  /// month's recurring totals. Always from today, so it ignores the month filter.
  bool get hasUpcoming => _upcoming?.hasAnything ?? false;
  String? get upcomingError => _upcomingError;
  String get upcomingNote => 'Next $_upcomingDays days';
  String get upcomingEmptyLabel => 'Nothing due in the next $_upcomingDays days.';
  List<StatItem> get upcomingTotalItems => _upcoming == null
      ? const []
      : [
          (title: 'Recurring income', value: formatCurrency(_upcoming!.monthIncome), hint: 'This month'),
          (title: 'Recurring expenses', value: formatCurrency(_upcoming!.monthExpense), hint: 'This month'),
          (title: 'Recurring savings', value: formatCurrency(_upcoming!.monthSaving), hint: 'This month'),
        ];
  List<({int id, String title, String subtitle, String amountLabel, CategoryKind kind})> get upcomingRows => [
        for (final i in _upcoming?.items ?? const <UpcomingItem>[])
          (
            id: i.recurringId,
            title: i.description,
            subtitle: '${formatDay(i.dueDate)} · ${i.categoryName}',
            amountLabel: formatCurrency(i.amount),
            kind: categoryKindOf(i.categoryType),
          ),
      ];

  // ---- swipeable pages ----

  /// The dashboard page shown in the swipeable top half.
  int get pageIndex => _pageIndex;

  void setPageIndex(int index) {
    _pageIndex = index;
    notifyListeners();
  }

  // ---- by category ----

  String get breakdownType => _breakdownType;
  String? get breakdownError => _breakdownError;
  bool get hasBreakdownData => _breakdown != null;
  List<({String value, String label})> get breakdownTypeOptions => const [
        (value: 'EXPENSE', label: 'Expense'),
        (value: 'INCOME', label: 'Income'),
      ];
  String get breakdownNote => monthLabel;
  String get breakdownEmptyLabel =>
      'No ${_breakdownType == 'EXPENSE' ? 'expenses' : 'income'} in ${isAllTime ? 'all time' : monthLabel}.';
  bool get isBreakdownEmpty => _breakdown != null && _breakdown!.categories.isEmpty;

  List<({DonutSlice slice, bool isActive, bool isDimmed})> get donutSlices => [
        for (final s in _breakdown == null ? const <DonutSlice>[] : toDonutSlices(_breakdown!))
          (slice: s, isActive: s.id == _activeSliceId, isDimmed: _activeSliceId != null && s.id != _activeSliceId),
      ];

  List<({BreakdownRow row, bool isActive})> get breakdownRows => [
        for (final r in _breakdown == null ? const <BreakdownRow>[] : toBreakdownRows(_breakdown!))
          (row: r, isActive: r.sliceId == _activeSliceId),
      ];

  // The centre of the ring: the tapped slice, or the total.
  double get _activeTotal => _breakdown == null
      ? 0
      : _breakdown!.categories.where((c) => sliceIdOf(c) == _activeSliceId).fold(0, (sum, c) => sum + c.total);

  String get donutCenterValue =>
      formatCurrency(_activeSliceId == null ? (_breakdown?.total ?? 0) : _activeTotal);

  String get donutCenterLabel {
    if (_activeSliceId == null) return _breakdownType == 'EXPENSE' ? 'spent' : 'earned';
    final total = _breakdown?.total ?? 0;
    final share = total <= 0 ? 0 : (_activeTotal / total * 1000).round() / 10;
    final label = donutSlices.firstWhere((s) => s.slice.id == _activeSliceId).slice.label;
    return '$label · ${share == share.roundToDouble() ? share.toInt() : share}%';
  }

  Future<void> handleBreakdownType(String type) async {
    _breakdownType = type;
    _activeSliceId = null;
    await _loadBreakdown();
  }

  /// Tapping a list row picks its slice; tapping it again clears it.
  void handleSelectSlice(int sliceId) {
    _activeSliceId = _activeSliceId == sliceId ? null : sliceId;
    notifyListeners();
  }

  /// A tap on the donut at [dx], [dy] from its centre (fractions of its radius).
  void handleDonutTap(double dx, double dy) {
    final id = sliceAt([for (final s in donutSlices) s.slice], dx, dy);
    _activeSliceId = id == null || id == _activeSliceId ? null : id;
    notifyListeners();
  }

  Future<void> _loadBreakdown() async {
    _breakdownError = null;
    notifyListeners();
    try {
      _breakdown = await _api.getCategoryBreakdown(
        type: _breakdownType,
        month: _selectedMonth == null ? null : toApiDate(_selectedMonth!),
      );
      if (!donutSlices.any((s) => s.slice.id == _activeSliceId)) _activeSliceId = null;
    } catch (error) {
      _breakdownError = messageFromError(error, fallback: 'Unable to load spending by category.');
    }
    notifyListeners();
  }

  /// Totals and the sections. Used on open and on pull-to-refresh.
  Future<void> loadDashboardData() => Future.wait([_loadTotals(), _loadSections(), _loadUpcoming(), _loadBreakdown()]);

  // Loaded on its own, so a failure here can't hide the Accounts and Vehicles sections.
  Future<void> _loadUpcoming() async {
    _upcomingError = null;
    try {
      _upcoming = await _api.getUpcomingRecurring(days: _upcomingDays);
    } catch (error) {
      _upcoming = null;
      _upcomingError = messageFromError(error, fallback: 'Unable to load upcoming recurring items.');
    }
    notifyListeners();
  }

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
    await Future.wait([_loadTotals(), _loadBreakdown(), if (_hasVehicles) _loadFuel()]);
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
