import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:track_wallet_mobile/features/dashboard/provider/dashboard_provider.dart';

import 'features/authentication/provider/auth_provider.dart';
import 'features/authentication/screen/login_screen.dart';
import 'features/dashboard/screen/dashboard_screen.dart';
import 'features/transactions/screen/transaction_screen.dart';
import 'features/transactions/provider/transaction_provider.dart';

void main() {
  runApp(const TrackWalletApp());
}

class TrackWalletApp extends StatelessWidget {
  const TrackWalletApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProvider(create: (_) => TransactionProvider()),
        ChangeNotifierProvider(create: (_) => DashboardProvider()),
      ],
      child: MaterialApp(
        title: 'TrackWallet',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(seedColor: Colors.indigo),
          useMaterial3: true,
          inputDecorationTheme: const InputDecorationTheme(
            filled: true,
          ),
        ),
        routes: {
          '/login': (_) => const LoginScreen(),
          '/dashboard': (_) => const DashboardScreen(),
          '/transactions': (_) => const TransactionScreen(),
        },
        initialRoute: '/login',
      ),
    );
  }
}
