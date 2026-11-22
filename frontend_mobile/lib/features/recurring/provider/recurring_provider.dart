// frontend_mobile\lib\features\recurring\provider\recurring_provider.dart
import 'package:flutter/foundation.dart';

import '../../../core/network/api_error.dart';
import '../api/recurring_api.dart';
import '../model/recurring_item.dart';
import '../utils/recurring_view.dart';

/// The user's recurring items for the Recurring screen, with the Active
/// switch and swipe-to-delete. Small by nature, so not paginated.
class RecurringProvider extends ChangeNotifier {
  RecurringProvider({RecurringApi? api}) : _api = api ?? RecurringApi();

  final RecurringApi _api;

  bool _isLoading = false;
  int? _togglingId;
  String? _errorMessage;
  List<RecurringItem> _items = [];

  bool get isLoading => _isLoading;
  int? get togglingId => _togglingId;
  String? get errorMessage => _errorMessage;
  List<RecurringItem> get items => List.unmodifiable(_items);
  List<RecurringRow> get rows => [for (final r in _items) toRecurringRow(r)];

  Future<void> load() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      _items = await _api.getRecurring();
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to load your recurring items.');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// An item was added or edited: put it at its sorted position.
  void placeItem(RecurringItem saved) {
    _items = sortRecurring([..._items.where((r) => r.id != saved.id), saved]);
    notifyListeners();
  }

  void removeItem(int id) {
    _items = _items.where((r) => r.id != id).toList();
    notifyListeners();
  }

  /// Returns true when switched; on failure the message is in [errorMessage].
  Future<bool> handleToggleActive(RecurringItem item) async {
    if (_togglingId != null) return false;

    _togglingId = item.id;
    _errorMessage = null;
    notifyListeners();
    try {
      placeItem(await _api.updateRecurring(item.id, {'active': !item.active}));
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to update the recurring item.');
      return false;
    } finally {
      _togglingId = null;
      notifyListeners();
    }
  }

  /// Deletes on the server only; the row is removed in [removeItem] once the
  /// swipe finishes. On failure the message is in [errorMessage].
  Future<bool> handleDelete(int id) async {
    _errorMessage = null;
    try {
      await _api.deleteRecurring(id);
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to delete the recurring item.');
      notifyListeners();
      return false;
    }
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
