// frontend_mobile\lib\features\vehicles\provider\fuel_detail_provider.dart
import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../../../shared/utils/format.dart';
import '../../../shared/widget/stat_grid.dart';
import '../../transactions/model/transaction.dart';
import '../api/vehicle_api.dart';
import '../model/vehicle.dart';
import '../utils/vehicle_view.dart';

/// Which history list the car screen shows.
enum CarHistory { fills, maintenance }

/// Stats (with a month filter) and the fills or maintenance list for one car,
/// or the combined stats for all cars when [vehicle] is null (no lists then).
class FuelDetailProvider extends ChangeNotifier {
  FuelDetailProvider({this.vehicle, VehicleApi? api}) : _api = api ?? VehicleApi();

  final Vehicle? vehicle;
  final VehicleApi _api;

  static const _pageSize = 20;

  FuelStats? _stats;
  bool _isLoadingStats = false;
  String? _statsError;
  DateTime? _selectedMonth; // null = all time

  List<FuelLog> _logs = [];
  TransactionCursor? _cursor;
  bool _isLoadingLogs = false;
  bool _isLoadingMore = false;
  String? _logsError;

  CarHistory _history = CarHistory.fills;
  List<MaintenanceLog> _services = [];
  TransactionCursor? _servicesCursor;
  bool _isLoadingServices = false;
  String? _servicesError;

  bool get isAllCars => vehicle == null;
  String get title => vehicle?.name ?? 'All cars';

  bool get isLoadingStats => _isLoadingStats;
  String? get statsError => _statsError;
  bool get hasStats => _stats != null;
  List<StatItem> get statItems => _stats == null
      ? const []
      : fuelStatItems(_stats!, isAllCars: isAllCars, tankKnown: vehicle?.tankCapacityL != null);

  bool get isLoadingLogs => _isLoadingLogs;
  String? get logsError => _logsError;
  bool get hasMore => _cursor != null;
  List<FuelLogRow> get logRows => [for (final log in _logs) toFuelLogRow(log)];
  bool get showNoFills => !isAllCars && !_isLoadingLogs && _logs.isEmpty && _logsError == null;

  // ---- maintenance ----
  CarHistory get history => _history;
  List<({CarHistory value, String label})> get historyOptions => const [
        (value: CarHistory.fills, label: 'Fills'),
        (value: CarHistory.maintenance, label: 'Maintenance'),
      ];
  bool get isLoadingServices => _isLoadingServices;
  String? get servicesError => _servicesError;
  bool get hasMoreServices => _servicesCursor != null;
  List<MaintenanceLogRow> get serviceRows => [for (final m in _services) toMaintenanceLogRow(m)];
  bool get showNoServices => !isAllCars && !_isLoadingServices && _services.isEmpty && _servicesError == null;

  void setHistory(CarHistory history) {
    _history = history;
    notifyListeners();
  }

  Future<void> loadServices() async {
    if (vehicle == null) return;

    _isLoadingServices = true;
    _servicesError = null;
    _servicesCursor = null;
    notifyListeners();
    try {
      final page = await _api.getMaintenanceLogs(vehicle!.id, limit: _pageSize);
      _services = page.logs;
      _servicesCursor = page.nextCursor;
    } catch (error) {
      _servicesError = messageFromError(error, fallback: 'Unable to load maintenance.');
    } finally {
      _isLoadingServices = false;
      notifyListeners();
    }
  }

  Future<void> _loadMoreServices() async {
    if (vehicle == null || _isLoadingServices || _isLoadingMore || !hasMoreServices) return;

    _isLoadingMore = true;
    notifyListeners();
    try {
      final page = await _api.getMaintenanceLogs(vehicle!.id, cursor: _servicesCursor, limit: _pageSize);
      _services = [..._services, ...page.logs];
      _servicesCursor = page.nextCursor;
    } catch (error) {
      _servicesError = messageFromError(error, fallback: 'Unable to load more maintenance.');
    } finally {
      _isLoadingMore = false;
      notifyListeners();
    }
  }

  // ---- month filter ----
  bool get isAllTime => _selectedMonth == null;
  String get monthLabel => isAllTime ? 'All time' : formatMonth(_selectedMonth!);
  String get toggleLabel => isAllTime ? 'This month' : 'All time';
  bool get canGoToPreviousMonth => !isAllTime;
  bool get canGoToNextMonth {
    if (isAllTime) return false;
    final now = DateTime.now();
    return !(_selectedMonth!.year == now.year && _selectedMonth!.month == now.month);
  }

  /// First load: stats and the first page of fills and of maintenance.
  Future<void> load() => Future.wait([loadStats(), loadLogs(), loadServices()]);

  Future<void> loadStats() async {
    _isLoadingStats = true;
    _statsError = null;
    notifyListeners();
    try {
      _stats = await _api.getFuelStats(
        vehicleId: vehicle?.id,
        month: _selectedMonth == null ? null : toApiMonth(_selectedMonth!),
      );
    } catch (error) {
      _statsError = messageFromError(error, fallback: 'Unable to load fuel stats.');
    } finally {
      _isLoadingStats = false;
      notifyListeners();
    }
  }

  Future<void> loadLogs() async {
    if (vehicle == null) return;

    _isLoadingLogs = true;
    _logsError = null;
    _cursor = null;
    notifyListeners();
    try {
      final page = await _api.getFuelLogs(vehicle!.id, limit: _pageSize);
      _logs = page.logs;
      _cursor = page.nextCursor;
    } catch (error) {
      _logsError = messageFromError(error, fallback: 'Unable to load fuel fills.');
    } finally {
      _isLoadingLogs = false;
      notifyListeners();
    }
  }

  Future<void> loadMore() async {
    if (vehicle == null || _isLoadingLogs || _isLoadingMore || !hasMore) return;

    _isLoadingMore = true;
    notifyListeners();
    try {
      final page = await _api.getFuelLogs(vehicle!.id, cursor: _cursor, limit: _pageSize);
      _logs = [..._logs, ...page.logs];
      _cursor = page.nextCursor;
    } catch (error) {
      _logsError = messageFromError(error, fallback: 'Unable to load more fuel fills.');
    } finally {
      _isLoadingMore = false;
      notifyListeners();
    }
  }

  /// Wired to the screen's NotificationListener: loads the next page near the bottom.
  bool handleScroll(ScrollNotification notification) {
    if (notification.metrics.extentAfter < 200) {
      _history == CarHistory.fills ? loadMore() : _loadMoreServices();
    }
    return false;
  }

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
    await loadStats();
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
