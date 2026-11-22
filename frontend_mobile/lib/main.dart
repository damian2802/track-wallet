import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'core/theme/app_theme.dart';
import 'features/authentication/provider/auth_provider.dart';
import 'features/authentication/provider/login_form_provider.dart';
import 'features/authentication/provider/register_form_provider.dart';
import 'features/authentication/screen/login_screen.dart';
import 'features/authentication/screen/register_screen.dart';
import 'features/categories/provider/category_provider.dart';
import 'features/categories/screen/category_screen.dart';
import 'features/dashboard/provider/dashboard_provider.dart';
import 'features/dashboard/screen/dashboard_screen.dart';
import 'features/transactions/provider/transaction_provider.dart';
import 'features/transactions/screen/transaction_screen.dart';
import 'features/saving_accounts/provider/account_provider.dart';
import 'features/saving_accounts/screen/account_screen.dart';
import 'features/recurring/provider/recurring_provider.dart';
import 'features/recurring/screen/recurring_screen.dart';
import 'features/vehicles/provider/vehicle_provider.dart';
import 'features/vehicles/screen/vehicle_screen.dart';

void main() {
  runApp(const TrackWalletApp());
}

class TrackWalletApp extends StatelessWidget {
  const TrackWalletApp({super.key});

  @override
  Widget build(BuildContext context) {
    // Only AuthProvider is global; every route creates (and disposes) its own provider.
    return ChangeNotifierProvider(
      create: (_) => AuthProvider(),
      child: MaterialApp(
        title: 'TrackWallet',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.light,
        routes: {
          '/login': (_) => ChangeNotifierProvider(
                create: (context) => LoginFormProvider(context.read<AuthProvider>()),
                child: const LoginScreen(),
              ),
          '/register': (_) => ChangeNotifierProvider(
                create: (context) => RegisterFormProvider(context.read<AuthProvider>()),
                child: const RegisterScreen(),
              ),
          '/dashboard': (_) => ChangeNotifierProvider(
                create: (_) => DashboardProvider()..loadDashboardData(),
                child: const DashboardScreen(),
              ),
          '/transactions': (_) => ChangeNotifierProvider(
                create: (_) => TransactionProvider()
                  ..load()
                  ..loadLookups(),
                child: const TransactionScreen(),
              ),
          '/categories': (_) => ChangeNotifierProvider(
                create: (_) => CategoryProvider()..load(),
                child: const CategoryScreen(),
              ),
          '/vehicles': (_) => ChangeNotifierProvider(
                create: (_) => VehicleProvider()..load(),
                child: const VehicleScreen(),
              ),
          '/accounts': (_) => ChangeNotifierProvider(
                create: (_) => AccountProvider()..load(),
                child: const AccountScreen(),
              ),
          '/recurring': (_) => ChangeNotifierProvider(
                create: (_) => RecurringProvider()..load(),
                child: const RecurringScreen(),
              ),
        },
        initialRoute: '/login',
      ),
    );
  }
}
