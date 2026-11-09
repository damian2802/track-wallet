import 'package:flutter/foundation.dart' hide Category;

import '../../../core/network/api_error.dart';
import '../api/category_api.dart';
import '../model/category.dart';
import '../utils/category_view.dart';

/// The user's categories. The form and delete providers change it through
/// [placeCategory] / [removeCategory], passed in by the screen.
class CategoryProvider extends ChangeNotifier {
  CategoryProvider({CategoryApi? api}) : _api = api ?? CategoryApi();

  final CategoryApi _api;

  List<Category> _categories = [];
  bool _isLoading = false;
  String? _errorMessage;

  List<Category> get categories => List.unmodifiable(_categories);
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  List<CategorySection> get sections => toCategorySections(_categories);

  Future<void> load() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      _categories = await _api.getCategories();
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to load categories.');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  void placeCategory(Category saved) {
    _categories = placeInList(_categories, saved);
    notifyListeners();
  }

  void removeCategory(CategoryDeletion deleted) {
    _categories = applyDeletion(_categories, deleted);
    notifyListeners();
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
