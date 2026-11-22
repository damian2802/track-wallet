import 'package:flutter/foundation.dart' hide Category;

import '../../../core/network/api_error.dart';
import '../api/category_api.dart';
import '../model/category.dart';
import '../utils/category_view.dart';

/// State for the delete dialog of one category ([target]). The result is
/// handed back to the list provider through [onDeleted].
class CategoryDeleteProvider extends ChangeNotifier {
  CategoryDeleteProvider({
    required this.target,
    required List<Category> categories,
    required this.onDeleted,
    CategoryApi? api,
  })  : _api = api ?? CategoryApi(),
        // Transactions can only move to another category of the same type.
        _moveTargets = [
          for (final c in categories)
            if (c.id != target.id && c.type == target.type) c,
        ];

  final Category target;
  final void Function(CategoryDeletion) onDeleted;
  final CategoryApi _api;
  final List<Category> _moveTargets;

  DeleteChoice? _choice;
  int? _reassignTo;
  bool _isDeleting = false;
  String? _errorMessage;

  DeleteChoice? get choice => _choice;
  int? get reassignTo => _reassignTo;
  bool get isDeleting => _isDeleting;
  String? get errorMessage => _errorMessage;

  // Recurring items move or get deleted together with the transactions.
  bool get hasTransactions => target.transactionCount > 0 || target.recurringCount > 0;
  String get _countLabel => usageLabel(target.transactionCount, target.recurringCount);

  String get title => 'Delete "${target.name}"?';
  String get message => hasTransactions
      ? 'This category has $_countLabel. What should happen to them?'
      : 'This category has no transactions.';

  bool get canMove => _moveTargets.isNotEmpty;
  List<({int id, String label})> get moveOptions => [
        for (final c in _moveTargets) (id: c.id, label: c.name),
      ];
  String get noMoveTargetLabel =>
      "There's no other ${categoryTypeLabel(target.type).toLowerCase()} category to move them to.";
  String get deleteWarning => 'This permanently deletes $_countLabel.';

  bool get canConfirm =>
      !_isDeleting &&
      (!hasTransactions ||
          _choice == DeleteChoice.delete ||
          (_choice == DeleteChoice.move && _reassignTo != null));

  String get confirmLabel {
    if (!hasTransactions) return 'Delete';
    return _choice == DeleteChoice.delete ? 'Delete all' : 'Move and delete';
  }

  void setChoice(DeleteChoice? choice) {
    _choice = choice;
    notifyListeners();
  }

  void setReassignTo(int? id) {
    _reassignTo = id;
    notifyListeners();
  }

  /// Returns true when deleted; on failure the message is in [errorMessage].
  Future<bool> handleDelete() async {
    if (!canConfirm) return false;

    _isDeleting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final deleted = await _api.deleteCategory(
        target.id,
        reassignTo: hasTransactions && _choice == DeleteChoice.move ? _reassignTo : null,
        deleteTransactions: hasTransactions && _choice == DeleteChoice.delete,
      );
      onDeleted(deleted);
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to delete the category.');
      return false;
    } finally {
      _isDeleting = false;
      notifyListeners();
    }
  }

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
