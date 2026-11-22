import 'package:flutter_test/flutter_test.dart';
import 'package:track_wallet_mobile/features/recurring/utils/recurring_schedule.dart';

// Mirrors backend/test/recurring/schedule.test.ts, so the Dart copy of the date
// rules stays in step with the backend scheduler.

ScheduleRule monthly(int day, String start, [String? end]) =>
    toScheduleRule(frequency: 'MONTHLY', dayOfMonth: day, monthOfYear: null, startMonth: start, endMonth: end);

ScheduleRule yearly(int day, int month, String start, [String? end]) =>
    toScheduleRule(frequency: 'YEARLY', dayOfMonth: day, monthOfYear: month, startMonth: start, endMonth: end);

void main() {
  test('turns months into the first and last day of the month', () {
    expect(monthStart('2026-12'), '2026-12-01');
    expect(monthEnd('2027-02'), '2027-02-28');
    expect(monthEnd('2028-02'), '2028-02-29');
    expect(monthEnd('2026-12'), '2026-12-31');
    final rule = monthly(12, '2026-12', '2027-02');
    expect([rule.startDate, rule.endDate, rule.monthOfYear], ['2026-12-01', '2027-02-28', null]);
  });

  test('drops the month of a monthly rule', () {
    final rule = toScheduleRule(frequency: 'MONTHLY', dayOfMonth: 5, monthOfYear: 3, startMonth: '2026-01', endMonth: null);
    expect(rule.monthOfYear, isNull);
  });

  final cases = <(String, ScheduleRule, String, String)>[
    ("the start month's date when it's after today", monthly(5, '2026-12'), '2026-11-22', '2026-12-05'),
    ("this month's date when it's still to come", monthly(25, '2026-01'), '2026-11-22', '2026-11-25'),
    ("today when it's due today", monthly(22, '2026-01'), '2026-11-22', '2026-11-22'),
    ("next month's date when this month's has passed", monthly(5, '2026-01'), '2026-11-22', '2026-12-05'),
    ('January after December', monthly(5, '2026-01'), '2026-12-22', '2027-01-05'),
    ('the last day of February for the 31st', monthly(31, '2026-01'), '2026-02-01', '2026-02-28'),
    ('29 February in a leap year for the 31st', monthly(31, '2026-01'), '2028-02-01', '2028-02-29'),
    ('30 April for the 31st', monthly(31, '2026-01'), '2026-04-01', '2026-04-30'),
    ('the 31st again after a short month', monthly(31, '2026-01'), '2026-03-01', '2026-03-31'),
    ('the 31st when the start month is February', monthly(31, '2026-02'), '2026-01-01', '2026-02-28'),
    ("this year's date when it's still to come", yearly(12, 12, '2025-01'), '2026-11-22', '2026-12-12'),
    ("next year's date when this year's has passed", yearly(12, 3, '2025-01'), '2026-11-22', '2027-03-12'),
    ("next year's date when the start month is after the month", yearly(12, 3, '2026-06'), '2026-01-01', '2027-03-12'),
    ('28 February for a yearly 29 February outside leap years', yearly(29, 2, '2028-01'), '2029-01-01', '2029-02-28'),
    ('29 February for a yearly 29 February in a leap year', yearly(29, 2, '2028-01'), '2031-03-01', '2032-02-29'),
  ];
  for (final (name, rule, from, expected) in cases) {
    test('nextDueDate gives $name', () => expect(nextDueDate(rule, from), expected));
  }

  test('includes the whole end month, and gives null after it', () {
    expect(nextDueDate(monthly(12, '2026-12', '2027-02'), '2027-02-01'), '2027-02-12');
    expect(nextDueDate(monthly(12, '2026-12', '2027-02'), '2027-02-13'), isNull);
    expect(nextDueDate(monthly(31, '2026-12', '2027-02'), '2027-02-01'), '2027-02-28');
  });

  test('listDueDates gives the dates up to the end month, or up to max', () {
    expect(listDueDates(monthly(12, '2026-12', '2027-02'), '2026-11-22', 10), ['2026-12-12', '2027-01-12', '2027-02-12']);
    expect(listDueDates(monthly(5, '2026-01'), '2026-11-22', 3), ['2026-12-05', '2027-01-05', '2027-02-05']);
    expect(listDueDates(monthly(5, '2026-01', '2026-11'), '2026-11-22', 10), isEmpty);
    expect(listDueDates(yearly(12, 12, '2026-01', '2028-12'), '2026-01-01', 10), ['2026-12-12', '2027-12-12', '2028-12-12']);
  });

  test('maxDaysInMonth allows 29 February', () {
    expect([1, 2, 4, 12].map(maxDaysInMonth).toList(), [31, 29, 30, 31]);
  });

  test('addDays crosses month and year ends', () {
    expect(addDays('2026-12-31', 1), '2027-01-01');
    expect(addDays('2028-02-28', 1), '2028-02-29');
    expect(addDays('2026-11-22', 6), '2026-11-28');
  });

  test('todayInMalaysia is the Malaysian date, 8 hours ahead of UTC', () {
    expect(todayInMalaysia(DateTime.utc(2026, 11, 21, 15, 59)), '2026-11-21');
    expect(todayInMalaysia(DateTime.utc(2026, 11, 21, 16)), '2026-11-22');
  });
}
