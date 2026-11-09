import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../api/category_api.dart';
import '../model/category.dart';
import '../utils/category_view.dart';

/// State for the add/edit category sheet. The saved category is handed back to
/// the list provider through [onSaved], so the list never refetches.
class CategoryFormProvider extends ChangeNotifier {
  CategoryFormProvider({
    this.existing,
    required this.onSaved,
    CategoryApi? api,
  }) : _api = api ?? CategoryApi() {
    nameController.text = existing?.name ?? '';
    _type = existing?.type;
  }

  final Category? existing;
  final void Function(Category) onSaved;
  final CategoryApi _api;

  final formKey = GlobalKey<FormState>();
  final nameController = TextEditingController();

  String? _type;
  bool _isSubmitting = false;
  String? _errorMessage;

  String? get type => _type;
  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;

  bool get isEditing => existing != null;
  String get title => isEditing ? 'Edit category' : 'Add category';
  String get submitLabel => isEditing ? 'Save changes' : 'Add category';

  /// Default categories can be renamed, but their type can't change.
  bool get isTypeLocked => existing?.isDefault ?? false;
  String? get typeHint => isTypeLocked ? "The type of a default category can't be changed." : null;

  /// Changing the type of a category that has transactions moves them in the totals.
  String? get typeWarning {
    final current = existing;
    if (current == null || isTypeLocked || _type == null || _type == current.type) return null;
    if (current.transactionCount == 0) return null;
    return 'Its ${transactionCountLabel(current.transactionCount)} will count as '
        '${categoryTypeLabel(_type!).toLowerCase()} instead.';
  }

  List<({String value, String label})> get typeOptions => [
        for (final t in categoryTypes) (value: t, label: categoryTypeLabel(t)),
      ];

  void setType(String? type) {
    _type = type;
    notifyListeners();
  }

  String? validateName(String? value) {
    final name = value?.trim() ?? '';
    if (name.isEmpty) return 'Enter a name';
    if (name.length > categoryNameMaxLength) return 'Use at most $categoryNameMaxLength characters';
    return null;
  }

  String? validateType(String? value) => value == null ? 'Choose a type' : null;

  /// Returns true when saved; on failure the message is in [errorMessage].
  Future<bool> handleSubmit() async {
    if (!formKey.currentState!.validate() || _type == null) return false;

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final name = nameController.text.trim();
      final current = existing;
      final saved = current == null
          ? await _api.addCategory(name: name, type: _type!)
          : await _api.updateCategory(current.id, name: name, type: isTypeLocked ? null : _type);
      onSaved(saved);
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to save the category.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  bool _disposed = false;

  @override
  void dispose() {
    nameController.dispose();
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
