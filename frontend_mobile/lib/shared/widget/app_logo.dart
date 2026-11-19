import 'package:flutter/material.dart';

/// The TrackWallet logo (wallet mark and name), used on the auth screens.
class AppLogo extends StatelessWidget {
  const AppLogo({super.key, this.height = 120});

  final double height;

  @override
  Widget build(BuildContext context) {
    return Image.asset(
      'assets/images/logo.png',
      height: height,
      semanticLabel: 'TrackWallet',
    );
  }
}
