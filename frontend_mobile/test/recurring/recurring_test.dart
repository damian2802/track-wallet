import 'package:flutter_test/flutter_test.dart';
import 'package:track_wallet_mobile/features/recurring/model/recurring_item.dart';
import 'package:track_wallet_mobile/features/recurring/provider/recurring_form_provider.dart';
import 'package:track_wallet_mobile/features/recurring/utils/recurring_view.dart';

Map<String, dynamic> itemJson({
  String id = '1',
  String frequency = 'MONTHLY',
  int day = 12,
  int? month,
  String start = '2026-12',
  String? end,
  String? next = '2026-12-12',
  String? last,
  bool active = true,
}) =>
    {
      'id': id,
      'category_id': '7',
      'category_name': 'Subscription',
      'category_type': 'EXPENSE',
      'description': 'Umobile',
      'amount': '40.00',
      'frequency': frequency,
      'day_of_month': day,
      'month_of_year': month,
      'start_month': start,
      'end_month': end,
      'next_run_date': next,
      'last_run_date': last,
      'active': active,
      'saving_account_id': null,
      'saving_account_name': null,
    };

// "today" for the form provider, so summaries don't depend on the real date.
const today = '2026-11-22';

RecurringFormProvider form({RecurringItem? existing}) =>
    RecurringFormProvider(existing: existing, onSaved: (_) {}, today: today);

void main() {
  test('RecurringItem.fromJson reads the API row', () {
    final r = RecurringItem.fromJson(itemJson(end: '2027-02'));

    expect([r.id, r.categoryId, r.amount, r.dayOfMonth, r.monthOfYear], [1, 7, 40.0, 12, null]);
    expect([r.startMonth, r.endMonth, r.nextRunDate, r.isYearly, r.isEnded], ['2026-12', '2027-02', '2026-12-12', false, false]);
  });

  test('RecurringPayload.toJson sends the API field names', () {
    const payload = RecurringPayload(
      categoryId: 7,
      description: 'Road tax',
      amount: 90,
      frequency: 'YEARLY',
      dayOfMonth: 12,
      monthOfYear: 3,
      startMonth: '2026-01',
      endMonth: '2030-12',
      savingAccountId: null,
    );

    expect(payload.toJson(), {
      'category_id': 7,
      'description': 'Road tax',
      'amount': 90.0,
      'frequency': 'YEARLY',
      'day_of_month': 12,
      'month_of_year': 3,
      'start_month': '2026-01',
      'end_month': '2030-12',
      'saving_account_id': null,
    });
  });

  test('toRecurringRow formats the list row', () {
    final row = toRecurringRow(RecurringItem.fromJson(itemJson(day: 31, end: '2027-02')));

    expect(row.subtitle, 'Subscription · Monthly on the 31st (or the last day) · Until Feb 2027');
    expect([row.amountLabel, row.nextLabel, row.statusLabel, row.canToggle], ['RM 40.00', 'Next: 12 Dec 2026', null, true]);
    expect(toRecurringRow(RecurringItem.fromJson(itemJson(active: false))).nextLabel, 'Not active');
    final ended = toRecurringRow(RecurringItem.fromJson(itemJson(next: null)));
    expect([ended.nextLabel, ended.canToggle], ['Ended', false]);
    expect(scheduleLabel(RecurringItem.fromJson(itemJson(frequency: 'YEARLY', month: 3))), 'Yearly on 12 Mar');
  });

  test('sortRecurring puts active items by next date first, then not active, ended last', () {
    final items = [
      RecurringItem.fromJson(itemJson(id: '1', next: null)),
      RecurringItem.fromJson(itemJson(id: '2', active: false, next: '2026-12-01')),
      RecurringItem.fromJson(itemJson(id: '3', next: '2027-01-05')),
      RecurringItem.fromJson(itemJson(id: '4', next: '2026-12-05')),
    ];

    expect(sortRecurring(items).map((r) => r.id).toList(), [4, 3, 2, 1]);
  });

  group('RecurringFormProvider summary', () {
    test('monthly from Dec 2026 until Feb 2027 lists the 3 dates', () {
      final f = form()
        ..setDay(12)
        ..setStartMonth(12)
        ..setStartYear(2026)
        ..setEnds(RecurringEnds.on)
        ..setEndMonth(2)
        ..setEndYear(2027);

      expect(f.scheduleProblem, isNull);
      expect(f.summary, '3 transactions: 12 Dec 2026, 12 Jan 2027 and 12 Feb 2027, then it ends.');
    });

    test('a new item starts on today, this month', () {
      final f = form();

      expect([f.day, f.startMonth, f.startYear, f.monthOfYear], [22, 11, 2026, 11]);
      expect(f.summary, 'First on 22 Nov 2026, then every month.');
    });

    test('after N payments works out the end month', () {
      final f = form()
        ..setDay(28)
        ..setEnds(RecurringEnds.after);
      f.paymentsController.text = '120';

      expect(f.summary, '120 transactions, from 28 Nov 2026 to 28 Oct 2036, then it ends.');
      f.dispose();
    });

    test('yearly uses whole years and skips a date that has passed this year', () {
      final f = form()
        ..setFrequency('YEARLY')
        ..setDay(12)
        ..setMonthOfYear(3)
        ..setStartYear(2026)
        ..setEnds(RecurringEnds.on)
        ..setEndYear(2030);

      expect(f.summary, '4 transactions: 12 Mar 2027, 12 Mar 2028, 12 Mar 2029 and 12 Mar 2030, then it ends.');
      expect(f.dayLabel, 'On');
      expect(f.endsOptions[1].label, 'In a year');
    });

    test('shows the schedule problem instead of a summary', () {
      final before = form()
        ..setStartMonth(12)
        ..setEnds(RecurringEnds.on)
        ..setEndMonth(11)
        ..setEndYear(2026);
      final april = form()
        ..setFrequency('YEARLY')
        ..setDay(31)
        ..setMonthOfYear(4);
      final years = form()
        ..setFrequency('YEARLY')
        ..setStartYear(2028)
        ..setEnds(RecurringEnds.on)
        ..setEndYear(2027);

      expect([before.scheduleProblem, before.summary], ["The end month can't be before the start month", '']);
      expect(april.scheduleProblem, 'April has only 30 days');
      expect(years.scheduleProblem, "The end year can't be before the start year");
    });

    test('hints at the last day for 29-31 and at 28 February for a yearly 29 February', () {
      expect((form()..setDay(31)).dayHint, 'Months without this day use their last day (e.g. 28 Feb).');
      expect(
        (form()
              ..setFrequency('YEARLY')
              ..setDay(29)
              ..setMonthOfYear(2))
            .dayHint,
        "In years without 29 February, it's added on 28 February.",
      );
    });

    test('an edit prefills the item and never counts a date already added', () {
      final existing = RecurringItem.fromJson(itemJson(start: '2026-01', last: '2026-11-22', next: '2026-12-12', day: 22));
      final f = form(existing: existing);

      expect([f.day, f.startMonth, f.startYear, f.ends], [22, 1, 2026, RecurringEnds.never]);
      // Today (22 Nov) was already added, so the next one is 22 Dec.
      expect(f.summary, 'From now on: first on 22 Dec 2026, then every month.');
    });
  });
}
