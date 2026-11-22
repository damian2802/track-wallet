import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../../../shared/utils/format.dart';
import '../api/transaction_api.dart';
import '../../categories/model/category.dart';
import '../../categories/utils/category_view.dart';
import '../../saving_accounts/model/saving_account.dart';
import '../../vehicles/model/vehicle.dart';
import '../model/transaction.dart';

/// State for the add/edit transaction sheet. Created when the sheet opens and
/// disposed when it closes. The saved row is handed back to the list provider
/// through [onCreated] / [onUpdated], so the list never refetches. Picking the
/// Fuel category shows the fuel fields (car, liters, full, km).
class TransactionFormProvider extends ChangeNotifier {
  TransactionFormProvider({
    this.existing,
    required this.onCreated,
    required this.onUpdated,
    required this.onPreviousTripKm,
    TransactionApi? api,
  }) : _api = api ?? TransactionApi() {
    descriptionController.text = existing?.description ?? '';
    amountController.text = existing?.amount.toStringAsFixed(2) ?? '';
    _date = existing?.date ?? DateTime.now();
    _categoryId = existing?.categoryId;
    final fuel = existing?.fuel;
    _vehicleId = fuel?.vehicleId ?? existing?.maintenance?.vehicleId;
    final km = existing?.maintenance?.odometerKm;
    odometerController.text = km == null ? '' : formatNumber(km);
    _isFull = fuel?.isFull ?? true; // usually filled to full
    litersController.text = fuel == null ? '' : formatNumber(fuel.liters);
    tripKmController.text = fuel?.tripKm == null ? '' : formatNumber(fuel!.tripKm!);
    _accountId = existing?.saving?.accountId;
    _isWithdrawal = existing?.saving?.isWithdrawal ?? false;
  }

  final Transaction? existing;
  final void Function(Transaction) onCreated;
  final void Function(Transaction) onUpdated;

  /// The list provider's setFuelTripKm: the km was saved onto the car's previous fill.
  final void Function(int transactionId, double tripKm) onPreviousTripKm;
  final TransactionApi _api;

  final formKey = GlobalKey<FormState>();
  final descriptionController = TextEditingController();
  final amountController = TextEditingController();
  final litersController = TextEditingController();
  final tripKmController = TextEditingController();
  final odometerController = TextEditingController();
  final previousTripKmController = TextEditingController();

  List<Category> _categories = [];
  List<Vehicle> _vehicles = [];
  List<SavingAccount> _accounts = [];
  int? _accountId;
  late bool _isWithdrawal;
  bool _isLoadingCategories = false;
  bool _isSubmitting = false;
  String? _errorMessage;
  late DateTime _date;
  int? _categoryId;
  int? _vehicleId;
  late bool _isFull;

  List<Category> get categories => List.unmodifiable(_categories);
  bool get isLoadingCategories => _isLoadingCategories;
  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;
  DateTime get date => _date;
  int? get categoryId => _categoryId;
  bool get isFull => _isFull;

  bool get isEditing => existing != null;
  String get title => isEditing ? 'Edit transaction' : 'Add transaction';
  String get submitLabel => isEditing ? 'Save changes' : 'Save transaction';
  String get dateLabel => formatDate(_date);

  /// Dropdown entries grouped by type. An entry with a null id is a group
  /// heading (Income / Expense / Saving), shown but not selectable.
  List<({int? id, String label})> get categoryOptions => categoryOptionsFor(_categories);

  // ---- fuel ----

  /// The Fuel category is picked (found by key, so a rename is fine).
  bool get isFuel => _categories.any((c) => c.id == _categoryId && c.isFuel);

  // ---- maintenance ----

  /// The Car Maintenance category is picked: it asks for the car (shared with fuel) and the odometer.
  bool get isMaintenance => _categories.any((c) => c.id == _categoryId && c.isMaintenance);

  String? validateOdometer(String? value) {
    final text = value?.trim() ?? '';
    if (text.isEmpty) return null;
    final km = double.tryParse(text);
    return km == null || km < 0 ? 'Enter 0 or more km' : null;
  }

  // Active cars, plus the edited fill's or maintenance's own car even when it's archived.
  List<Vehicle> get _pickable => [
        for (final v in _vehicles)
          if (!v.archived || v.id == existing?.fuel?.vehicleId || v.id == existing?.maintenance?.vehicleId) v,
      ];

  List<({int id, String label})> get vehicleOptions =>
      [for (final v in _pickable) (id: v.id, label: v.archived ? '${v.name} (archived)' : v.name)];

  /// Hidden when there's exactly one car: it's picked automatically.
  bool get showVehiclePicker => _pickable.length > 1;
  bool get noVehicles => _pickable.isEmpty;

  /// The picked car, or the only one.
  int? get vehicleId => _vehicleId ?? (_pickable.length == 1 ? _pickable.first.id : null);

  // The car's last fill still needs its km (only asked when adding a fill).
  LastFill? get _lastFillWithoutKm {
    if (isEditing) return null;
    final vehicle = _pickable.where((v) => v.id == vehicleId).firstOrNull;
    final lastFill = vehicle?.lastFill;
    return lastFill != null && lastFill.tripKm == null ? lastFill : null;
  }

  bool get showPreviousTripKm => _lastFillWithoutKm != null;
  String get previousTripKmLabel {
    final vehicle = _pickable.where((v) => v.id == vehicleId).firstOrNull;
    return 'Km since last fill (${vehicle?.name ?? ''})';
  }

  /// "Km on this fill" is only edited on an existing fill.
  bool get showTripKm => isEditing;

  // ---- saving ----

  /// A SAVING category is picked: Deposit/Withdraw and the Account picker show.
  bool get isSaving => _categories.any((c) => c.id == _categoryId && c.isSaving);
  bool get isWithdrawal => _isWithdrawal;
  int? get accountId => _accountId;

  // Active accounts, plus the edited saving's own account even when it's archived.
  List<SavingAccount> get _pickableAccounts =>
      [for (final a in _accounts) if (!a.archived || a.id == existing?.saving?.accountId) a];

  List<({int? id, String label})> get accountOptions => [
        (id: null, label: 'None'),
        for (final a in _pickableAccounts) (id: a.id, label: a.archived ? '${a.name} (archived)' : a.name),
      ];

  bool get noAccounts => _pickableAccounts.isEmpty;

  Future<void> loadCategories() async {
    _isLoadingCategories = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final results = await Future.wait([_api.getCategories(), _api.getVehicles(), _api.getSavingAccounts()]);
      _categories = results[0] as List<Category>;
      _vehicles = results[1] as List<Vehicle>;
      _accounts = results[2] as List<SavingAccount>;
      // Keep the prefilled category only if it still exists, else pick the first.
      if (!_categories.any((c) => c.id == _categoryId)) {
        _categoryId = _categories.isNotEmpty ? _categories.first.id : null;
      }
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to load categories.');
    } finally {
      _isLoadingCategories = false;
      notifyListeners();
    }
  }

  void setCategoryId(int? id) {
    _categoryId = id;
    notifyListeners();
  }

  void setVehicleId(int? id) {
    _vehicleId = id;
    notifyListeners();
  }

  void setIsFull(bool? value) {
    _isFull = value ?? true;
    notifyListeners();
  }

  void setAccountId(int? id) {
    _accountId = id;
    notifyListeners();
  }

  void setIsWithdrawal(bool value) {
    _isWithdrawal = value;
    notifyListeners();
  }

  void setDate(DateTime date) {
    _date = date;
    notifyListeners();
  }

  String? validateCategory(int? value) => value == null ? 'Choose a category' : null;

  String? validateDescription(String? value) =>
      value == null || value.trim().isEmpty ? 'Enter a description' : null;

  String? validateAmount(String? value) {
    final amount = double.tryParse(value?.trim() ?? '');
    return amount == null || amount <= 0 ? 'Enter an amount above 0' : null;
  }

  String? validateVehicle(int? value) => value == null ? 'Choose a car' : null;

  String? validateLiters(String? value) {
    final liters = double.tryParse(value?.trim() ?? '');
    if (liters == null || liters <= 0) return 'Enter the liters';
    final tank = _pickable.where((v) => v.id == vehicleId).firstOrNull?.tankCapacityL;
    if (tank != null && liters > tank) return 'More than the tank holds (${formatNumber(tank)} L)';
    return null;
  }

  /// Optional km (empty is fine).
  String? validateKm(String? value) {
    final text = value?.trim() ?? '';
    if (text.isEmpty) return null;
    final km = double.tryParse(text);
    return km == null || km < 0 || km > tripKmMax ? 'Enter 0 to ${formatNumber(tripKmMax)} km' : null;
  }

  double? _kmOrNull(TextEditingController controller) =>
      controller.text.trim().isEmpty ? null : double.parse(controller.text.trim());

  /// Returns true when saved; on failure the message is in [errorMessage].
  Future<bool> handleSubmit() async {
    if (!formKey.currentState!.validate() || _categoryId == null) return false;
    if ((isFuel || isMaintenance) && (noVehicles || vehicleId == null)) {
      _errorMessage = noVehicles ? 'Add a car on the Vehicles screen first.' : 'Choose a car.';
      notifyListeners();
      return false;
    }
    if (isSaving && _isWithdrawal && _accountId == null) {
      _errorMessage = 'Pick the account the money came out of.';
      notifyListeners();
      return false;
    }

    // Read before the await: the car's last fill changes once this one is saved.
    final previousFill = _lastFillWithoutKm;
    final previousTripKm = previousFill == null ? null : _kmOrNull(previousTripKmController);

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final payload = TransactionPayload(
        categoryId: _categoryId!,
        description: descriptionController.text.trim(),
        amount: double.parse(amountController.text.trim()),
        date: _date,
        fuel: isFuel
            ? FuelPayload(
                vehicleId: vehicleId!,
                liters: double.parse(litersController.text.trim()),
                isFull: _isFull,
                sendTripKm: isEditing,
                tripKm: isEditing ? _kmOrNull(tripKmController) : null,
                previousTripKm: previousTripKm,
              )
            : null,
        saving: isSaving ? SavingPayload(accountId: _accountId, isWithdrawal: _isWithdrawal) : null,
        maintenance: isMaintenance
            ? MaintenancePayload(vehicleId: vehicleId!, odometerKm: _kmOrNull(odometerController))
            : null,
      );
      if (isEditing) {
        onUpdated(await _api.updateTransaction(existing!.id, payload));
      } else {
        onCreated(await _api.addTransaction(payload));
        if (previousFill != null && previousTripKm != null) {
          onPreviousTripKm(previousFill.transactionId, previousTripKm);
        }
      }
      return true;
    } catch (error) {
      _errorMessage = messageFromError(
        error,
        fallback: isEditing ? 'Unable to update the transaction.' : 'Unable to add the transaction.',
      );
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  bool _disposed = false;

  @override
  void dispose() {
    descriptionController.dispose();
    amountController.dispose();
    litersController.dispose();
    tripKmController.dispose();
    odometerController.dispose();
    previousTripKmController.dispose();
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
