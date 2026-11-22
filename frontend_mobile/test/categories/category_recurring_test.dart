import 'package:flutter_test/flutter_test.dart';
import 'package:track_wallet_mobile/features/categories/model/category.dart';
import 'package:track_wallet_mobile/features/categories/utils/category_view.dart';

Category category({int id = 1, String name = 'Groceries', int transactions = 0, int recurring = 0, String? key}) =>
    Category(
      id: id,
      name: name,
      type: 'EXPENSE',
      isDefault: key != null,
      transactionCount: transactions,
      recurringCount: recurring,
      key: key,
    );

void main() {
  test('Category.fromJson reads recurring_count', () {
    final c = Category.fromJson({
      'id': '3',
      'category_name': 'Subscription',
      'category_type': 'EXPENSE',
      'default_value': true,
      'category_key': null,
      'transaction_count': 2,
      'recurring_count': 1,
    });

    expect([c.transactionCount, c.recurringCount], [2, 1]);
  });

  test('usageLabel names transactions and recurring items', () {
    expect(usageLabel(0, 0), '0 transactions');
    expect(usageLabel(3, 0), '3 transactions');
    expect(usageLabel(0, 1), '1 recurring item');
    expect(usageLabel(3, 2), '3 transactions and 2 recurring items');
  });

  test('applyDeletion moves the recurring count and keeps the Fuel key on the target', () {
    final list = [category(id: 1, transactions: 2, recurring: 1), category(id: 2, name: 'Fuel', recurring: 1, key: 'FUEL')];
    final deleted = CategoryDeletion.fromJson({
      'category_id': '1',
      'reassigned_to': '2',
      'moved_transaction_ids': ['10', '11'],
      'deleted_transaction_ids': [],
      'moved_recurring_ids': ['5'],
      'deleted_recurring_ids': [],
    });

    final result = applyDeletion(list, deleted);

    expect(result.map((c) => c.id).toList(), [2]);
    expect([result.single.transactionCount, result.single.recurringCount, result.single.isFuel], [2, 2, true]);
  });

  test('categoryOptionsFor groups categories under type headings', () {
    expect(categoryOptionsFor([category(id: 4, name: 'Food')]), [
      (id: null, label: 'Expense'),
      (id: 4, label: 'Food'),
    ]);
  });
}
